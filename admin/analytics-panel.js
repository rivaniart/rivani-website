// Rivani Studio — Collector Telemetry, Drop-Off Funnels, Interactive Canvas Heatmaps & CSV Export
(function () {
  'use strict';

  var rawSessions = [];
  var rawEvents = [];
  var allArtworksCache = [];
  var loadedOnce = false;
  var activeLeaderboardTab = 'views';

  var STAGE_ORDER = ['landing', 'browsing', 'artwork_view', 'inquiry_open', 'form_started', 'submitted'];
  var STAGE_LABELS = {
    landing: '1. Landing',
    browsing: '2. Browsing',
    artwork_view: '3. Artwork View',
    inquiry_open: '4. Inquiry / Ledger Open',
    form_started: '5. Form Started',
    submitted: '6. Submitted'
  };

  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  function escapeHtml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function safeCsvCell(val) {
    var s = val === null || val === undefined ? '' : String(val);
    if (/^[=+\-@\t\r]/.test(s)) s = "'" + s;
    return '"' + s.replace(/"/g, '""') + '"';
  }

  function formatDuration(sec) {
    var s = Math.max(0, Math.round(Number(sec) || 0));
    if (s < 60) return s + 's';
    var m = Math.floor(s / 60);
    var rem = s % 60;
    return m + 'm ' + (rem < 10 ? '0' : '') + rem + 's';
  }

  function stageIdx(stage) {
    var idx = STAGE_ORDER.indexOf(stage || 'landing');
    return idx === -1 ? 0 : idx;
  }

  function getRangeBounds() {
    var rangeVal = $('#anaRangeFilter') ? $('#anaRangeFilter').value : '30d';
    var fromInput = $('#anaFromDt') ? $('#anaFromDt').value : '';
    var toInput = $('#anaToDt') ? $('#anaToDt').value : '';
    var now = Date.now();
    var fromMs = 0;
    var toMs = 0;

    if (rangeVal === 'custom' || fromInput || toInput) {
      fromMs = fromInput ? new Date(fromInput).getTime() : 0;
      toMs = toInput ? new Date(toInput).getTime() : 0;
    } else if (rangeVal === 'today') {
      var d = new Date();
      d.setHours(0, 0, 0, 0);
      fromMs = d.getTime();
    } else if (rangeVal === '24h') {
      fromMs = now - 24 * 3600 * 1000;
    } else if (rangeVal === '7d') {
      fromMs = now - 7 * 24 * 3600 * 1000;
    } else if (rangeVal === '30d') {
      fromMs = now - 30 * 24 * 3600 * 1000;
    }
    return { fromMs: fromMs, toMs: toMs };
  }

  function getFilteredData() {
    var siteVal = $('#anaSiteFilter') ? $('#anaSiteFilter').value : 'all';
    var bounds = getRangeBounds();

    var sessions = rawSessions.filter(function (s) {
      if (siteVal !== 'all' && (s.site_section || 'main') !== siteVal) return false;
      var ts = s.started_at ? new Date(s.started_at).getTime() : 0;
      if (bounds.fromMs && ts < bounds.fromMs) return false;
      if (bounds.toMs && ts > bounds.toMs) return false;
      return true;
    });

    var events = rawEvents.filter(function (e) {
      if (siteVal !== 'all' && (e.site_section || 'main') !== siteVal) return false;
      var ts = e.created_at ? new Date(e.created_at).getTime() : 0;
      if (bounds.fromMs && ts < bounds.fromMs) return false;
      if (bounds.toMs && ts > bounds.toMs) return false;
      return true;
    });

    return { sessions: sessions, events: events, fromMs: bounds.fromMs, toMs: bounds.toMs };
  }

  function loadAnalytics(force) {
    var sb = window.sbClient || (window.RivaniBackend && window.RivaniBackend.getClient());
    var statusEl = $('#anaStatusLine');
    if (!sb) {
      if (statusEl) statusEl.textContent = 'Connect to Supabase Cloud to view live visitor analytics and heatmaps.';
      return;
    }
    if (loadedOnce && !force) {
      renderAnalytics();
      return;
    }

    var siteVal = $('#anaSiteFilter') ? $('#anaSiteFilter').value : 'all';
    var bounds = getRangeBounds();
    if (statusEl) statusEl.textContent = 'Loading visitor telemetry, funnels, and click heatmaps…';

    var sQuery = sb.from('visitor_sessions').select('*').order('started_at', { ascending: false }).limit(1000);
    var eQuery = sb.from('analytics_events').select('*').order('created_at', { ascending: false }).limit(4000);
    if (siteVal !== 'all') {
      sQuery = sQuery.eq('site_section', siteVal);
      eQuery = eQuery.eq('site_section', siteVal);
    }
    if (bounds.fromMs) {
      sQuery = sQuery.gte('started_at', new Date(bounds.fromMs).toISOString());
      eQuery = eQuery.gte('created_at', new Date(bounds.fromMs).toISOString());
    }
    if (bounds.toMs) {
      sQuery = sQuery.lte('started_at', new Date(bounds.toMs).toISOString());
      eQuery = eQuery.lte('created_at', new Date(bounds.toMs).toISOString());
    }

    Promise.all([
      sQuery,
      eQuery,
      sb.from('artworks').select('id,title,image,site_section,price').limit(500)
    ]).then(function (results) {
      var sRes = results[0];
      var eRes = results[1];
      var aRes = results[2];

      if (sRes.error && /does not exist|relation/i.test(sRes.error.message || '')) {
        if (statusEl) {
          statusEl.innerHTML = 'Analytics tables not found. Run <strong>supabase-analytics.sql</strong> and <strong>supabase-telemetry-upgrade.sql</strong> in Supabase SQL Editor.';
        }
        return;
      }
      if (sRes.error) throw sRes.error;

      rawSessions = (sRes && sRes.data) || [];
      rawEvents = (eRes && eRes.data) || [];
      allArtworksCache = (aRes && aRes.data) || [];
      loadedOnce = true;
      renderAnalytics();
    }).catch(function (err) {
      if (statusEl) statusEl.textContent = 'Could not load analytics: ' + (err.message || err);
    });
  }

  function renderBarList(containerId, countsMap, emptyText, valueFormatter) {
    var el = $(containerId);
    if (!el) return;
    var entries = Object.keys(countsMap).map(function (k) {
      return { label: k, count: countsMap[k] };
    }).sort(function (a, b) { return b.count - a.count; }).slice(0, 8);

    if (!entries.length) {
      el.innerHTML = '<div class="hint">' + escapeHtml(emptyText || 'No data yet') + '</div>';
      return;
    }
    var max = entries[0].count || 1;
    el.innerHTML = entries.map(function (item) {
      var pct = Math.max(4, Math.round((item.count / max) * 100));
      var valText = valueFormatter ? valueFormatter(item.count) : item.count;
      return [
        '<div class="ana-bar-row">',
        '  <div class="ana-bar-label"><span>' + escapeHtml(item.label) + '</span><strong>' + escapeHtml(valText) + '</strong></div>',
        '  <div class="ana-bar-track"><div class="ana-bar-fill" style="width:' + pct + '%"></div></div>',
        '</div>'
      ].join('');
    }).join('');
  }

  function renderFunnel(sessions) {
    var el = $('#anaFunnelBars');
    if (!el) return;
    if (!sessions.length) {
      el.innerHTML = '<div class="hint">No sessions recorded in this time window yet.</div>';
      return;
    }
    var total = sessions.length;
    var stageCounts = STAGE_ORDER.map(function (st, idx) {
      var reached = sessions.filter(function (s) {
        return stageIdx(s.furthest_stage || s.current_stage || 'landing') >= idx;
      }).length;
      return { stage: st, label: STAGE_LABELS[st] || st, count: reached };
    });

    el.innerHTML = stageCounts.map(function (item, idx) {
      var pct = Math.round((item.count / total) * 100);
      var prevCount = idx === 0 ? total : stageCounts[idx - 1].count;
      var dropCount = Math.max(0, prevCount - item.count);
      var dropPct = prevCount ? Math.round((dropCount / prevCount) * 100) : 0;
      var metaText = item.count + ' (' + pct + '%)' + (idx > 0 ? (' · -' + dropCount + ' dropped (' + dropPct + '%)') : '');
      return [
        '<div class="ana-bar-row">',
        '  <div class="ana-bar-label"><span>' + escapeHtml(item.label) + '</span><strong>' + escapeHtml(metaText) + '</strong></div>',
        '  <div class="ana-bar-track"><div class="ana-bar-fill" style="width:' + Math.max(3, pct) + '%"></div></div>',
        '</div>'
      ].join('');
    }).join('');
  }

  function populateHeatmapVisitorSelect(sessions) {
    var sel = $('#anaHeatmapVisitorFilter');
    if (!sel) return;
    var prev = sel.value || 'all';
    var opts = ['<option value="all">All Visitors Combined</option>'];
    sessions.slice(0, 120).forEach(function (s) {
      var label = s.collector_email || s.collector_name || ('Visitor ' + (s.visitor_id || s.session_id).slice(0, 10));
      opts.push('<option value="' + escapeHtml(s.session_id) + '">' + escapeHtml(label) + ' (' + (s.clicks_count || 0) + ' clicks)</option>');
    });
    sel.innerHTML = opts.join('');
    if ([].slice.call(sel.options).some(function (o) { return o.value === prev; })) {
      sel.value = prev;
    } else {
      sel.value = 'all';
    }
  }

  function renderHeatmap(events) {
    var canvasEl = $('#anaHeatmapCanvasEl');
    var zonesEl = $('#anaHeatmapZones');
    var trailEl = $('#anaHeatmapTrailList');
    if (!canvasEl || !zonesEl) return;

    var visitorSel = $('#anaHeatmapVisitorFilter') ? $('#anaHeatmapVisitorFilter').value : 'all';
    var stageSel = $('#anaHeatmapStageFilter') ? $('#anaHeatmapStageFilter').value : 'all';

    var clicks = events.filter(function (e) {
      if (e.event_type !== 'click_heatmap' || e.x_pct === null || e.y_pct === null) return false;
      if (visitorSel !== 'all' && e.session_id !== visitorSel) return false;
      var st = e.event_stage || (e.meta && e.meta.stage) || 'landing';
      if (stageSel !== 'all' && st !== stageSel) return false;
      return true;
    }).slice().sort(function (a, b) {
      return new Date(a.created_at || 0).getTime() - new Date(b.created_at || 0).getTime();
    });

    var hmSummary = $('#anaHeatmapSummary');
    if (hmSummary) {
      var modeLabel = visitorSel === 'all' ? 'All visitors combined' : 'Individual visitor click trail';
      hmSummary.textContent = clicks.length + ' click(s) · ' + modeLabel;
    }

    var ctx = canvasEl.getContext('2d');
    var w = canvasEl.width;
    var h = canvasEl.height;
    ctx.clearRect(0, 0, w, h);

    if (!clicks.length) {
      zonesEl.innerHTML = '<div class="hint">No clicks match this heatmap filter yet.</div>';
      if (trailEl) trailEl.innerHTML = '';
      return;
    }

    var zones = { 'Top / Hero (0–20%)': 0, 'Collection Grid (20–55%)': 0, 'Details / Editorial (55–80%)': 0, 'Footer & Legal (80–100%)': 0 };

    if (visitorSel === 'all') {
      // Combined radial heat blobs
      clicks.slice(-800).forEach(function (c) {
        var xPct = Math.max(0, Math.min(100, Number(c.x_pct) || 50));
        var yPct = Math.max(0, Math.min(100, Number(c.y_pct) || 50));
        var cx = (xPct / 100) * w;
        var cy = (yPct / 100) * h;

        var grad = ctx.createRadialGradient(cx, cy, 2, cx, cy, 22);
        grad.addColorStop(0, 'rgba(217, 56, 30, 0.42)');
        grad.addColorStop(0.5, 'rgba(217, 56, 30, 0.16)');
        grad.addColorStop(1, 'rgba(217, 56, 30, 0)');
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, 22, 0, Math.PI * 2);
        ctx.fill();

        if (yPct < 20) zones['Top / Hero (0–20%)']++;
        else if (yPct < 55) zones['Collection Grid (20–55%)']++;
        else if (yPct < 80) zones['Details / Editorial (55–80%)']++;
        else zones['Footer & Legal (80–100%)']++;
      });
      if (trailEl) trailEl.innerHTML = '';
    } else {
      // Single-visitor numbered click trail (#1 -> #2 -> #3...)
      var pts = clicks.slice(0, 60).map(function (c) {
        var xPct = Math.max(0, Math.min(100, Number(c.x_pct) || 50));
        var yPct = Math.max(0, Math.min(100, Number(c.y_pct) || 50));
        if (yPct < 20) zones['Top / Hero (0–20%)']++;
        else if (yPct < 55) zones['Collection Grid (20–55%)']++;
        else if (yPct < 80) zones['Details / Editorial (55–80%)']++;
        else zones['Footer & Legal (80–100%)']++;
        return {
          x: (xPct / 100) * w,
          y: (yPct / 100) * h,
          label: c.target_label || (c.meta && (c.meta.label || c.meta.tag)) || 'click',
          stage: c.event_stage || (c.meta && c.meta.stage) || ''
        };
      });

      ctx.strokeStyle = 'rgba(20, 20, 19, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      pts.forEach(function (pt, idx) {
        if (idx === 0) ctx.moveTo(pt.x, pt.y);
        else ctx.lineTo(pt.x, pt.y);
      });
      ctx.stroke();

      pts.forEach(function (pt, idx) {
        ctx.fillStyle = '#D9381E';
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 10px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(String(idx + 1), pt.x, pt.y);
      });

      if (trailEl) {
        trailEl.innerHTML = '<p class="eyebrow" style="margin:0 0 6px;">CLICK TRAIL SEQUENCE</p>' +
          '<ol style="margin:0;padding-left:18px;font-size:12px;line-height:1.55;">' +
          pts.slice(0, 15).map(function (pt) {
            return '<li><strong>' + escapeHtml(pt.label) + '</strong> <span class="hint">(' + escapeHtml(pt.stage || 'page') + ')</span></li>';
          }).join('') + '</ol>';
      }
    }

    renderBarList('#anaHeatmapZones', zones, 'No zone clicks');
  }

  function renderArtworkLeaderboard(events) {
    var el = $('#anaLeaderboardList');
    if (!el) return;

    var byArt = {};
    function ensure(id, title) {
      if (!id) return null;
      var k = String(id);
      if (!byArt[k]) {
        var cached = allArtworksCache.find(function (a) { return Number(a.id) === Number(id); });
        byArt[k] = {
          id: Number(id),
          title: title || (cached && cached.title) || ('Artwork #' + id),
          image: cached ? cached.image : '',
          views: 0,
          likes: 0,
          dwellMs: 0,
          dwellCount: 0
        };
      }
      return byArt[k];
    }

    events.forEach(function (e) {
      if (!e.artwork_id) return;
      var rec = ensure(e.artwork_id, e.artwork_title);
      if (!rec) return;
      if (e.event_type === 'artwork_view') rec.views++;
      else if (e.event_type === 'artwork_like') rec.likes++;
      else if (e.event_type === 'artwork_dwell' && e.duration_ms) {
        rec.dwellMs += Number(e.duration_ms);
        rec.dwellCount++;
      }
    });

    var list = Object.keys(byArt).map(function (k) { return byArt[k]; });
    if (activeLeaderboardTab === 'views') {
      list.sort(function (a, b) { return b.views - a.views || b.dwellMs - a.dwellMs; });
    } else if (activeLeaderboardTab === 'dwell') {
      list.sort(function (a, b) { return b.dwellMs - a.dwellMs || b.views - a.views; });
    } else {
      list.sort(function (a, b) { return b.likes - a.likes || b.views - a.views; });
    }

    if (!list.length) {
      el.innerHTML = '<div class="hint">No artwork engagement recorded in this range yet.</div>';
      return;
    }

    el.innerHTML = list.slice(0, 10).map(function (item, idx) {
      var avgSec = item.dwellCount ? Math.round(item.dwellMs / item.dwellCount / 1000) : 0;
      var totalSec = Math.round(item.dwellMs / 1000);
      var imgSrc = item.image || '/assets/images/image_1.jpg';
      if (imgSrc.indexOf('http') !== 0 && imgSrc.indexOf('data:') !== 0 && imgSrc.indexOf('/') !== 0) {
        imgSrc = (window.RIVANI_SITE_SECTION === 'newvoices' ? '../' : '/') + imgSrc;
      }
      return [
        '<div class="ana-lb-row">',
        '  <span class="ana-lb-rank">#' + (idx + 1) + '</span>',
        '  <img src="' + escapeHtml(imgSrc) + '" alt="' + escapeHtml(item.title) + '" />',
        '  <div class="ana-lb-info">',
        '    <strong>' + escapeHtml(item.title) + '</strong>',
        '    <span>' + item.views + ' views · ' + formatDuration(totalSec) + ' total dwell (avg ' + formatDuration(avgSec) + ') · ' + item.likes + ' likes</span>',
        '  </div>',
        '</div>'
      ].join('');
    }).join('');
  }

  function renderSessionsTable(sessions, events) {
    var tbody = $('#anaSessionsBody');
    if (!tbody) return;

    var search = ($('#anaTableSearch') ? $('#anaTableSearch').value : '').trim().toLowerCase();
    var stageFilter = $('#anaTableStageFilter') ? $('#anaTableStageFilter').value : 'all';
    var sortMode = $('#anaTableSort') ? $('#anaTableSort').value : 'newest';

    var eventsBySession = {};
    events.forEach(function (e) {
      if (!e.session_id) return;
      if (!eventsBySession[e.session_id]) eventsBySession[e.session_id] = [];
      eventsBySession[e.session_id].push(e);
    });

    var filtered = sessions.filter(function (s) {
      if (stageFilter !== 'all' && (s.furthest_stage || s.current_stage || 'landing') !== stageFilter) return false;
      if (search) {
        var hay = [s.collector_name, s.collector_email, s.city, s.country, s.visitor_id, s.utm_source].join(' ').toLowerCase();
        if (hay.indexOf(search) === -1) return false;
      }
      return true;
    });

    filtered.sort(function (a, b) {
      if (sortMode === 'email_az') {
        return (a.collector_email || 'zzz').localeCompare(b.collector_email || 'zzz');
      }
      if (sortMode === 'furthest_stage') {
        return stageIdx(b.furthest_stage || b.current_stage) - stageIdx(a.furthest_stage || a.current_stage);
      }
      if (sortMode === 'earliest_dropoff') {
        return stageIdx(a.furthest_stage || a.current_stage) - stageIdx(b.furthest_stage || b.current_stage);
      }
      if (sortMode === 'most_clicks') {
        return (b.clicks_count || 0) - (a.clicks_count || 0);
      }
      if (sortMode === 'longest_time') {
        return (b.duration_sec || 0) - (a.duration_sec || 0);
      }
      return new Date(b.started_at || 0).getTime() - new Date(a.started_at || 0).getTime();
    });

    if (!filtered.length) {
      tbody.innerHTML = '<tr><td colspan="8" style="text-align:center;padding:24px;color:var(--ink-soft);">No matching visitor sessions in this range.</td></tr>';
      return;
    }

    tbody.innerHTML = filtered.slice(0, 80).map(function (s) {
      var sEvts = eventsBySession[s.session_id] || [];
      var viewedTitles = [];
      var milestones = [];
      sEvts.forEach(function (ev) {
        if (ev.event_type === 'artwork_view' && ev.artwork_title && viewedTitles.indexOf(ev.artwork_title) === -1) {
          viewedTitles.push(ev.artwork_title);
        } else if (ev.event_type === 'artwork_zoom' && milestones.indexOf('Zoom') === -1) {
          milestones.push('Zoom');
        } else if (ev.event_type === 'whatsapp_click' && milestones.indexOf('WhatsApp') === -1) {
          milestones.push('WhatsApp');
        } else if (ev.event_type === 'inquiry_submit' && milestones.indexOf('Enquiry') === -1) {
          milestones.push('Enquiry');
        } else if (ev.event_type === 'artist_open_call' && milestones.indexOf('Open Call') === -1) {
          milestones.push('Open Call');
        }
      });
      var summaryItems = viewedTitles.slice(0, 2);
      if (milestones.length) summaryItems.push('[' + milestones.join(', ') + ']');

      var who = (s.collector_name || s.collector_email)
        ? '<strong>' + escapeHtml(s.collector_name || 'Collector') + '</strong><br><span class="hint">' + escapeHtml(s.collector_email || '') + '</span>'
        : '<span class="hint">Visitor (' + escapeHtml((s.visitor_id || '').slice(0, 10)) + ') · #' + (s.visit_count || 1) + '</span>';
      var loc = [s.city, s.region, s.country].filter(Boolean).join(', ') || s.timezone || '—';
      if (s.timezone_mismatch) loc += ' ⚠';
      var when = s.started_at ? new Date(s.started_at).toLocaleString() : '—';
      var siteBadge = (s.site_section === 'newvoices') ? '<span class="ana-site-pill nv">New Voices</span>' : '<span class="ana-site-pill main">Rivani Main</span>';
      var stageName = STAGE_LABELS[s.furthest_stage || s.current_stage || 'landing'] || (s.furthest_stage || 'landing');

      return [
        '<tr>',
        '  <td>' + escapeHtml(when) + '</td>',
        '  <td>' + siteBadge + '</td>',
        '  <td>' + who + '</td>',
        '  <td>' + escapeHtml(loc) + '</td>',
        '  <td>' + escapeHtml([s.device_type, s.browser, s.language].filter(Boolean).join(' · ')) + '</td>',
        '  <td><strong>' + escapeHtml(stageName) + '</strong><br><span class="hint">' + formatDuration(s.duration_sec) + ' · ' + (s.max_scroll_pct || 0) + '% · ' + escapeHtml(s.exit_status || 'active') + '</span></td>',
        '  <td><strong>' + (s.clicks_count || 0) + ' clicks</strong><br><span class="hint">' + escapeHtml(summaryItems.join(', ') || '—') + '</span></td>',
        '  <td><button type="button" class="btn btn-outline btn-sm" data-view-heatmap="' + escapeHtml(s.session_id) + '">View Heatmap</button></td>',
        '</tr>'
      ].join('\n');
    }).join('');
  }

  function renderAnalytics() {
    var data = getFilteredData();
    var sessions = data.sessions;
    var events = data.events;

    var statusEl = $('#anaStatusLine');
    if (statusEl) {
      statusEl.textContent = sessions.length + ' consented visitor session(s) · ' + events.length + ' telemetry event(s) in selected window.';
    }

    var uniqueVisitors = {};
    var totalDur = 0;
    var totalScroll = 0;
    var identifiedCount = 0;
    var submittedCount = 0;
    var geoCounts = {};
    var deviceCounts = {};
    var refCounts = {};
    var langCounts = {};
    var errorCounts = {};
    var skippedCounts = {};
    var stageDurSums = {};
    var stageDurCounts = {};

    sessions.forEach(function (s) {
      if (s.visitor_id) uniqueVisitors[s.visitor_id] = true;
      totalDur += Number(s.duration_sec || 0);
      totalScroll += Number(s.max_scroll_pct || 0);
      if (s.collector_name || s.collector_email) identifiedCount++;
      if ((s.furthest_stage || s.current_stage) === 'submitted' || s.exit_status === 'submitted') submittedCount++;

      var geoLabel = [s.city, s.country].filter(Boolean).join(', ') || 'Unknown / VPN';
      geoCounts[geoLabel] = (geoCounts[geoLabel] || 0) + 1;

      var dev = [s.device_type, s.browser].filter(Boolean).join(' · ') || 'Unknown';
      deviceCounts[dev] = (deviceCounts[dev] || 0) + 1;

      var lang = s.language || 'Unknown';
      langCounts[lang] = (langCounts[lang] || 0) + 1;

      var ref = s.utm_source ? ('UTM: ' + [s.utm_source, s.utm_medium, s.utm_campaign].filter(Boolean).join(' / ')) : (s.referrer || 'Direct');
      if (ref.indexOf('http') === 0) {
        try { ref = new URL(ref).hostname; } catch (e) {}
      }
      refCounts[ref] = (refCounts[ref] || 0) + 1;

      if (s.stage_durations && typeof s.stage_durations === 'object') {
        Object.keys(s.stage_durations).forEach(function (st) {
          stageDurSums[st] = (stageDurSums[st] || 0) + Number(s.stage_durations[st] || 0);
          stageDurCounts[st] = (stageDurCounts[st] || 0) + 1;
        });
      }
      if (Array.isArray(s.client_errors)) {
        s.client_errors.forEach(function (err) {
          if (err) errorCounts[err] = (errorCounts[err] || 0) + 1;
        });
      }
      if (Array.isArray(s.skipped_fields)) {
        s.skipped_fields.forEach(function (fld) {
          if (fld) skippedCounts[fld] = (skippedCounts[fld] || 0) + 1;
        });
      }
    });

    var stageAvgCounts = {};
    Object.keys(stageDurSums).forEach(function (st) {
      var label = STAGE_LABELS[st] || st;
      stageAvgCounts[label] = Math.round(stageDurSums[st] / (stageDurCounts[st] || 1));
    });

    var artViews = events.filter(function (e) { return e.event_type === 'artwork_view'; }).length;
    var artLikes = events.filter(function (e) { return e.event_type === 'artwork_like'; }).length;
    var artZooms = events.filter(function (e) { return e.event_type === 'artwork_zoom'; }).length;
    var waClicks = events.filter(function (e) { return e.event_type === 'whatsapp_click'; }).length;
    var confirmedInquiries = Math.max(submittedCount, events.filter(function (e) { return e.event_type === 'inquiry_submit'; }).length);
    var avgDur = sessions.length ? Math.round(totalDur / sessions.length) : 0;
    var avgScroll = sessions.length ? Math.round(totalScroll / sessions.length) : 0;
    var convRate = sessions.length ? Math.round((confirmedInquiries / sessions.length) * 1000) / 10 : 0;

    if ($('#kpiSessions')) $('#kpiSessions').textContent = sessions.length;
    if ($('#kpiVisitors')) $('#kpiVisitors').textContent = Object.keys(uniqueVisitors).length + ' unique · ' + waClicks + ' WA';
    if ($('#kpiIdentified')) $('#kpiIdentified').textContent = identifiedCount;
    if ($('#kpiSubmissions')) $('#kpiSubmissions').textContent = confirmedInquiries;
    if ($('#kpiArtViews')) $('#kpiArtViews').textContent = artViews + ' artwork views';
    if ($('#kpiAvgTime')) $('#kpiAvgTime').textContent = formatDuration(avgDur);
    if ($('#kpiArtLikes')) $('#kpiArtLikes').textContent = artLikes + ' likes · ' + artZooms + ' zooms';
    if ($('#kpiAvgScroll')) $('#kpiAvgScroll').textContent = avgScroll + '%';
    if ($('#kpiConversionRate')) $('#kpiConversionRate').textContent = convRate + '%';

    renderFunnel(sessions);
    populateHeatmapVisitorSelect(sessions);
    renderHeatmap(events);
    renderArtworkLeaderboard(events);
    renderBarList('#anaGeoBars', geoCounts, 'No geolocation data yet');
    renderBarList('#anaStageTimeBars', stageAvgCounts, 'No stage timing yet', formatDuration);
    renderBarList('#anaLangBars', langCounts, 'No language data yet');
    renderBarList('#anaDeviceBars', deviceCounts, 'No device data yet');
    renderBarList('#anaRefBars', refCounts, 'No referrer / UTM data yet');
    renderBarList('#anaErrorBars', errorCounts, 'Zero client errors ✓');
    renderBarList('#anaSkippedBars', skippedCounts, 'No skipped fields recorded');
    renderSessionsTable(sessions, events);
  }

  function exportAnalyticsCsv() {
    var data = getFilteredData();
    var rows = data.sessions;
    if (!rows.length) {
      window.alert('No analytics sessions to export for the current filter.');
      return;
    }
    var headers = ['started_at', 'site_section', 'visitor_id', 'visit_count', 'collector_name', 'collector_email', 'city', 'region', 'country', 'timezone', 'timezone_mismatch', 'language', 'network_type', 'device_type', 'os', 'browser', 'referrer', 'utm_source', 'utm_campaign', 'furthest_stage', 'exit_status', 'clicks_count', 'duration_sec', 'max_scroll_pct', 'last_field'];
    var csvLines = [headers.join(',')];
    rows.forEach(function (r) {
      csvLines.push(headers.map(function (h) {
        return safeCsvCell(r[h]);
      }).join(','));
    });
    var blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'rivani-collector-telemetry-' + new Date().toISOString().slice(0, 10) + '.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function initAnalyticsPanel() {
    var navBtn = document.querySelector('.nav-item[data-tab="analytics"]');
    if (navBtn) {
      navBtn.addEventListener('click', function () {
        loadAnalytics(false);
      });
    }
    if ($('#anaRefreshBtn')) $('#anaRefreshBtn').onclick = function () { loadAnalytics(true); };
    if ($('#anaApplyRangeBtn')) $('#anaApplyRangeBtn').onclick = function () { loadAnalytics(true); };
    if ($('#anaResetRangeBtn')) {
      $('#anaResetRangeBtn').onclick = function () {
        if ($('#anaRangeFilter')) $('#anaRangeFilter').value = '30d';
        if ($('#anaFromDt')) $('#anaFromDt').value = '';
        if ($('#anaToDt')) $('#anaToDt').value = '';
        loadAnalytics(true);
      };
    }
    if ($('#anaSiteFilter')) $('#anaSiteFilter').onchange = function () { loadAnalytics(true); };
    if ($('#anaRangeFilter')) {
      $('#anaRangeFilter').onchange = function () {
        if ($('#anaRangeFilter').value !== 'custom') {
          if ($('#anaFromDt')) $('#anaFromDt').value = '';
          if ($('#anaToDt')) $('#anaToDt').value = '';
          loadAnalytics(true);
        } else {
          renderAnalytics();
        }
      };
    }
    if ($('#anaFromDt')) $('#anaFromDt').onchange = function () {
      if ($('#anaRangeFilter')) $('#anaRangeFilter').value = 'custom';
      renderAnalytics();
    };
    if ($('#anaToDt')) $('#anaToDt').onchange = function () {
      if ($('#anaRangeFilter')) $('#anaRangeFilter').value = 'custom';
      renderAnalytics();
    };
    if ($('#anaHeatmapVisitorFilter')) $('#anaHeatmapVisitorFilter').onchange = function () { renderHeatmap(getFilteredData().events); };
    if ($('#anaHeatmapStageFilter')) $('#anaHeatmapStageFilter').onchange = function () { renderHeatmap(getFilteredData().events); };
    if ($('#anaTableSearch')) $('#anaTableSearch').oninput = function () { var d = getFilteredData(); renderSessionsTable(d.sessions, d.events); };
    if ($('#anaTableStageFilter')) $('#anaTableStageFilter').onchange = function () { var d = getFilteredData(); renderSessionsTable(d.sessions, d.events); };
    if ($('#anaTableSort')) $('#anaTableSort').onchange = function () { var d = getFilteredData(); renderSessionsTable(d.sessions, d.events); };
    if ($('#anaExportBtn')) $('#anaExportBtn').onclick = exportAnalyticsCsv;

    // Row "View Heatmap" button delegation
    document.addEventListener('click', function (e) {
      var btn = e.target && e.target.closest ? e.target.closest('[data-view-heatmap]') : null;
      if (!btn) return;
      var sid = btn.getAttribute('data-view-heatmap');
      var sel = $('#anaHeatmapVisitorFilter');
      if (sel && sid) {
        sel.value = sid;
        renderHeatmap(getFilteredData().events);
        var hm = $('#anaHeatmapCanvas');
        if (hm && hm.scrollIntoView) hm.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    });

    $$('[data-ana-lb]').forEach(function (btn) {
      btn.onclick = function () {
        $$('[data-ana-lb]').forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        activeLeaderboardTab = btn.getAttribute('data-ana-lb') || 'views';
        renderArtworkLeaderboard(getFilteredData().events);
      };
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAnalyticsPanel);
  } else {
    initAnalyticsPanel();
  }
})();
