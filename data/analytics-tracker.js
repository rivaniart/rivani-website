// Rivani Fine Art & New Voices — DPDPA-Compliant First-Party Telemetry, Funnels & Click Heatmaps
// Strictly gated by window._hasAnalyticsConsent() (DPDPA 2023). Never logs passwords or raw form values.
(function () {
  'use strict';

  var SITE_SECTION = window.RIVANI_SITE_SECTION || 'main';
  var CONSENT_KEY = 'rivani_dpdpa_consent';
  var LEGACY_CONSENT_KEY = 'rivaniCookieConsent';
  var VISITOR_KEY = 'rivaniVisitorId';
  var VISIT_COUNT_KEY = 'rivani_visit_count_' + SITE_SECTION;
  var SESSION_KEY = 'rivaniSessionId_' + SITE_SECTION;
  var SESSION_COUNTED_KEY = 'rivaniSessionCounted_' + SITE_SECTION;
  var GEO_CACHE_KEY = 'rivaniGeoCache';
  var UTM_KEY = 'rivaniUtmParams_' + SITE_SECTION;
  var SCROLL_MILESTONES_KEY = 'rivaniScrollMilestones_' + SITE_SECTION;
  var APPROVED_UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'fbclid', 'gclid'];
  var ACTIVE_IDLE_MS = 30000;
  var MAX_CLICKS_PER_SESSION = 120;
  var STAGE_ORDER = ['landing', 'browsing', 'artwork_view', 'inquiry_open', 'form_started', 'submitted'];

  var started = false;
  var activeAccumulatedMs = 0;
  var lastActiveTickMs = Date.now();
  var lastInteractionMs = Date.now();
  var maxScrollPct = 0;
  var activeArtContext = null;
  var eventQueue = [];
  var flushTimer = null;
  var heartbeatTimer = null;
  var modalTimer = null;
  var cardTimers = {};
  var cardObserver = null;

  var currentStage = 'landing';
  var furthestStage = 'landing';
  var stageStartMs = Date.now();
  var stageDurations = {};
  var clicksCount = 0;
  var lastField = '';
  var focusedFields = {};
  var filledFields = {};
  var clientErrors = [];
  var exitStatus = 'active';

  function hasAnalyticsConsent() {
    if (typeof window._hasAnalyticsConsent === 'function') {
      return !!window._hasAnalyticsConsent();
    }
    try {
      var raw = localStorage.getItem(CONSENT_KEY) || localStorage.getItem(LEGACY_CONSENT_KEY);
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      return !!(parsed && (parsed.analytics === true || parsed.accepted === 'all' || parsed.level === 'all'));
    } catch (e) {
      return false;
    }
  }

  function randomId(prefix) {
    return prefix + '_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  function getVisitorId() {
    try {
      var id = localStorage.getItem(VISITOR_KEY);
      if (!id) {
        id = randomId('rv');
        localStorage.setItem(VISITOR_KEY, id);
      }
      return id;
    } catch (e) {
      return randomId('rv');
    }
  }

  function getOrCreateSessionId() {
    try {
      var sid = sessionStorage.getItem(SESSION_KEY);
      if (!sid) {
        sid = randomId('ses');
        sessionStorage.setItem(SESSION_KEY, sid);
      }
      return sid;
    } catch (e) {
      return randomId('ses');
    }
  }

  function getVisitCount() {
    try {
      var counted = sessionStorage.getItem(SESSION_COUNTED_KEY) === '1';
      var count = parseInt(localStorage.getItem(VISIT_COUNT_KEY) || '0', 10) || 0;
      if (!counted) {
        count += 1;
        localStorage.setItem(VISIT_COUNT_KEY, String(count));
        sessionStorage.setItem(SESSION_COUNTED_KEY, '1');
      }
      return count;
    } catch (e) {
      return 1;
    }
  }

  function detectDevice() {
    var ua = navigator.userAgent || '';
    var deviceType = 'Desktop';
    if (/ipad|tablet|playbook|silk/i.test(ua)) deviceType = 'Tablet';
    else if (/mobi|android|iphone|ipod/i.test(ua)) deviceType = 'Mobile';

    var os = 'Other';
    if (/Mac OS X|Macintosh/i.test(ua)) os = 'macOS';
    else if (/Windows/i.test(ua)) os = 'Windows';
    else if (/iPhone|iPad|iPod/i.test(ua)) os = 'iOS';
    else if (/Android/i.test(ua)) os = 'Android';
    else if (/Linux/i.test(ua)) os = 'Linux';

    var browser = 'Other';
    if (/Edg\//i.test(ua)) browser = 'Edge';
    else if (/Chrome\//i.test(ua) && !/Chromium/i.test(ua)) browser = 'Chrome';
    else if (/Safari\//i.test(ua) && !/Chrome/i.test(ua)) browser = 'Safari';
    else if (/Firefox\//i.test(ua)) browser = 'Firefox';

    var vw = window.innerWidth || 0;
    var vh = window.innerHeight || 0;
    var net = (navigator.connection && navigator.connection.effectiveType) ? String(navigator.connection.effectiveType) : '';

    return {
      device_type: deviceType,
      os: os,
      browser: browser,
      screen_res: vw + '×' + vh,
      language: (navigator.language || '').slice(0, 24),
      network_type: net.slice(0, 24)
    };
  }

  function getBrowserTimezone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch (e) {
      return '';
    }
  }

  function getApprovedAttribution() {
    var out = {};
    try {
      var params = new URLSearchParams(window.location.search || '');
      APPROVED_UTM_KEYS.forEach(function (k) {
        var val = params.get(k);
        if (val) out[k] = String(val).trim().slice(0, 120);
      });
      if (Object.keys(out).length) {
        sessionStorage.setItem(UTM_KEY, JSON.stringify(out));
        return out;
      }
      var saved = sessionStorage.getItem(UTM_KEY);
      if (saved) return JSON.parse(saved) || {};
    } catch (e) {}
    return out;
  }

  function fetchGeoConsented() {
    try {
      var cached = sessionStorage.getItem(GEO_CACHE_KEY);
      if (cached) return Promise.resolve(JSON.parse(cached));
    } catch (e) {}

    return fetch('https://ipwho.is/')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var browserTz = getBrowserTimezone();
        var ipTz = (d && d.timezone && d.timezone.id) || '';
        var geo = {
          ip_address: (d && d.ip) ? String(d.ip).slice(0, 64) : '',
          country: (d && d.country) || '',
          region: (d && d.region) || '',
          city: (d && d.city) || '',
          timezone: browserTz || ipTz,
          ip_timezone: ipTz,
          timezone_mismatch: !!(browserTz && ipTz && browserTz !== ipTz),
          ip_org: (d && d.connection && d.connection.isp) || ''
        };
        try { sessionStorage.setItem(GEO_CACHE_KEY, JSON.stringify(geo)); } catch (e) {}
        return geo;
      })
      .catch(function () {
        return {
          ip_address: '',
          country: '',
          region: '',
          city: '',
          timezone: getBrowserTimezone(),
          ip_timezone: '',
          timezone_mismatch: false,
          ip_org: ''
        };
      });
  }

  function getClient() {
    return (window.sbClient && typeof window.sbClient.from === 'function') ? window.sbClient : null;
  }

  function stageIndex(name) {
    var idx = STAGE_ORDER.indexOf(name);
    return idx === -1 ? 0 : idx;
  }

  function accumulateStageTime() {
    var now = Date.now();
    var sec = Math.max(0, Math.round((now - stageStartMs) / 1000));
    if (sec > 0) {
      stageDurations[currentStage] = (stageDurations[currentStage] || 0) + sec;
    }
    stageStartMs = now;
  }

  function setStage(nextStage) {
    if (!hasAnalyticsConsent()) return;
    if (!nextStage || nextStage === currentStage) return;
    accumulateStageTime();
    currentStage = nextStage;
    if (stageIndex(nextStage) > stageIndex(furthestStage)) {
      furthestStage = nextStage;
    }
    if (nextStage === 'submitted') {
      exitStatus = 'submitted';
    }
    queueEvent({
      event_type: 'stage_transition',
      event_stage: nextStage,
      meta: { stage: nextStage, furthest: furthestStage }
    });
    upsertSessionStats(false);
  }

  function tickActiveTime() {
    var now = Date.now();
    if (document.visibilityState === 'visible' && (now - lastInteractionMs) <= ACTIVE_IDLE_MS) {
      var delta = now - lastActiveTickMs;
      if (delta > 0 && delta <= ACTIVE_IDLE_MS) {
        activeAccumulatedMs += delta;
      }
    }
    lastActiveTickMs = now;
  }

  function recordActivity() {
    tickActiveTime();
    lastInteractionMs = Date.now();
  }

  function getActiveDurationSec() {
    tickActiveTime();
    return Math.max(1, Math.round(activeAccumulatedMs / 1000));
  }

  function getSkippedFields() {
    return Object.keys(focusedFields).filter(function (f) { return !filledFields[f]; }).slice(0, 20);
  }

  function getSafeFieldLabel(el) {
    if (!el || !el.tagName) return '';
    var type = (el.getAttribute('type') || '').toLowerCase();
    if (type === 'password') return 'password_field';
    return (el.id || el.name || el.getAttribute('placeholder') || el.tagName.toLowerCase()).slice(0, 60);
  }

  function getSafeTargetLabel(el) {
    if (!el || !el.tagName) return '';
    var tag = el.tagName.toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') {
      return tag + '#' + getSafeFieldLabel(el);
    }
    var label = (el.getAttribute('aria-label') || el.innerText || el.id || '').replace(/\s+/g, ' ').trim().slice(0, 48);
    return label ? (tag + ': ' + label) : tag;
  }

  function queueEvent(evt) {
    if (!hasAnalyticsConsent() || !getClient()) return;
    eventQueue.push(Object.assign({
      session_id: getOrCreateSessionId(),
      visitor_id: getVisitorId(),
      site_section: SITE_SECTION,
      event_stage: evt.event_stage || currentStage
    }, evt));
    if (eventQueue.length >= 8) flushEvents(false);
  }

  function postSupabaseKeepalive(table, method, bodyObj, queryStr) {
    var cfg = window.RIVANI_CONFIG || {};
    if (!cfg.supabaseUrl || !cfg.supabaseKey || typeof fetch !== 'function') return false;
    try {
      fetch(cfg.supabaseUrl + '/rest/v1/' + table + (queryStr || ''), {
        method: method,
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          'apikey': cfg.supabaseKey,
          'Authorization': 'Bearer ' + cfg.supabaseKey,
          'Prefer': method === 'POST' ? 'resolution=merge-duplicates,return=minimal' : 'return=minimal'
        },
        body: JSON.stringify(bodyObj)
      }).catch(function () {});
      return true;
    } catch (e) {
      return false;
    }
  }

  function flushEvents(useKeepalive) {
    var sb = getClient();
    if (!sb || !eventQueue.length) return;
    var batch = eventQueue.splice(0, eventQueue.length);
    if (useKeepalive && postSupabaseKeepalive('analytics_events', 'POST', batch)) return;
    sb.from('analytics_events').insert(batch).then(function (r) {
      if (r && r.error) console.warn('Analytics event insert error:', r.error.message);
    });
  }

  function buildSessionPatch() {
    accumulateStageTime();
    return {
      session_id: getOrCreateSessionId(),
      visitor_id: getVisitorId(),
      site_section: SITE_SECTION,
      duration_sec: getActiveDurationSec(),
      max_scroll_pct: maxScrollPct,
      current_stage: currentStage,
      furthest_stage: furthestStage,
      stage_durations: stageDurations,
      clicks_count: clicksCount,
      last_field: lastField || null,
      skipped_fields: getSkippedFields(),
      client_errors: clientErrors.slice(0, 10),
      exit_status: exitStatus,
      last_seen_at: new Date().toISOString()
    };
  }

  function upsertSessionStats(useKeepalive) {
    if (!hasAnalyticsConsent()) return;
    var sb = getClient();
    if (!sb) return;
    var patch = buildSessionPatch();
    if (useKeepalive && postSupabaseKeepalive('visitor_sessions', 'POST', [patch], '?on_conflict=session_id')) return;
    sb.from('visitor_sessions').upsert([patch], { onConflict: 'session_id' }).then(function (r) {
      if (r && r.error) console.warn('Analytics session upsert error:', r.error.message);
    });
  }

  function getReachedMilestones() {
    try {
      var raw = sessionStorage.getItem(SCROLL_MILESTONES_KEY);
      return raw ? (JSON.parse(raw) || {}) : {};
    } catch (e) {
      return {};
    }
  }

  function computeScrollPct() {
    var docH = Math.max(document.documentElement.scrollHeight, document.body.scrollHeight, 1);
    var pct = Math.min(100, Math.round(((window.scrollY + window.innerHeight) / docH) * 100));
    if (pct > maxScrollPct) maxScrollPct = pct;

    if (pct > 15 && stageIndex(currentStage) < stageIndex('browsing')) {
      setStage('browsing');
    }

    var reached = getReachedMilestones();
    var updated = false;
    [25, 50, 75, 100].forEach(function (m) {
      if (pct >= m && !reached[m]) {
        reached[m] = true;
        updated = true;
        queueEvent({
          event_type: 'scroll_milestone',
          scroll_y_pct: m,
          meta: { milestone: m + '%', path: window.location.pathname || '/' }
        });
      }
    });
    if (updated) {
      try { sessionStorage.setItem(SCROLL_MILESTONES_KEY, JSON.stringify(reached)); } catch (e) {}
    }
  }

  function startTracking() {
    if (!hasAnalyticsConsent() || started) return;
    var sb = getClient();
    if (!sb) return;
    started = true;

    var vid = getVisitorId();
    var sid = getOrCreateSessionId();
    var visitCount = getVisitCount();
    var dev = detectDevice();
    var attr = getApprovedAttribution();
    computeScrollPct();

    fetchGeoConsented().then(function (geo) {
      var sessionRow = {
        session_id: sid,
        visitor_id: vid,
        site_section: SITE_SECTION,
        visit_count: visitCount,
        ip_address: geo.ip_address,
        country: geo.country,
        region: geo.region,
        city: geo.city,
        timezone: geo.timezone,
        ip_timezone: geo.ip_timezone,
        timezone_mismatch: geo.timezone_mismatch,
        ip_org: geo.ip_org,
        device_type: dev.device_type,
        os: dev.os,
        browser: dev.browser,
        screen_res: dev.screen_res,
        language: dev.language,
        network_type: dev.network_type,
        referrer: document.referrer ? document.referrer.slice(0, 200) : 'Direct',
        landing_path: window.location.pathname || '/',
        utm_source: attr.utm_source || null,
        utm_medium: attr.utm_medium || null,
        utm_campaign: attr.utm_campaign || null,
        utm_content: attr.utm_content || null,
        fbclid: attr.fbclid || null,
        gclid: attr.gclid || null,
        current_stage: currentStage,
        furthest_stage: furthestStage,
        stage_durations: stageDurations,
        clicks_count: clicksCount,
        exit_status: exitStatus,
        duration_sec: getActiveDurationSec(),
        max_scroll_pct: maxScrollPct,
        last_seen_at: new Date().toISOString()
      };

      sb.from('visitor_sessions').upsert([sessionRow], { onConflict: 'session_id' }).then(function (r) {
        if (r && r.error) console.warn('Analytics session init error:', r.error.message);
      });
    });

    var pageMeta = { path: window.location.pathname || '/' };
    if (Object.keys(attr).length) pageMeta.utm = attr;
    queueEvent({ event_type: 'page_view', meta: pageMeta });

    window.addEventListener('scroll', function () {
      recordActivity();
      computeScrollPct();
    }, { passive: true });
    ['mousemove', 'keydown', 'touchstart'].forEach(function (evtName) {
      document.addEventListener(evtName, recordActivity, { passive: true });
    });

    // Safe field interaction & funnel detection (never reads input values!)
    document.addEventListener('focusin', function (e) {
      var el = e.target;
      if (!el || !el.tagName || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      var label = getSafeFieldLabel(el);
      if (!label) return;
      lastField = label;
      focusedFields[label] = true;
      if (stageIndex(currentStage) < stageIndex('form_started')) {
        setStage('form_started');
      }
    }, true);

    document.addEventListener('change', function (e) {
      var el = e.target;
      if (!el || !el.tagName || !/^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      var label = getSafeFieldLabel(el);
      if (!label) return;
      if (el.value && String(el.value).trim().length > 0) {
        filledFields[label] = true;
      }
    }, true);

    // Client error diagnostics
    window.addEventListener('error', function (e) {
      if (clientErrors.length < 10 && e && e.message) {
        clientErrors.push(String(e.message).slice(0, 140));
      }
    });
    window.addEventListener('unhandledrejection', function (e) {
      if (clientErrors.length < 10 && e && e.reason) {
        clientErrors.push(String(e.reason.message || e.reason).slice(0, 140));
      }
    });

    document.addEventListener('click', function (e) {
      recordActivity();
      if (clicksCount < MAX_CLICKS_PER_SESSION) {
        clicksCount += 1;
        var vw = Math.max(window.innerWidth, 1);
        var vh = Math.max(window.innerHeight, 1);
        var docH = Math.max(document.documentElement.scrollHeight, 1);
        var xPct = Math.round((e.clientX / vw) * 1000) / 10;
        var yPct = Math.round((e.pageY / docH) * 1000) / 10;
        var viewYPct = Math.round((e.clientY / vh) * 1000) / 10;
        var targetTag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
        var targetLabel = getSafeTargetLabel(e.target);
        queueEvent({
          event_type: 'click_heatmap',
          event_stage: currentStage,
          target_label: targetLabel,
          x_pct: xPct,
          y_pct: yPct,
          scroll_y_pct: viewYPct,
          meta: { tag: targetTag, label: targetLabel, stage: currentStage }
        });
      }

      var waEl = e.target && e.target.closest ? e.target.closest('a[href*="wa.me"], a[href*="whatsapp.com"], #submitWhatsApp, #popWhatsAppBtn, [data-whatsapp-track]') : null;
      if (waEl) {
        var waArt = activeArtContext || null;
        if (stageIndex(currentStage) < stageIndex('inquiry_open')) setStage('inquiry_open');
        queueEvent({
          event_type: 'whatsapp_click',
          artwork_id: waArt ? Number(waArt.id) : null,
          artwork_title: waArt ? (waArt.title || '') : null,
          meta: {
            source: waEl.id || waEl.getAttribute('data-whatsapp-track') || 'whatsapp_link',
            href: (waEl.getAttribute('href') || '').slice(0, 160),
            path: window.location.pathname || '/'
          }
        });
      }

      var inqTrigger = e.target && e.target.closest ? e.target.closest('#modalInquireEmail, #modalInquireForm, #openLedgerBtn, [data-open-inquiry], .ledger-open-btn') : null;
      if (inqTrigger && stageIndex(currentStage) < stageIndex('inquiry_open')) {
        setStage('inquiry_open');
      }
    }, { passive: true });

    flushTimer = setInterval(function () { flushEvents(false); }, 5000);
    heartbeatTimer = setInterval(function () { upsertSessionStats(false); }, 15000);

    function handleExit() {
      if (exitStatus !== 'submitted') exitStatus = 'exited';
      tickActiveTime();
      flushCardDwells();
      stopArtworkModalTimer();
      flushEvents(true);
      upsertSessionStats(true);
    }

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        handleExit();
      } else {
        if (exitStatus !== 'submitted') exitStatus = 'active';
        lastActiveTickMs = Date.now();
        lastInteractionMs = Date.now();
        stageStartMs = Date.now();
      }
    });
    window.addEventListener('pagehide', handleExit);
    window.addEventListener('beforeunload', handleExit);
  }

  function flushCardDwells() {
    var now = Date.now();
    Object.keys(cardTimers).forEach(function (id) {
      var rec = cardTimers[id];
      if (rec.enterMs) {
        rec.totalMs += (now - rec.enterMs);
        rec.enterMs = null;
      }
      if (rec.totalMs >= 1500) {
        queueEvent({
          event_type: 'artwork_dwell',
          artwork_id: Number(id),
          artwork_title: rec.title,
          duration_ms: Math.round(rec.totalMs),
          meta: { source: 'grid_card' }
        });
        rec.totalMs = 0;
      }
    });
  }

  function stopArtworkModalTimer() {
    if (!modalTimer) return;
    var dur = Date.now() - modalTimer.startMs;
    if (dur >= 800) {
      queueEvent({
        event_type: 'artwork_dwell',
        artwork_id: Number(modalTimer.id),
        artwork_title: modalTimer.title,
        duration_ms: Math.round(dur),
        meta: { source: 'detail_modal' }
      });
    }
    modalTimer = null;
  }

  window.RivaniAnalytics = {
    enable: function () {
      startTracking();
    },
    trackStage: function (stage) {
      setStage(stage);
    },
    trackArtworkView: function (art) {
      if (!hasAnalyticsConsent() || !art) return;
      activeArtContext = art;
      if (stageIndex(currentStage) < stageIndex('artwork_view')) setStage('artwork_view');
      queueEvent({
        event_type: 'artwork_view',
        artwork_id: Number(art.id),
        artwork_title: art.title || ''
      });
      stopArtworkModalTimer();
      modalTimer = { id: Number(art.id), title: art.title || '', startMs: Date.now() };
    },
    stopArtworkView: function () {
      activeArtContext = null;
      stopArtworkModalTimer();
    },
    trackArtworkZoom: function (art, meta) {
      if (!hasAnalyticsConsent()) return;
      var targetArt = art || activeArtContext;
      if (!targetArt) return;
      queueEvent({
        event_type: 'artwork_zoom',
        artwork_id: Number(targetArt.id),
        artwork_title: targetArt.title || '',
        meta: meta || {}
      });
    },
    trackArtworkLike: function (art, liked) {
      if (!hasAnalyticsConsent() || !art) return;
      queueEvent({
        event_type: liked ? 'artwork_like' : 'artwork_unlike',
        artwork_id: Number(art.id),
        artwork_title: art.title || ''
      });
    },
    identifyVisitor: function (info) {
      if (!hasAnalyticsConsent()) return;
      var sb = getClient();
      if (!sb || !info) return;
      var patch = { session_id: getOrCreateSessionId(), visitor_id: getVisitorId() };
      if (info.name) patch.collector_name = String(info.name).slice(0, 120);
      if (info.email) patch.collector_email = String(info.email).slice(0, 160);
      if (info.city) patch.collector_city = String(info.city).slice(0, 100);
      sb.from('visitor_sessions').upsert([patch], { onConflict: 'session_id' }).then(function () {}, function () {});
    },
    trackEvent: function (type, art, meta) {
      if (!hasAnalyticsConsent()) return;
      if (type === 'inquiry_submit' || type === 'artist_open_call') {
        setStage('submitted');
      }
      queueEvent({
        event_type: type,
        artwork_id: art ? Number(art.id) : null,
        artwork_title: art ? (art.title || '') : null,
        meta: meta || {}
      });
      flushEvents(false);
    },
    observeCards: function (selector, resolveArt) {
      if (typeof IntersectionObserver === 'undefined') return;
      if (cardObserver) cardObserver.disconnect();
      cardObserver = new IntersectionObserver(function (entries) {
        if (!hasAnalyticsConsent()) return;
        var now = Date.now();
        entries.forEach(function (entry) {
          var art = resolveArt(entry.target);
          if (!art || !art.id) return;
          var key = String(art.id);
          if (!cardTimers[key]) {
            cardTimers[key] = { title: art.title || '', enterMs: null, totalMs: 0 };
          }
          if (entry.isIntersecting) {
            if (!cardTimers[key].enterMs) cardTimers[key].enterMs = now;
          } else if (cardTimers[key].enterMs) {
            cardTimers[key].totalMs += (now - cardTimers[key].enterMs);
            cardTimers[key].enterMs = null;
          }
        });
      }, { threshold: 0.6 });

      Array.prototype.slice.call(document.querySelectorAll(selector)).forEach(function (el) {
        cardObserver.observe(el);
      });
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startTracking);
  } else {
    startTracking();
  }
})();
