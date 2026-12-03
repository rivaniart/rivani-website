(function () {
  'use strict';

  var ACQUISITION_ENDPOINT = 'https://script.google.com/macros/s/AKfycbzug_SlaVDnXd-pi6uC7LCzgih8sCLhxCcII3UNM9Z0VVGoKLRIHDRK7Phb7fWMmTKi/exec';
  var artworks = [];
  var settings = { hide_ai_artworks: false, hide_all_prices: false };
  var activeFilter = 'All';
  var query = '';
  var CATEGORIES = ['All', 'Abstract', 'Figurative', 'Landscape', 'Still Life', 'Works on Paper'];

  function $(s) { return document.querySelector(s); }
  function escapeHtml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function formatImg(path) {
    if (!path) return './assets/images/02_Dresden_Geometric_City.png';
    if (path.indexOf('http') === 0) return path;
    if (path.indexOf('/') === 0) return '.' + path;
    return './' + path;
  }

  function formatPrice(val) {
    if (settings.hide_all_prices) return 'Price on Request';
    if (!val || /price on request/i.test(String(val).trim())) return 'Price on Request';
    var digits = String(val).replace(/[^\d]/g, '');
    if (digits) {
      var n = parseInt(digits, 10);
      if (n > 0) return '₹' + n.toLocaleString('en-IN');
    }
    return String(val).charAt(0) === '₹' ? val : '₹' + val;
  }

  function renderFilters() {
    var el = $('#nvFilters');
    if (!el) return;
    el.innerHTML = CATEGORIES.map(function (c) {
      return '<button type="button" class="nv-filter-btn ' + (activeFilter === c ? 'active' : '') + '" data-cat="' + escapeHtml(c) + '">' + escapeHtml(c) + '</button>';
    }).join('');
    Array.prototype.slice.call(document.querySelectorAll('.nv-filter-btn')).forEach(function (btn) {
      btn.onclick = function () {
        activeFilter = btn.getAttribute('data-cat');
        renderFilters();
        renderGrid();
      };
    });
  }

  function renderGrid() {
    var q = query.toLowerCase().trim();
    var list = artworks.filter(function (a) {
      if (activeFilter !== 'All' && (!a.category || a.category.indexOf(activeFilter) === -1)) return false;
      if (!q) return true;
      var hay = [a.title, a.artist, a.category, a.medium, a.dimensions].filter(Boolean).join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    var count = $('#nvCount');
    if (count) count.textContent = list.length + ' works';

    var grid = $('#nvGrid');
    if (!grid) return;
    if (!list.length) {
      grid.innerHTML = '<div class="nv-loading">No New Voices artworks published yet. Check back soon or <a href="https://opencall.rivaniart.co" target="_blank" rel="noopener">submit your portfolio</a>!</div>';
      return;
    }

    grid.innerHTML = list.map(function (a) {
      return [
        '<article class="nv-card" data-open-id="' + a.id + '">',
        '  <div class="nv-card-img"><img loading="lazy" src="' + escapeHtml(formatImg(a.image)) + '" alt="' + escapeHtml(a.title) + '" /></div>',
        '  <div class="nv-card-body">',
        '    <div class="nv-card-artist">' + escapeHtml(a.artist || 'Emerging Artist') + '</div>',
        '    <h3>' + escapeHtml(a.title) + '</h3>',
        '    <div class="nv-card-meta">' + escapeHtml(a.medium || '') + (a.dimensions ? ' · ' + escapeHtml(a.dimensions) : '') + '</div>',
        '    <div class="nv-card-price"><span>' + escapeHtml(formatPrice(a.price)) + '</span><span style="color:var(--accent);font-size:12px;">View →</span></div>',
        '  </div>',
        '</article>'
      ].join('');
    }).join('');

    Array.prototype.slice.call(document.querySelectorAll('[data-open-id]')).forEach(function (card) {
      card.onclick = function () {
        openModal(+card.getAttribute('data-open-id'));
      };
    });
  }

  function openModal(id) {
    var a = artworks.find(function (x) { return x.id === id; });
    if (!a) return;
    var price = formatPrice(a.price);
    var waMsg = encodeURIComponent("Hello New Voices by Rivani, I would like to inquire about '" + a.title + "' by " + (a.artist || 'Emerging Artist') + " (" + price + ").");
    $('#nvModalBody').innerHTML = [
      '<div class="nv-modal-grid">',
      '  <div><img src="' + escapeHtml(formatImg(a.image)) + '" alt="' + escapeHtml(a.title) + '" /></div>',
      '  <div>',
      '    <span class="nv-tag">' + escapeHtml(a.category || 'New Voices') + '</span>',
      '    <h2 style="margin:0 0 6px;">' + escapeHtml(a.title) + '</h2>',
      '    <p style="margin:0 0 14px;color:var(--ink-soft);">By <strong>' + escapeHtml(a.artist || 'Emerging Artist') + '</strong></p>',
      '    <p style="line-height:1.6;color:var(--ink-soft);">' + escapeHtml(a.description || '') + '</p>',
      '    <p style="font-size:13px;line-height:1.7;">' +
             '<strong>Medium:</strong> ' + escapeHtml(a.medium || '—') + '<br>' +
             '<strong>Dimensions:</strong> ' + escapeHtml(a.dimensions || '—') + '<br>' +
             '<strong>Orientation:</strong> ' + escapeHtml(a.orientation || '—') + '<br>' +
             '<strong>Framing:</strong> ' + escapeHtml(a.framed_description || a.frame_type || 'Custom Archival Frame') +
             (a.framed_dimensions ? ' (' + escapeHtml(a.framed_dimensions) + ')' : '') + '<br>' +
             '<strong>Price:</strong> ' + escapeHtml(price) +
             '</p>',
      '    <div style="margin-top:20px;display:flex;gap:10px;flex-wrap:wrap;">',
      '      <a href="https://wa.me/919820009498?text=' + waMsg + '" target="_blank" rel="noopener" class="nv-btn whatsapp">Inquire on WhatsApp</a>',
      '      <a href="mailto:inquiry@rivaniart.com?subject=' + encodeURIComponent('New Voices Inquiry: ' + a.title) + '" class="nv-btn outline">Email Rivani</a>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('');
    $('#nvModal').classList.add('open');
  }

  function load() {
    renderFilters();
    var search = $('#nvSearch');
    if (search) {
      search.addEventListener('input', function (e) {
        query = e.target.value;
        renderGrid();
      });
    }
    $('#nvModalClose').onclick = function () { $('#nvModal').classList.remove('open'); };
    $('#nvModalCloseBg').onclick = function () { $('#nvModal').classList.remove('open'); };

    initComplianceAndWelcome();

    if (!window.sbClient) {
      renderGrid();
      return;
    }

    Promise.all([
      window.sbClient.from('artworks').select('*').order('id', { ascending: true }),
      window.sbClient.from('site_settings').select('*').eq('id', 1).maybeSingle().then(function (r) { return r; }, function () { return { data: null }; })
    ]).then(function (results) {
      var res = results[0];
      var sRes = results[1];
      if (sRes && sRes.data) {
        settings.hide_ai_artworks = sRes.data.hide_ai_artworks === true;
        settings.hide_all_prices = sRes.data.hide_all_prices === true;
      }
      var list = (res && res.data) ? res.data : [];
      var nvList = list.filter(function (a) {
        return a && a.site_section === 'newvoices';
      });
      // Fall back to static temporary dataset if Supabase hasn't been seeded with newvoices yet
      if (!nvList.length && Array.isArray(window.NEWVOICES_ARTWORKS)) {
        nvList = window.NEWVOICES_ARTWORKS;
      }
      artworks = nvList.filter(function (a) {
        if (!a) return false;
        if (a.status === 'draft' || a.status === 'hidden') return false;
        if (settings.hide_ai_artworks && a.is_ai_generated === true) return false;
        return true;
      }).sort(function (a, b) {
        var oa = (a.display_order !== null && a.display_order !== undefined) ? Number(a.display_order) : Number(a.id || 0);
        var ob = (b.display_order !== null && b.display_order !== undefined) ? Number(b.display_order) : Number(b.id || 0);
        return oa !== ob ? oa - ob : Number(a.id || 0) - Number(b.id || 0);
      });
      renderGrid();
    }).catch(function () {
      if (Array.isArray(window.NEWVOICES_ARTWORKS)) {
        artworks = window.NEWVOICES_ARTWORKS;
      }
      renderGrid();
    });
  }

  function initComplianceAndWelcome() {
    var cookieBanner = $('#cookieBanner');
    var consent = null;
    try { consent = JSON.parse(localStorage.getItem('rivaniCookieConsent')); } catch (e) {}
    if (cookieBanner && !consent) {
      cookieBanner.style.display = 'flex';
    }
    var acceptBtn = $('#cookieAcceptBtn');
    var essentialBtn = $('#cookieEssentialBtn');
    if (acceptBtn) {
      acceptBtn.onclick = function () {
        try { localStorage.setItem('rivaniCookieConsent', JSON.stringify({ level: 'all', at: new Date().toISOString() })); } catch (e) {}
        if (cookieBanner) cookieBanner.style.display = 'none';
      };
    }
    if (essentialBtn) {
      essentialBtn.onclick = function () {
        try { localStorage.setItem('rivaniCookieConsent', JSON.stringify({ level: 'essential', at: new Date().toISOString() })); } catch (e) {}
        if (cookieBanner) cookieBanner.style.display = 'none';
      };
    }

    var legalModal = $('#legalModal');
    Array.prototype.slice.call(document.querySelectorAll('[data-open-legal]')).forEach(function (btn) {
      btn.onclick = function () {
        if (legalModal) legalModal.classList.add('open');
      };
    });
    Array.prototype.slice.call(document.querySelectorAll('[data-legal-close]')).forEach(function (el) {
      el.onclick = function () {
        if (legalModal) legalModal.classList.remove('open');
      };
    });

    var welcomeModal = $('#welcomeEmailModal');
    var alreadyDone = false;
    try { alreadyDone = JSON.parse(localStorage.getItem('rivaniWelcomeDone') || 'false'); } catch (e) {}
    if (welcomeModal && !alreadyDone) {
      setTimeout(function () {
        welcomeModal.classList.add('open');
      }, 900);
    }

    function closeWelcome(markDone) {
      if (markDone) {
        try { localStorage.setItem('rivaniWelcomeDone', 'true'); } catch (e) {}
      }
      if (welcomeModal) welcomeModal.classList.remove('open');
    }

    Array.prototype.slice.call(document.querySelectorAll('[data-welcome-close]')).forEach(function (el) {
      el.onclick = function () { closeWelcome(true); };
    });

    var welcomeForm = $('#welcomeEmailForm');
    if (welcomeForm) {
      welcomeForm.onsubmit = function (e) {
        e.preventDefault();
        var email = ($('#welcomeEmailInput') && $('#welcomeEmailInput').value || '').trim();
        var name = ($('#welcomeNameInput') && $('#welcomeNameInput').value || '').trim() || 'New Voices Subscriber';
        var btn = $('#welcomeSubmitBtn');
        var statusEl = $('#welcomeStatus');
        if (!email) return;

        if (btn) { btn.disabled = true; btn.textContent = 'SAVING...'; }

        var formBody = new URLSearchParams();
        formBody.append('name', name);
        formBody.append('email', email);
        formBody.append('phone', '');
        formBody.append('city', '');
        formBody.append('source', 'New Voices Keep-in-Touch Popup');
        formBody.append('works', 'New Voices Collector Circle');
        formBody.append('message', 'Subscribed via New Voices Welcome Popup');

        var driveReq = fetch(ACQUISITION_ENDPOINT, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: formBody.toString()
        }).catch(function () {});

        var sbReq = (window.sbClient && typeof window.sbClient.from === 'function')
          ? window.sbClient.from('newsletter_subscribers').insert([{
              email: email,
              name: name,
              source: 'newvoices_welcome_popup'
            }]).then(function () {}, function () {})
          : Promise.resolve();

        Promise.all([driveReq, sbReq]).finally(function () {
          try { localStorage.setItem('rivaniWelcomeDone', 'true'); } catch (e) {}
          if (statusEl) {
            statusEl.style.color = '#2d6a4f';
            statusEl.textContent = 'Thank you — welcome to New Voices!';
          }
          if (btn) btn.textContent = 'SUBSCRIBED ✓';
          setTimeout(function () { closeWelcome(true); }, 1400);
        });
      };
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', load);
  } else {
    load();
  }
})();
