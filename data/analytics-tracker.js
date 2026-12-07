// Rivani Fine Art & New Voices — DPDPA-Compliant Analytics, Heatmaps & Engagement Tracker
// Mode 1 (Default / Essential): Strictly anonymous, non-personal aggregate telemetry (no persistent visitor ID, no IP/ISP lookup, no personal linking).
// Mode 2 (Consented "Accept All"): Adds persistent visitor ID, IP-derived city/country geolocation, and voluntary collector linking.
(function () {
  'use strict';

  var SITE_SECTION = window.RIVANI_SITE_SECTION || 'main';
  var CONSENT_KEY = 'rivaniCookieConsent';
  var VISITOR_KEY = 'rivaniVisitorId';
  var SESSION_KEY = 'rivaniSessionId_' + SITE_SECTION;
  var GEO_CACHE_KEY = 'rivaniGeoCache';
  var UTM_KEY = 'rivaniUtmParams_' + SITE_SECTION;
  var SCROLL_MILESTONES_KEY = 'rivaniScrollMilestones_' + SITE_SECTION;
  var APPROVED_UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];
  var ACTIVE_IDLE_MS = 30000;

  var started = false;
  var enriched = false;
  var sessionStartMs = Date.now();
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
  var ephemeralVisitorId = 'anon_' + Math.random().toString(36).slice(2, 10);

  function randomId(prefix) {
    return prefix + '_' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
  }

  function hasFullConsent() {
    try {
      var raw = localStorage.getItem(CONSENT_KEY);
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      return parsed && parsed.level === 'all';
    } catch (e) {
      return false;
    }
  }

  function getVisitorId() {
    if (!hasFullConsent()) return ephemeralVisitorId;
    try {
      var id = localStorage.getItem(VISITOR_KEY);
      if (!id) {
        id = randomId('rv');
        localStorage.setItem(VISITOR_KEY, id);
      }
      return id;
    } catch (e) {
      return ephemeralVisitorId;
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

    return {
      device_type: deviceType,
      os: os,
      browser: browser,
      screen_res: (window.screen ? window.screen.width + '×' + window.screen.height : '')
    };
  }

  function getBrowserTimezone() {
    try {
      return Intl.DateTimeFormat().resolvedOptions().timeZone || '';
    } catch (e) {
      return '';
    }
  }

  function fetchGeoConsented() {
    try {
      var cached = sessionStorage.getItem(GEO_CACHE_KEY);
      if (cached) return Promise.resolve(JSON.parse(cached));
    } catch (e) {}

    return fetch('https://ipwho.is/')
      .then(function (r) { return r.json(); })
      .then(function (d) {
        var geo = {
          country: (d && d.country) || '',
          region: (d && d.region) || '',
          city: (d && d.city) || '',
          timezone: (d && d.timezone && d.timezone.id) || getBrowserTimezone(),
          ip_org: (d && d.connection && d.connection.isp) || ''
        };
        try { sessionStorage.setItem(GEO_CACHE_KEY, JSON.stringify(geo)); } catch (e) {}
        return geo;
      })
      .catch(function () {
        return { country: '', region: '', city: '', timezone: getBrowserTimezone(), ip_org: '' };
      });
  }

  function getClient() {
    return (window.sbClient && typeof window.sbClient.from === 'function') ? window.sbClient : null;
  }

  function queueEvent(evt) {
    if (!getClient()) return;
    eventQueue.push(Object.assign({
      session_id: getOrCreateSessionId(),
      visitor_id: getVisitorId(),
      site_section: SITE_SECTION
    }, evt));
    if (eventQueue.length >= 10) flushEvents();
  }

  function flushEvents() {
    var sb = getClient();
    if (!sb || !eventQueue.length) return;
    var batch = eventQueue.splice(0, eventQueue.length);
    sb.from('analytics_events').insert(batch).then(function (r) {
      if (r && r.error) console.warn('Analytics event insert error:', r.error.message);
    });
  }

  function getApprovedUtmParams() {
    var utm = {};
    try {
      var params = new URLSearchParams(window.location.search || '');
      APPROVED_UTM_KEYS.forEach(function (k) {
        var val = params.get(k);
        if (val) utm[k] = String(val).trim().slice(0, 120);
      });
      if (Object.keys(utm).length) {
        sessionStorage.setItem(UTM_KEY, JSON.stringify(utm));
        return utm;
      }
      var saved = sessionStorage.getItem(UTM_KEY);
      if (saved) return JSON.parse(saved) || {};
    } catch (e) {}
    return utm;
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

  function updateSessionStats() {
    var sb = getClient();
    if (!sb) return;
    var dur = getActiveDurationSec();
    sb.from('visitor_sessions').update({
      duration_sec: dur,
      max_scroll_pct: maxScrollPct,
      last_seen_at: new Date().toISOString()
    }).eq('session_id', getOrCreateSessionId()).then(function (r) {
      if (r && r.error) console.warn('Analytics session update error:', r.error.message);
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

  function enrichWithConsentedGeo() {
    if (enriched || !hasFullConsent()) return;
    var sb = getClient();
    if (!sb) return;
    enriched = true;
    var vid = getVisitorId();
    var sid = getOrCreateSessionId();
    fetchGeoConsented().then(function (geo) {
      sb.from('visitor_sessions').update({
        visitor_id: vid,
        country: geo.country,
        region: geo.region,
        city: geo.city,
        timezone: geo.timezone,
        ip_org: geo.ip_org
      }).eq('session_id', sid).then(function () {}, function () {});
    });
  }

  function startTracking() {
    if (started) {
      enrichWithConsentedGeo();
      return;
    }
    var sb = getClient();
    if (!sb) return;
    started = true;

    var vid = getVisitorId();
    var sid = getOrCreateSessionId();
    var dev = detectDevice();
    computeScrollPct();

    var createdKey = 'rivaniSessionCreated_' + sid;
    var alreadyCreated = false;
    try { alreadyCreated = sessionStorage.getItem(createdKey) === '1'; } catch (e) {}

    var initGeoPromise = hasFullConsent()
      ? fetchGeoConsented()
      : Promise.resolve({ country: '', region: '', city: '', timezone: getBrowserTimezone(), ip_org: '' });

    initGeoPromise.then(function (geo) {
      if (hasFullConsent()) enriched = true;
      var sessionRow = {
        session_id: sid,
        visitor_id: vid,
        site_section: SITE_SECTION,
        country: geo.country,
        region: geo.region,
        city: geo.city,
        timezone: geo.timezone,
        ip_org: geo.ip_org,
        device_type: dev.device_type,
        os: dev.os,
        browser: dev.browser,
        screen_res: dev.screen_res,
        referrer: document.referrer ? document.referrer.slice(0, 200) : 'Direct',
        landing_path: window.location.pathname || '/',
        duration_sec: 1,
        max_scroll_pct: maxScrollPct,
        last_seen_at: new Date().toISOString()
      };

      if (alreadyCreated) {
        sb.from('visitor_sessions').update({
          last_seen_at: new Date().toISOString(),
          max_scroll_pct: maxScrollPct
        }).eq('session_id', sid).then(function (r) {
          if (r && r.error) console.warn('Analytics session update error:', r.error.message);
        });
      } else {
        sb.from('visitor_sessions').insert([sessionRow]).then(function (r) {
          if (r && r.error) {
            console.warn('Analytics session insert error:', r.error.message);
          } else {
            try { sessionStorage.setItem(createdKey, '1'); } catch (e) {}
          }
        });
      }
    });

    var utmParams = getApprovedUtmParams();
    var pageMeta = { path: window.location.pathname || '/' };
    if (Object.keys(utmParams).length) pageMeta.utm = utmParams;
    queueEvent({ event_type: 'page_view', meta: pageMeta });

    window.addEventListener('scroll', function () {
      recordActivity();
      computeScrollPct();
    }, { passive: true });
    ['mousemove', 'keydown', 'touchstart'].forEach(function (evtName) {
      document.addEventListener(evtName, recordActivity, { passive: true });
    });

    document.addEventListener('click', function (e) {
      recordActivity();
      var vw = Math.max(window.innerWidth, 1);
      var docH = Math.max(document.documentElement.scrollHeight, 1);
      var xPct = Math.round((e.clientX / vw) * 1000) / 10;
      var yPct = Math.round((e.pageY / docH) * 1000) / 10;
      var viewYPct = Math.round((e.clientY / Math.max(window.innerHeight, 1)) * 1000) / 10;
      var targetTag = e.target && e.target.tagName ? e.target.tagName.toLowerCase() : '';
      queueEvent({
        event_type: 'click_heatmap',
        x_pct: xPct,
        y_pct: yPct,
        scroll_y_pct: viewYPct,
        meta: { tag: targetTag }
      });

      var waEl = e.target && e.target.closest ? e.target.closest('a[href*="wa.me"], a[href*="whatsapp.com"], #submitWhatsApp, #popWhatsAppBtn, [data-whatsapp-track]') : null;
      if (waEl) {
        var waArt = activeArtContext || null;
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
    }, { passive: true });

    flushTimer = setInterval(flushEvents, 4000);
    heartbeatTimer = setInterval(updateSessionStats, 12000);

    document.addEventListener('visibilitychange', function () {
      if (document.visibilityState === 'hidden') {
        tickActiveTime();
        flushCardDwells();
        stopArtworkModalTimer();
        flushEvents();
        updateSessionStats();
      } else {
        lastActiveTickMs = Date.now();
        lastInteractionMs = Date.now();
      }
    });
    window.addEventListener('pagehide', function () {
      flushCardDwells();
      stopArtworkModalTimer();
      flushEvents();
      updateSessionStats();
    });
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
      enrichWithConsentedGeo();
    },
    trackArtworkView: function (art) {
      if (!art) return;
      activeArtContext = art;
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
      if (!art) return;
      queueEvent({
        event_type: liked ? 'artwork_like' : 'artwork_unlike',
        artwork_id: Number(art.id),
        artwork_title: art.title || ''
      });
    },
    identifyVisitor: function (info) {
      // Only link personal identity if visitor consented or voluntarily submitted an inquiry/email
      var sb = getClient();
      if (!sb || !info) return;
      var patch = {};
      if (info.name) patch.collector_name = String(info.name).slice(0, 120);
      if (info.email) patch.collector_email = String(info.email).slice(0, 160);
      if (info.city) patch.collector_city = String(info.city).slice(0, 100);
      if (Object.keys(patch).length) {
        sb.from('visitor_sessions').update(patch).eq('session_id', getOrCreateSessionId()).then(function () {}, function () {});
      }
    },
    trackEvent: function (type, art, meta) {
      queueEvent({
        event_type: type,
        artwork_id: art ? Number(art.id) : null,
        artwork_title: art ? (art.title || '') : null,
        meta: meta || {}
      });
    },
    observeCards: function (selector, resolveArt) {
      if (typeof IntersectionObserver === 'undefined') return;
      if (cardObserver) cardObserver.disconnect();
      cardObserver = new IntersectionObserver(function (entries) {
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
