// Rivani Studio — Visual Analytics, Click Heatmaps, Geolocation & Collector Insights
(function () {
  'use strict';

  var rawSessions = [];
  var rawEvents = [];
  var allArtworksCache = [];
  var loadedOnce = false;
  var activeLeaderboardTab = 'views'; // 'views' | 'dwell' | 'likes'

  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  function escapeHtml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function formatDuration(sec) {
    var s = Math.max(0, Math.round(Number(sec) || 0));
    if (s < 60) return s + 's';
    var m = Math.floor(s / 60);
    var rem = s % 60;
    return m + 'm ' + (rem < 10 ? '0' : '') + rem + 's';
  }

  function getRangeCutoff(rangeVal) {
    var now = Date.now();
    if (rangeVal === '24h') return now - 24 * 3600 * 1000;
    if (rangeVal === '7d') return now - 7 * 24 * 3600 * 1000;
    if (rangeVal === '30d') return now - 30 * 24 * 3600 * 1000;
    return 0;
  }

  function getFilteredData() {
    var siteVal = $('#anaSiteFilter') ? $('#anaSiteFilter').value : 'all';
    var rangeVal = $('#anaRangeFilter') ? $('#anaRangeFilter').value : '30d';
    var fromInput = $('#anaFromDt') ? $('#anaFromDt').value : '';
    var toInput = $('#anaToDt') ? $('#anaToDt').value : '';

    var fromMs = 0;
    var toMs = 0;
    if (rangeVal === 'custom' || fromInput || toInput) {
      fromMs = fromInput ? new Date(fromInput).getTime() : 0;
      toMs = toInput ? new Date(toInput).getTime() : 0;
    } else {
      fromMs = getRangeCutoff(rangeVal);
    }

    var sessions = rawSessions.filter(function (s) {
      if (siteVal !== 'all' && (s.site_section || 'main') !== siteVal) return false;
      var ts = s.started_at ? new Date(s.started_at).getTime() : 0;
      if (fromMs && ts < fromMs) return false;
      if (toMs && ts > toMs) return false;
      return true;
    });

    var events = rawEvents.filter(function (e) {
      if (siteVal !== 'all' && (e.site_section || 'main') !== siteVal) return false;
      var ts = e.created_at ? new Date(e.created_at).getTime() : 0;
      if (fromMs && ts < fromMs) return false;
      if (toMs && ts > toMs) return false;
      return true;
    });

    return { sessions: sessions, events: events, fromMs: fromMs, toMs: toMs };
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
    if (statusEl) statusEl.textContent = 'Loading visitor sessions, heatmaps, and engagement telemetry…';

    var sQuery = sb.from('visitor_sessions').select('*').order('started_at', { ascending: false }).limit(1000);
    var eQuery = sb.from('analytics_events').select('*').order('created_at', { ascending: false }).limit(4000);
    if (siteVal !== 'all') {
      sQuery = sQuery.eq('site_section', siteVal);
      eQuery = eQuery.eq('site_section', siteVal);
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
          statusEl.innerHTML = 'Analytics tables not created yet. Run <strong>supabase-analytics.sql</strong> in your Supabase SQL Editor to begin collecting live visitor data.';
        }
        return;
      }

      rawSessions = (sRes && sRes.data) || [];
      rawEvents = (eRes && eRes.data) || [];
      allArtworksCache = (aRes && aRes.data) || [];
      loadedOnce = true;
      renderAnalytics();
    }).catch(function (err) {
      if (statusEl) statusEl.textContent = 'Could not load analytics: ' + (err.message || err);
    });
  }

  function renderBarList(containerId, countsMap, emptyText) {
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
      return [
        '<div class="ana-bar-row">',
        '  <div class="ana-bar-label"><span>' + escapeHtml(item.label) + '</span><strong>' + item.count + '</strong></div>',
        '  <div class="ana-bar-track"><div class="ana-bar-fill" style="width:' + pct + '%"></div></div>',
        '</div>'
      ].join('');
    }).join('');
  }

  function renderHeatmap(events) {
    var canvas = $('#anaHeatmapCanvas');
    var zonesEl = $('#anaHeatmapZones');
    if (!canvas || !zonesEl) return;

    var clicks = events.filter(function (e) {
      return e.event_type === 'click_heatmap' && e.x_pct !== null && e.y_pct !== null;
    });

    var hmSummary = $('#anaHeatmapSummary');
    if (hmSummary) {
      var fromStr = $('#anaFromDt') && $('#anaFromDt').value ? new Date($('#anaFromDt').value).toLocaleString() : '';
      var toStr = $('#anaToDt') && $('#anaToDt').value ? new Date($('#anaToDt').value).toLocaleString() : '';
      var rangeTxt = (fromStr || toStr) ? (' (' + (fromStr || 'Start') + ' → ' + (toStr || 'Now') + ')') : '';
      hmSummary.textContent = clicks.length + ' click(s) recorded' + rangeTxt;
    }

    // Clear old dots
    canvas.querySelectorAll('.ana-heat-dot').forEach(function (d) { d.remove(); });

    if (!clicks.length) {
      if (!$('#anaHeatmapEmpty')) {
        var msg = document.createElement('div');
        msg.id = 'anaHeatmapEmpty';
        msg.className = 'ana-heatmap-empty';
        msg.textContent = 'No click heatmap data recorded in this range yet.';
        canvas.appendChild(msg);
      }
      zonesEl.innerHTML = '';
      return;
    }
    var oldEmpty = $('#anaHeatmapEmpty');
    if (oldEmpty) oldEmpty.remove();

    var zones = { 'Top / Hero (0–20%)': 0, 'Collection Grid (20–55%)': 0, 'Details / Editorial (55–80%)': 0, 'Footer & Legal (80–100%)': 0 };
    var frag = document.createDocumentFragment();

    clicks.slice(0, 600).forEach(function (c) {
      var x = Math.max(0, Math.min(100, Number(c.x_pct) || 50));
      var y = Math.max(0, Math.min(100, Number(c.y_pct) || 50));
      var dot = document.createElement('span');
      dot.className = 'ana-heat-dot';
      dot.style.left = x + '%';
      dot.style.top = y + '%';
      frag.appendChild(dot);

      if (y < 20) zones['Top / Hero (0–20%)']++;
      else if (y < 55) zones['Collection Grid (20–55%)']++;
      else if (y < 80) zones['Details / Editorial (55–80%)']++;
      else zones['Footer & Legal (80–100%)']++;
    });

    canvas.appendChild(frag);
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
      if (imgSrc.indexOf('http') !== 0 && imgSrc.indexOf('/') !== 0) {
        imgSrc = (window.RIVANI_SITE_SECTION === 'newvoices' ? '../' : '/') + imgSrc;
      }
      return [
        '<div class="ana-art-row">',
        '  <span class="ana-rank">#' + (idx + 1) + '</span>',
        '  <img src="' + escapeHtml(imgSrc) + '" alt="" class="ana-art-thumb" />',
        '  <div class="ana-art-info">',
        '    <strong>' + escapeHtml(item.title) + '</strong>',
        '    <span>' + item.views + ' views · ' + item.likes + ' likes · ' + formatDuration(totalSec) + ' total (' + avgSec + 's avg)</span>',
        '  </div>',
        '</div>'
      ].join('');
    }).join('');
  }

  function renderAnalytics() {
    var data = getFilteredData();
    var sessions = data.sessions;
    var events = data.events;

    var statusEl = $('#anaStatusLine');
    if (statusEl) {
      statusEl.textContent = 'Showing ' + sessions.length + ' visitor sessions and ' + events.length + ' tracked interactions.';
    }

    // KPIs
    var uniqueVisitors = {};
    var totalDur = 0;
    var totalScroll = 0;
    var identifiedCount = 0;
    var geoCounts = {};
    var deviceCounts = {};
    var refCounts = {};

    sessions.forEach(function (s) {
      if (s.visitor_id) uniqueVisitors[s.visitor_id] = true;
      totalDur += Number(s.duration_sec || 0);
      totalScroll += Number(s.max_scroll_pct || 0);
      if (s.collector_email || s.collector_name) identifiedCount++;

      var loc = [s.city, s.country].filter(Boolean).join(', ') || s.timezone || 'Unknown';
      geoCounts[loc] = (geoCounts[loc] || 0) + 1;

      var dev = [s.device_type, s.browser].filter(Boolean).join(' · ') || 'Unknown';
      deviceCounts[dev] = (deviceCounts[dev] || 0) + 1;

      var ref = s.referrer || 'Direct';
      if (ref.indexOf('http') === 0) {
        try { ref = new URL(ref).hostname; } catch (e) {}
      }
      refCounts[ref] = (refCounts[ref] || 0) + 1;
    });

    var artViews = events.filter(function (e) { return e.event_type === 'artwork_view'; }).length;
    var artLikes = events.filter(function (e) { return e.event_type === 'artwork_like'; }).length;
    var artZooms = events.filter(function (e) { return e.event_type === 'artwork_zoom'; }).length;
    var waClicks = events.filter(function (e) { return e.event_type === 'whatsapp_click'; }).length;
    var confirmedInquiries = events.filter(function (e) { return e.event_type === 'inquiry_submit'; }).length;
    var avgDur = sessions.length ? Math.round(totalDur / sessions.length) : 0;
    var avgScroll = sessions.length ? Math.round(totalScroll / sessions.length) : 0;

    events.forEach(function (e) {
      if (e.event_type === 'page_view' && e.meta && e.meta.utm) {
        var u = e.meta.utm;
        var utmLabel = 'UTM: ' + [u.utm_source, u.utm_medium, u.utm_campaign].filter(Boolean).join(' / ');
        if (utmLabel !== 'UTM: ') refCounts[utmLabel] = (refCounts[utmLabel] || 0) + 1;
      }
    });

    if ($('#kpiSessions')) $('#kpiSessions').textContent = sessions.length;
    if ($('#kpiVisitors')) $('#kpiVisitors').textContent = Object.keys(uniqueVisitors).length + ' unique · ' + waClicks + ' WA · ' + confirmedInquiries + ' inquiries';
    if ($('#kpiAvgTime')) $('#kpiAvgTime').textContent = formatDuration(avgDur);
    if ($('#kpiAvgScroll')) $('#kpiAvgScroll').textContent = avgScroll + '% avg scroll depth';
    if ($('#kpiArtViews')) $('#kpiArtViews').textContent = artViews;
    if ($('#kpiArtLikes')) $('#kpiArtLikes').textContent = artLikes + ' likes · ' + artZooms + ' zooms';
    if ($('#kpiIdentified')) $('#kpiIdentified').textContent = identifiedCount;

    renderHeatmap(events);
    renderArtworkLeaderboard(events);
    renderBarList('#anaGeoBars', geoCounts, 'No geolocation data yet');
    renderBarList('#anaDeviceBars', deviceCounts, 'No device data yet');
    renderBarList('#anaRefBars', refCounts, 'No referrer data yet');

    // Sessions & Identified Collectors Table
    var eventsBySession = {};
    events.forEach(function (e) {
      if (!e.session_id) return;
      if (!eventsBySession[e.session_id]) eventsBySession[e.session_id] = [];
      eventsBySession[e.session_id].push(e);
    });

    var tbody = $('#anaSessionsBody');
    if (tbody) {
      if (!sessions.length) {
        tbody.innerHTML = '<tr><td colspan="7" style="text-align:center;padding:24px;color:var(--ink-soft);">No consented visitor sessions recorded yet.</td></tr>';
      } else {
        tbody.innerHTML = sessions.slice(0, 60).map(function (s) {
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
          var summaryItems = viewedTitles.slice(0, 3);
          if (milestones.length) summaryItems.push('[' + milestones.join(', ') + ']');
          var who = (s.collector_name || s.collector_email)
            ? '<strong>' + escapeHtml(s.collector_name || 'Collector') + '</strong><br><span class="hint">' + escapeHtml(s.collector_email || '') + '</span>'
            : '<span class="hint">Anonymous (' + escapeHtml((s.visitor_id || '').slice(0, 10)) + ')</span>';
          var loc = [s.city, s.region, s.country].filter(Boolean).join(', ') || s.timezone || '—';
          var when = s.started_at ? new Date(s.started_at).toLocaleString() : '—';
          var siteBadge = (s.site_section === 'newvoices') ? '<span class="ana-site-pill nv">New Voices</span>' : '<span class="ana-site-pill main">Rivani Main</span>';

          return [
            '<tr>',
            '  <td>' + escapeHtml(when) + '</td>',
            '  <td>' + siteBadge + '</td>',
            '  <td>' + who + '</td>',
            '  <td>' + escapeHtml(loc) + '</td>',
            '  <td>' + escapeHtml([s.device_type, s.os, s.browser].filter(Boolean).join(' · ')) + '</td>',
            '  <td>' + formatDuration(s.duration_sec) + ' · ' + (s.max_scroll_pct || 0) + '%</td>',
            '  <td>' + escapeHtml(summaryItems.join(', ') || '—') + '</td>',
            '</tr>'
          ].join('');
        }).join('');
      }
    }
  }

  function exportAnalyticsCsv() {
    var data = getFilteredData();
    var headers = ['started_at', 'site_section', 'visitor_id', 'collector_name', 'collector_email', 'city', 'region', 'country', 'device_type', 'os', 'browser', 'referrer', 'duration_sec', 'max_scroll_pct'];
    var rows = [headers.join(',')];
    data.sessions.forEach(function (s) {
      var line = headers.map(function (h) {
        var v = s[h] === null || s[h] === undefined ? '' : String(s[h]);
        return '"' + v.replace(/"/g, '""') + '"';
      }).join(',');
      rows.push(line);
    });
    var blob = new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' });
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = 'rivani-visitor-analytics.csv';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  }

  function initAnalyticsPanel() {
    var navBtn = $('#navAnalytics');
    if (navBtn) {
      navBtn.addEventListener('click', function () {
        loadAnalytics(false);
      });
    }
    if ($('#anaSiteFilter')) $('#anaSiteFilter').addEventListener('change', function () { loadAnalytics(true); });
    if ($('#anaRangeFilter')) {
      $('#anaRangeFilter').addEventListener('change', function () {
        if ($('#anaRangeFilter').value !== 'custom') {
          if ($('#anaFromDt')) $('#anaFromDt').value = '';
          if ($('#anaToDt')) $('#anaToDt').value = '';
        }
        renderAnalytics();
      });
    }
    if ($('#anaFromDt')) {
      $('#anaFromDt').addEventListener('change', function () {
        if ($('#anaRangeFilter')) $('#anaRangeFilter').value = 'custom';
        renderAnalytics();
      });
    }
    if ($('#anaToDt')) {
      $('#anaToDt').addEventListener('change', function () {
        if ($('#anaRangeFilter')) $('#anaRangeFilter').value = 'custom';
        renderAnalytics();
      });
    }
    if ($('#anaRefreshBtn')) $('#anaRefreshBtn').addEventListener('click', function () { loadAnalytics(true); });
    if ($('#anaExportBtn')) $('#anaExportBtn').addEventListener('click', exportAnalyticsCsv);

    $$('[data-ana-lb]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        activeLeaderboardTab = btn.getAttribute('data-ana-lb');
        $$('[data-ana-lb]').forEach(function (b) {
          b.classList.toggle('active', b === btn);
        });
        renderAnalytics();
      });
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initAnalyticsPanel);
  } else {
    initAnalyticsPanel();
  }
})();
