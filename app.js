// Rivani Fine Art — Main Application Logic
(function () {
  'use strict';

  var CONFIG = {
    whatsappNumber: '919820009498',
    acquisitionEndpoint:
      'https://script.google.com/macros/s/AKfycbzug_SlaVDnXd-pi6uC7LCzgih8sCLhxCcII3UNM9Z0VVGoKLRIHDRK7Phb7fWMmTKi/exec',
    chimeSrc: 'final.mp3',
    advisoryIntervalMs: 4000
  };

  var CATEGORIES = [
    'All',
    'Abstract',
    'Figurative',
    'Landscape',
    'Sacred & Traditional',
    'Still Life',
    'Works on Paper'
  ];

  var HERO_CHAIN_IMAGES = [
    'assets/images/image_24.jpg',
    'assets/images/image_27.jpg',
    'assets/images/image_29.jpg',
    'assets/images/image_25.jpg',
    'assets/images/image_28.jpg',
    'assets/images/image_26.jpg',
    'assets/images/image_1.jpg',
    'assets/images/image_2.jpg',
    'assets/images/image_22.jpg',
    'assets/images/image_31.jpg',
    'assets/images/image_33.jpg',
    'assets/images/image_30.jpg'
  ];

  var ADVISORY_IMAGES = [
    'assets/images/image_29.jpg',
    'assets/images/image_24.jpg',
    'assets/images/image_28.jpg',
    'assets/images/image_26.jpg',
    'assets/images/image_25.jpg',
    'assets/images/image_33.jpg'
  ];

  // Safe Storage Wrapper
  var memoryStorage = {};
  var storage = {
    get: function (key, def) {
      try {
        var item = localStorage.getItem(key);
        return item ? JSON.parse(item) : def;
      } catch (e) {
        return memoryStorage[key] || def;
      }
    },
    set: function (key, val) {
      try {
        localStorage.setItem(key, JSON.stringify(val));
      } catch (e) {
        memoryStorage[key] = val;
      }
    }
  };

  var siteSettings = Object.assign(
    { hide_ai_artworks: false, hide_all_prices: false },
    window.RIVANI_SETTINGS || {}
  );

  function formatDimensionsDisplay(raw) {
    var s = String(raw || '').trim();
    if (!s) return '';
    // Case 1: Already "47 × 35 in (120 × 90 cm)"
    if (/^\d+(?:\.\d+)?\s*[×x]\s*\d+(?:\.\d+)?\s*in\s*\([^)]*cm\)/i.test(s)) {
      return s;
    }
    // Case 2: Old format "120 × 90 cm (47 × 35 in)" -> swap to "47 × 35 in (120 × 90 cm)"
    var cmFirstMatch = s.match(/^(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)\s*cm\s*\(\s*(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)\s*in\s*\)/i);
    if (cmFirstMatch) {
      return cmFirstMatch[3] + ' × ' + cmFirstMatch[4] + ' in (' + cmFirstMatch[1] + ' × ' + cmFirstMatch[2] + ' cm)';
    }
    // Case 3: Inches only "47 × 35 in"
    var inOnly = s.match(/^(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)\s*in\b/i);
    if (inOnly) {
      var aIn = parseFloat(inOnly[1]);
      var bIn = parseFloat(inOnly[2]);
      return aIn + ' × ' + bIn + ' in (' + Math.round(aIn * 2.54) + ' × ' + Math.round(bIn * 2.54) + ' cm)';
    }
    // Case 4: Bare numbers or cm only "128×98" or "128 × 98 cm"
    var cmOnly = s.match(/^(\d+(?:\.\d+)?)\s*[×x]\s*(\d+(?:\.\d+)?)(?:\s*cm)?$/i);
    if (cmOnly) {
      var aCm = parseFloat(cmOnly[1]);
      var bCm = parseFloat(cmOnly[2]);
      return Math.round(aCm / 2.54) + ' × ' + Math.round(bCm / 2.54) + ' in (' + aCm + ' × ' + bCm + ' cm)';
    }
    return s;
  }

  function shuffleArtworks(list) {
    var arr = (list || []).slice();
    for (var i = arr.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function filterPublicArtworks(list) {
    return shuffleArtworks(list).filter(function (a) {
      if (!a || (a.site_section && a.site_section !== 'main')) return false;
      if (a.status === 'draft' || a.status === 'hidden' || a.status === 'deleted') return false;
      if (siteSettings.hide_ai_artworks && a.is_ai_generated === true) return false;
      return true;
    });
  }

  var rawArtworks = Array.isArray(window.RIVANI_ARTWORKS) ? window.RIVANI_ARTWORKS : [];
  var artworks = filterPublicArtworks(rawArtworks);
  var muse = Array.isArray(window.RIVANI_MUSE) ? window.RIVANI_MUSE : [];
  window.RIVANI_ARTWORKS = artworks;
  window.RIVANI_MUSE = muse;

  var hasSupabase = !!(window.sbClient && typeof window.sbClient.from === 'function');
  var supabaseSynced = !hasSupabase;
  var fallbackTimer = null;

  function renderSyncedStorefront() {
    renderTierFilters();
    renderArt();
    renderCount();
    renderMuse();
    renderShortlist();
  }

  // Live Supabase Sync: Fetch live published artworks & site visibility settings
  function syncFromSupabase() {
    if (!hasSupabase) return;
    var artworksReq = window.sbClient
      .from('artworks')
      .select('*')
      .order('id', { ascending: true });
    var settingsReq = window.sbClient
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .maybeSingle()
      .then(function (r) { return r; }, function () { return { data: null }; });

    fallbackTimer = setTimeout(function () {
      if (!supabaseSynced) {
        supabaseSynced = true;
        renderSyncedStorefront();
      }
    }, 3000);

    Promise.all([artworksReq, settingsReq])
      .then(function (results) {
        if (fallbackTimer) clearTimeout(fallbackTimer);
        var res = results[0];
        var settingsRes = results[1];
        if (settingsRes && settingsRes.data) {
          siteSettings.hide_ai_artworks = settingsRes.data.hide_ai_artworks === true;
          siteSettings.hide_all_prices = settingsRes.data.hide_all_prices === true;
        }
        if (res && res.data && res.data.length > 0) {
          rawArtworks = res.data;
        }
        artworks = filterPublicArtworks(rawArtworks);
        window.RIVANI_ARTWORKS = artworks;
        supabaseSynced = true;
        renderSyncedStorefront();
      })
      .catch(function (e) {
        if (fallbackTimer) clearTimeout(fallbackTimer);
        console.warn('Supabase storefront sync fallback to static dataset:', e);
        supabaseSynced = true;
        renderSyncedStorefront();
      });
  }
  syncFromSupabase();

  var COLLECTION_TIERS = ['All', 'Rivani Diamond', 'Rivani Gold', 'Rivani Silver', 'Rivani Masters'];
  var filter = 'All';
  var tierFilter = 'All';
  var query = '';
  var shortlist = storage.get('rivaniShortlist', []);
  var currentInquiryWorks = [];
  var audioChime = null;

  function $(s) { return document.querySelector(s); }
  function $$(s) { return Array.prototype.slice.call(document.querySelectorAll(s)); }

  function escapeHtml(val) {
    if (val === null || val === undefined) return '';
    return String(val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function matchCategoryFilter(cat, selectedFilter) {
    if (!cat) return false;
    if (selectedFilter === 'All') return true;
    if (selectedFilter === 'Abstract') return cat.indexOf('Abstract') !== -1;
    if (selectedFilter === 'Figurative') return cat.indexOf('Figurative') !== -1 || cat.indexOf('Figure') !== -1;
    if (selectedFilter === 'Landscape') return cat.indexOf('Landscape') !== -1 || cat.indexOf('Seascape') !== -1;
    if (selectedFilter === 'Sacred & Traditional') return /Traditional|Devotional|Sacred|Pichwai|Folk/i.test(cat);
    if (selectedFilter === 'Still Life') return cat.indexOf('Still Life') !== -1;
    if (selectedFilter === 'Works on Paper') return cat.indexOf('Works on Paper') !== -1;
    return false;
  }

  function getShortlistWorks() {
    return artworks.filter(function (a) { return shortlist.indexOf(a.id) !== -1; });
  }

  function saveShortlist() {
    storage.set('rivaniShortlist', shortlist);
    renderCount();
  }

  function playChime() {
    try {
      if (!audioChime) {
        audioChime = new Audio(CONFIG.chimeSrc);
      }
      audioChime.currentTime = 0;
      var promise = audioChime.play();
      if (promise !== undefined) {
        promise.catch(function () { /* Ignore browser autoplay restrictions */ });
      }
    } catch (e) {}
  }

  function renderCount() {
    var el = $('#shortlistCount');
    if (el) el.textContent = shortlist.length;
  }

  function toggleShortlist(id) {
    var wasIn = shortlist.indexOf(id) !== -1;
    if (wasIn) {
      shortlist = shortlist.filter(function (x) { return x !== id; });
    } else {
      shortlist = shortlist.concat([id]);
      playChime();
    }
    if (window.RivaniAnalytics) {
      var artObj = artworks.find(function (x) { return x.id === id; });
      if (artObj) window.RivaniAnalytics.trackArtworkLike(artObj, !wasIn);
    }
    saveShortlist();
    renderArt();
    renderShortlist();
  }

  function syncBodyLock() {
    if (!$('#modal.open') && !$('#shortlistDrawer.open') && !$('#inquiryModal.open')) {
      document.body.classList.remove('lock');
    }
  }

  function openWhatsAppInquiry(text) {
    var url = 'https://wa.me/' + CONFIG.whatsappNumber + '?text=' + encodeURIComponent(text);
    window.open(url, '_blank');
  }

  // Hero Background Scrolling Chain of Images
  function initHeroSlideshow() {
    var track = $('.hero-marquee-track');
    if (!track) return;

    var fullChain = HERO_CHAIN_IMAGES.concat(HERO_CHAIN_IMAGES);
    track.innerHTML = fullChain
      .map(function (src) {
        return '<div class="hero-marquee-card" style="background-image: url(\'' + escapeHtml(src) + '\');"></div>';
      })
      .join('');
  }

  // Advisory Section Slideshow
  function initAdvisorySlideshow() {
    var slider = $('.advisory-slider');
    if (!slider) return;

    slider.innerHTML = ADVISORY_IMAGES
      .map(function (src, idx) {
        return '<div class="advisory-slide ' + (idx === 0 ? 'active' : '') + '" style="background-image: url(\'' + escapeHtml(src) + '\');"></div>';
      })
      .join('');

    var currentSlide = 0;
    var slides = $$('.advisory-slide');
    if (slides.length > 1) {
      setInterval(function () {
        slides[currentSlide].classList.remove('active');
        currentSlide = (currentSlide + 1) % slides.length;
        slides[currentSlide].classList.add('active');
      }, CONFIG.advisoryIntervalMs);
    }
  }

  function renderFilters() {
    var container = $('#filters');
    if (!container) return;
    container.innerHTML = CATEGORIES
      .map(function (c) {
        return '<button class="filter-btn ' + (filter === c ? 'active' : '') + '" data-filter="' + escapeHtml(c) + '">' + escapeHtml(c.toUpperCase()) + '</button>';
      })
      .join('');

    $$('[data-filter]').forEach(function (b) {
      b.onclick = function () {
        filter = b.getAttribute('data-filter');
        renderFilters();
        renderArt();
      };
    });
  }

  function getTierClass(tier) {
    if (!tier) return '';
    var t = String(tier).toLowerCase();
    if (t.indexOf('diamond') !== -1) return 'diamond';
    if (t.indexOf('gold') !== -1) return 'gold';
    if (t.indexOf('silver') !== -1) return 'silver';
    if (t.indexOf('master') !== -1) return 'masters';
    return '';
  }

  function renderTierDot(tier) {
    if (!tier) return '';
    var cls = getTierClass(tier);
    if (!cls) return '';
    var label = tier + ' Category';
    return '<span class="tier-dot ' + cls + '" data-tooltip="' + escapeHtml(label) + '" aria-label="' + escapeHtml(label) + '" tabindex="0"></span>';
  }

  function renderTierFilters() {
    var container = $('#tierFilters');
    if (!container) return;
    container.innerHTML = COLLECTION_TIERS
      .map(function (t) {
        var label = t === 'All' ? 'All Editions' : t;
        return '<button class="tier-btn ' + (tierFilter === t ? 'active' : '') + '" data-tier-filter="' + escapeHtml(t) + '">' + escapeHtml(label) + '</button>';
      })
      .join('');

    $$('[data-tier-filter]').forEach(function (b) {
      b.onclick = function () {
        tierFilter = b.getAttribute('data-tier-filter');
        renderTierFilters();
        renderArt();
      };
    });
  }

  function formatPrice(val) {
    if (siteSettings.hide_all_prices) return 'Price on Request';
    if (!val || /price on request/i.test(String(val).trim())) return 'Price on Request';
    var s = String(val).trim();
    var digitsOnly = s.replace(/[^\d]/g, '');
    if (digitsOnly) {
      var n = parseInt(digitsOnly, 10);
      if (n > 0) return '₹' + n.toLocaleString('en-IN');
    }
    if (s.charAt(0) !== '₹') return '₹' + s;
    return s;
  }

  function visible() {
    var q = query.toLowerCase().trim();
    return artworks.filter(function (a) {
      if (!matchCategoryFilter(a.category, filter)) return false;
      if (tierFilter !== 'All' && a.collection_tier !== tierFilter) return false;
      if (!q) return true;
      var haystack = [
        a.title,
        a.canonical_title,
        a.source_title,
        a.artist,
        a.category,
        a.collection_tier,
        a.medium,
        a.support,
        a.framed_description,
        a.dimensions,
        a.price,
        a.description,
        a.notes
      ].filter(Boolean).join(' ').toLowerCase();
      return haystack.indexOf(q) !== -1;
    });
  }

  function renderArt() {
    var list = visible();
    var countEl = $('#shownCount');
    if (countEl) countEl.textContent = list.length + ' OF ' + artworks.length + ' WORKS';

    var grid = $('#artGrid');
    if (!grid) return;

    if (!list.length) {
      grid.innerHTML = '<div style="grid-column: 1/-1; padding: 40px 0; text-align: center; color: var(--ink-soft); font-family: \'Playfair Display\', serif; font-size: 20px;">No artworks matched your query.</div>';
      return;
    }

    grid.innerHTML = list
      .map(function (a) {
        var isSaved = shortlist.indexOf(a.id) !== -1;
        var frameSnippet = a.framed_description || a.frame_type || 'Custom Archival Frame';
        var title = escapeHtml(a.title);
        var displayPrice = formatPrice(a.price);
        var tierDotHtml = renderTierDot(a.collection_tier);
        return [
          '<article class="art-card">',
          '  <div class="image-wrap" data-open="' + a.id + '">',
          '    <img loading="lazy" src="' + escapeHtml(a.image) + '" alt="' + title + ' by ' + escapeHtml(a.artist) + '">',
          '    <button class="save-btn ' + (isSaved ? 'saved' : '') + '" data-save="' + a.id + '" aria-label="Shortlist ' + title + '">',
          '      ' + (isSaved ? '♥' : '♡'),
          '    </button>',
          '  </div>',
          '  <div class="card-meta">',
          '    <div class="artist-cat">',
          '      <span>' + escapeHtml(a.category) + '</span>',
          '      <span class="card-size">' + escapeHtml(formatDimensionsDisplay(a.dimensions)) + '</span>',
          '    </div>',
          '    <h3>' + title + '</h3>',
          '    <div class="specs">' + escapeHtml(a.medium) + ' · ' + escapeHtml(frameSnippet) + '</div>',
          '    <div class="price-row">',
          '      <div class="price"><span>' + escapeHtml(displayPrice) + '</span>' + tierDotHtml + '</div>',
          '      <button class="view-link" data-open="' + a.id + '">VIEW DETAILS →</button>',
          '    </div>',
          '  </div>',
          '</article>'
        ].join('\n');
      })
      .join('');

    $$('[data-save]').forEach(function (b) {
      b.onclick = function (e) {
        e.stopPropagation();
        toggleShortlist(+b.getAttribute('data-save'));
      };
    });

    $$('#artGrid [data-open]').forEach(function (el) {
      el.onclick = function (e) {
        if (e.target.closest('[data-save]')) return;
        openProduct(+el.getAttribute('data-open'));
      };
    });

    if (window.RivaniAnalytics) {
      window.RivaniAnalytics.observeCards('#artGrid .art-card', function (cardEl) {
        var openEl = cardEl.querySelector('[data-open]');
        if (!openEl) return null;
        var aid = +openEl.getAttribute('data-open');
        return artworks.find(function (x) { return x.id === aid; }) || null;
      });
    }
  }

  function openProduct(id) {
    var a = artworks.find(function (x) { return x.id === id; });
    if (!a) return;
    if (window.RivaniAnalytics) window.RivaniAnalytics.trackArtworkView(a);

    var whatsappMsg = encodeURIComponent(
      "Hello Rivani Fine Art, I would like to inquire about acquiring '" + a.title + "' (" + formatPrice(a.price) + ", Dimensions: " + a.dimensions + ", Frame: " + (a.framed_description || 'Archival Frame') + "). Is this piece available for private viewing or pan-India delivery?"
    );

    var views = (a.views && a.views.length) ? a.views : [a.image];
    var title = escapeHtml(a.title);
    var galleryControlsHtml = (views.length > 1)
      ? '<button type="button" class="gallery-nav-btn gallery-nav-prev" id="galleryPrevBtn" aria-label="Previous image">‹</button>' +
        '<button type="button" class="gallery-nav-btn gallery-nav-next" id="galleryNextBtn" aria-label="Next image">›</button>' +
        '<div class="gallery-counter" id="galleryCounter">1 / ' + views.length + '</div>'
      : '';
    var mainImageHtml = '<div class="gallery-main-wrap" id="galleryMainWrap"><img id="modalMainImg" src="' + escapeHtml(views[0]) + '" alt="' + title + '" loading="eager" />' + galleryControlsHtml + '</div>';

    var thumbnailsHtml = '';
    if (views.length > 1) {
      var thumbs = views.map(function (src, idx) {
        return '<div class="gallery-thumb ' + (idx === 0 ? 'active' : '') + '" data-thumb-src="' + escapeHtml(src) + '" role="button" aria-label="Perspective ' + (idx + 1) + '"><img src="' + escapeHtml(src) + '" alt="' + title + ' view ' + (idx + 1) + '"></div>';
      }).join('');
      thumbnailsHtml = '<p class="gallery-views-label">ARCHITECTURAL PERSPECTIVES & VIEWS (' + views.length + ')</p><div class="gallery-thumbnails">' + thumbs + '</div>';
    }

    var isSaved = shortlist.indexOf(a.id) !== -1;
    var formatted = formatPrice(a.price);
    var priceDisplay = formatted === 'Price on Request' ? 'Price on Request' : formatted + ' (Bespoke Frame Included)';
    var panelRow = (a.panel_count && a.panel_count > 1) ? '<div><span>PANEL COUNT</span><b>' + a.panel_count + ' Panels</b></div>' : '';
    var tierRow = a.collection_tier ? '<div><span>COLLECTION</span><b>' + escapeHtml(a.collection_tier) + '</b></div>' : '';
    var framedDimRow = a.framed_dimensions ? '<div><span>FRAMED DIMENSIONS</span><b>' + escapeHtml(formatDimensionsDisplay(a.framed_dimensions)) + '</b></div>' : '';

    $('#modalContent').innerHTML = [
      '<div class="product-modal">',
      '  <div class="product-gallery">',
      mainImageHtml,
      thumbnailsHtml,
      '  </div>',
      '  <div class="product-info">',
      '    <p class="eyebrow">' + escapeHtml(a.category) + ' · ' + escapeHtml(a.artist) + '</p>',
      '    <h2>' + title + '</h2>',
      '    <p class="lead">' + escapeHtml(a.description) + '</p>',
      '    <div class="details">',
      tierRow,
      '      <div><span>MEDIUM & SUPPORT</span><b>' + escapeHtml(a.medium) + '</b></div>',
      (a.dimensions ? '<div><span>ARTWORK DIMENSIONS</span><b>' + escapeHtml(formatDimensionsDisplay(a.dimensions)) + '</b></div>' : ''),
      '      <div><span>ORIENTATION</span><b>' + escapeHtml(a.orientation || 'Standard') + '</b></div>',
      panelRow,
      '      <div><span>FRAMING</span><b>' + escapeHtml(a.framed_description || a.frame_type || 'Custom Museum Frame') + '</b></div>',
      framedDimRow,
      '      <div><span>PRICE</span><b style="display:inline-flex;align-items:center;gap:8px;"><span>' + escapeHtml(priceDisplay) + '</span>' + renderTierDot(a.collection_tier) + '</b></div>',
      '      <div><span>AVAILABILITY</span><b>' + (a.status === 'sold' ? 'Acquired / Private Collection' : 'Available for Immediate Acquisition') + '</b></div>',
      '      <div><span>AUTHENTICITY</span><b>Registered Provenance & Certificate</b></div>',
      '    </div>',
      '    <div class="modal-actions">',
      '      <a href="https://wa.me/' + CONFIG.whatsappNumber + '?text=' + whatsappMsg + '" target="_blank" rel="noopener" class="button whatsapp-btn full">💬 INQUIRE ON WHATSAPP (+91 9820009498)</a>',
      '      <button class="button dark full" id="modalInquireEmail">✉️ INQUIRE VIA EMAIL</button>',
      '      <button class="button light-outline full" id="modalSave">' + (isSaved ? '♥ REMOVE FROM SHORTLIST' : '♡ ADD TO SHORTLIST') + '</button>',
      '      <button class="text-btn" id="modalInquireForm" style="margin-top: 10px; text-align: center; width: 100%;">Or Fill Direct Inquiry Form ↓</button>',
      '      <button type="button" class="button light-outline full" id="modalBackBottomBtn" style="margin-top: 8px;">← BACK TO GALLERY</button>',
      '    </div>',
      '  </div>',
      '</div>'
    ].join('\n');

    var mainImg = $('#modalMainImg');
    var currentViewIdx = 0;
    var isZoomed = false;

    function resetImageZoom() {
      if (!mainImg) return;
      isZoomed = false;
      mainImg.style.transform = 'scale(1)';
      mainImg.style.cursor = 'zoom-in';
    }

    function showViewAt(idx) {
      if (!views.length || !mainImg) return;
      currentViewIdx = (idx + views.length) % views.length;
      mainImg.src = views[currentViewIdx];
      resetImageZoom();
      var thumbs = $$('.gallery-thumb');
      thumbs.forEach(function (t, i) { t.classList.toggle('active', i === currentViewIdx); });
      var counter = $('#galleryCounter');
      if (counter) counter.textContent = (currentViewIdx + 1) + ' / ' + views.length;
    }

    if (mainImg) {
      mainImg.style.cursor = 'zoom-in';
      mainImg.style.transition = 'transform 0.25s ease';
      mainImg.onclick = function () {
        isZoomed = !isZoomed;
        mainImg.style.transform = isZoomed ? 'scale(1.7)' : 'scale(1)';
        mainImg.style.cursor = isZoomed ? 'zoom-out' : 'zoom-in';
        if (isZoomed && window.RivaniAnalytics && window.RivaniAnalytics.trackArtworkZoom) {
          window.RivaniAnalytics.trackArtworkZoom(a, { action: 'zoom_in', source: 'product_modal' });
        }
      };
    }

    if (views.length > 1) {
      var prevBtn = $('#galleryPrevBtn');
      var nextBtn = $('#galleryNextBtn');
      if (prevBtn) prevBtn.onclick = function (e) { e.stopPropagation(); showViewAt(currentViewIdx - 1); };
      if (nextBtn) nextBtn.onclick = function (e) { e.stopPropagation(); showViewAt(currentViewIdx + 1); };

      var wrap = $('#galleryMainWrap');
      if (wrap) {
        var touchStartX = 0;
        var touchStartY = 0;
        wrap.addEventListener('touchstart', function (e) {
          if (!e.touches || e.touches.length !== 1) return;
          touchStartX = e.touches[0].clientX;
          touchStartY = e.touches[0].clientY;
        }, { passive: true });
        wrap.addEventListener('touchend', function (e) {
          if (isZoomed || !e.changedTouches || !e.changedTouches.length) return;
          var dx = e.changedTouches[0].clientX - touchStartX;
          var dy = e.changedTouches[0].clientY - touchStartY;
          if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
            if (dx < 0) showViewAt(currentViewIdx + 1);
            else showViewAt(currentViewIdx - 1);
          }
        }, { passive: true });
      }
    }

    $$('.gallery-thumb').forEach(function (thumb, idx) {
      thumb.onclick = function () {
        showViewAt(idx);
      };
    });

    $('#modal').classList.add('open');
    $('#modal').setAttribute('aria-hidden', 'false');
    document.body.classList.add('lock');

    var openInquiryFromProduct = function () {
      closeModal();
      openInquiryModal([a]);
    };

    var emailInquireBtn = $('#modalInquireEmail');
    if (emailInquireBtn) emailInquireBtn.onclick = openInquiryFromProduct;

    var formBtn = $('#modalInquireForm');
    if (formBtn) formBtn.onclick = openInquiryFromProduct;

    var saveBtn = $('#modalSave');
    if (saveBtn) {
      saveBtn.onclick = function () {
        toggleShortlist(a.id);
        var nowSaved = shortlist.indexOf(a.id) !== -1;
        saveBtn.textContent = nowSaved ? '♥ REMOVE FROM SHORTLIST' : '♡ ADD TO SHORTLIST';
      };
    }

    var backBottomBtn = $('#modalBackBottomBtn');
    if (backBottomBtn) backBottomBtn.onclick = closeModal;
  }

  function closeModal() {
    if (window.RivaniAnalytics) window.RivaniAnalytics.stopArtworkView();
    var modal = $('#modal');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
    syncBodyLock();
  }

  function renderMuse() {
    var museGrid = $('#museGrid');
    if (!museGrid) return;

    var items = muse.length ? muse : artworks.map(function (a) {
      return { artworkId: a.id, image: a.image, title: a.title };
    });

    museGrid.innerHTML = items
      .map(function (item) {
        var art = artworks.find(function (a) { return a.id === item.artworkId; });
        if (!art) return '';
        var title = escapeHtml(art.title);
        var dims = art.dimensions ? escapeHtml(art.dimensions) : '';
        return [
          '<div class="muse-item" data-open="' + art.id + '">',
          '  <img loading="lazy" src="' + escapeHtml(item.image) + '" alt="' + title + ' installed in interior">',
          '  <div class="muse-label">',
          '    ' + title,
          '    <span>' + dims + ' · ' + escapeHtml(formatPrice(art.price)) + ' · VIEW ARTWORK →</span>',
          '  </div>',
          '</div>'
        ].join('\n');
      })
      .join('');

    $$('#museGrid [data-open]').forEach(function (el) {
      el.onclick = function () {
        openProduct(+el.getAttribute('data-open'));
      };
    });
  }

  function openDrawer() {
    renderShortlist();
    var drawer = $('#shortlistDrawer');
    if (drawer) {
      drawer.classList.add('open');
      drawer.setAttribute('aria-hidden', 'false');
    }
    document.body.classList.add('lock');
  }

  function closeDrawer() {
    var drawer = $('#shortlistDrawer');
    if (drawer) {
      drawer.classList.remove('open');
      drawer.setAttribute('aria-hidden', 'true');
    }
    syncBodyLock();
  }

  function renderShortlist() {
    var chosen = getShortlistWorks();
    var container = $('#shortlistItems');
    var drawerActions = $('#drawerActions') || $('.drawer-actions');
    var copyStatus = $('#copyStatus');
    if (!container) return;

    if (!chosen.length) {
      container.innerHTML = '<p class="empty">Your shortlist is currently empty.<br><span style="font-size: 13px; font-family: sans-serif; color: var(--ink-soft); display: block; margin-top: 8px;">Browse available works and tap the heart icon to curate your collection.</span></p>';
      if (copyStatus) copyStatus.textContent = '';
      if (drawerActions) {
        drawerActions.innerHTML = [
          '<a href="#available" id="drawerExploreBtn" class="button dark full">VIEW THE COLLECTION</a>',
          '<a href="#contact" id="drawerContactBtn" class="button light-outline full">CONTACT US</a>',
          '<a href="https://wa.me/' + CONFIG.whatsappNumber + '?text=Hello%20Rivani%20Fine%20Art%2C%20I%20would%20like%20to%20inquire%20about%20your%20art%20collection." target="_blank" rel="noopener" class="button whatsapp-btn full">💬 INQUIRE ON WHATSAPP</a>'
        ].join('\n');

        var deb = $('#drawerExploreBtn');
        if (deb) deb.onclick = closeDrawer;
        var dcb = $('#drawerContactBtn');
        if (dcb) dcb.onclick = closeDrawer;
      }
      return;
    }

    container.innerHTML = chosen
      .map(function (a) {
        var title = escapeHtml(a.title);
        return [
          '<div class="short-item">',
          '  <img src="' + escapeHtml(a.image) + '" alt="' + title + '">',
          '  <div>',
          '    <h4>' + title + '</h4>',
          '    <p>' + escapeHtml(a.category) + ' · ' + escapeHtml(a.dimensions) + '</p>',
          '    <p><strong>' + escapeHtml(formatPrice(a.price)) + '</strong></p>',
          '  </div>',
          '  <button class="remove" data-remove="' + a.id + '" aria-label="Remove ' + title + '">×</button>',
          '</div>'
        ].join('\n');
      })
      .join('');

    if (drawerActions) {
      drawerActions.innerHTML = [
        '<button id="sendShortlistWhatsApp" class="button whatsapp-btn full">💬 INQUIRE ON WHATSAPP</button>',
        '<button id="sendShortlistEmail" class="button dark full">✉️ EMAIL SHORTLIST TO RIVANI</button>',
        '<button id="copyEnquiry" class="button light-outline full">COPY ENQUIRY LIST</button>'
      ].join('\n');

      var ssw = $('#sendShortlistWhatsApp');
      if (ssw) ssw.onclick = sendShortlistWhatsApp;
      var sse = $('#sendShortlistEmail');
      if (sse) sse.onclick = sendShortlistEmail;
      var ce = $('#copyEnquiry');
      if (ce) ce.onclick = copyEnquiry;
    }

    $$('[data-remove]').forEach(function (b) {
      b.onclick = function () {
        toggleShortlist(+b.getAttribute('data-remove'));
      };
    });
  }

  function getShortlistText() {
    var chosen = getShortlistWorks();
    if (!chosen.length) return '';
    var lines = [
      'RIVANI FINE ART — COLLECTOR SHORTLIST',
      '===================================='
    ];
    chosen.forEach(function (a, i) {
      lines.push((i + 1) + '. ' + a.title);
      lines.push('   Category: ' + a.category);
      lines.push('   Dimensions: ' + a.dimensions);
      lines.push('   Frame: ' + (a.framed_description || 'Archival Frame'));
      lines.push('   Price: ' + formatPrice(a.price));
    });
    lines.push('====================================');
    lines.push('Contact: inquiry@rivaniart.com | WhatsApp: +91 9820009498');
    lines.push('Please confirm availability, custom framing options, and private viewing schedules.');
    return lines.join('\n');
  }

  function sendShortlistWhatsApp() {
    var chosen = getShortlistWorks();
    if (!chosen.length) {
      alert('Please add at least one artwork to your shortlist first.');
      return;
    }
    openWhatsAppInquiry(getShortlistText());
  }

  function sendShortlistEmail() {
    var chosen = getShortlistWorks();
    closeDrawer();
    openInquiryModal(chosen);
  }

  function showCopyConfirmation() {
    var st = $('#copyStatus');
    if (st) {
      st.textContent = '✓ Shortlist copied to clipboard.';
      setTimeout(function () { st.textContent = ''; }, 4000);
    }
  }

  function fallbackCopy(text) {
    var ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showCopyConfirmation();
    } catch (err) {
      var st = $('#copyStatus');
      if (st) st.textContent = 'Select and copy your shortlist items manually.';
    }
    document.body.removeChild(ta);
  }

  function copyEnquiry() {
    if (!shortlist.length) {
      var st = $('#copyStatus');
      if (st) st.textContent = 'Add at least one work to your shortlist first.';
      return;
    }
    var text = getShortlistText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(showCopyConfirmation).catch(function () {
        fallbackCopy(text);
      });
    } else {
      fallbackCopy(text);
    }
  }

  function openInquiryModal(targetWorks) {
    playChime();
    currentInquiryWorks = (targetWorks && targetWorks.length) ? targetWorks : [];
    if (!currentInquiryWorks.length && shortlist.length) {
      currentInquiryWorks = getShortlistWorks();
    }

    var formView = $('#inquiryFormView');
    var successView = $('#inquirySuccessView');
    var worksWrap = $('#popSelectedWorksWrap');
    var worksList = $('#popSelectedList');
    var worksTitle = $('#popSelectedTitle');

    if (formView) formView.style.display = 'block';
    if (successView) successView.style.display = 'none';

    if (worksWrap && worksList) {
      if (currentInquiryWorks.length) {
        worksWrap.style.display = 'block';
        if (worksTitle) {
          worksTitle.textContent = 'Acquisition Artwork' + (currentInquiryWorks.length > 1 ? 's (' + currentInquiryWorks.length + ')' : '');
        }
        worksList.innerHTML = currentInquiryWorks.map(function (w) {
          var title = escapeHtml(w.title);
          return [
            '<div class="inquiry-work-card">',
            '  <img src="' + escapeHtml(w.image) + '" alt="' + title + '" />',
            '  <div class="inquiry-work-card-info">',
            '    <h4>' + title + '</h4>',
            '    <p>' + escapeHtml(w.category || '') + (w.dimensions ? ' · ' + escapeHtml(w.dimensions) : '') + '</p>',
            '  </div>',
            '  <div class="inquiry-work-price">' + escapeHtml(formatPrice(w.price)) + '</div>',
            '</div>'
          ].join('');
        }).join('');
      } else {
        worksWrap.style.display = 'none';
        worksList.innerHTML = '';
      }
    }

    var modal = $('#inquiryModal');
    if (modal) {
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    }
    document.body.classList.add('lock');
  }

  function showInquirySuccess(works, name, phone) {
    var formView = $('#inquiryFormView');
    var successView = $('#inquirySuccessView');
    var successWorksText = $('#successWorksText');
    var successCollectorText = $('#successCollectorText');

    if (formView) formView.style.display = 'none';
    if (successView) successView.style.display = 'block';

    var wList = (works && works.length) ? works : currentInquiryWorks;
    var countText = (wList && wList.length)
      ? (wList.length === 1 ? wList[0].title : wList.length + ' Artworks')
      : 'Acquisition Request';

    if (successWorksText) successWorksText.textContent = countText;
    if (successCollectorText) successCollectorText.textContent = (name || 'Collector') + (phone ? ' (' + phone + ')' : '');

    var modal = $('#inquiryModal');
    if (modal) {
      modal.classList.add('open');
      modal.setAttribute('aria-hidden', 'false');
    }
    document.body.classList.add('lock');
  }

  function closeInquiryModal() {
    var modal = $('#inquiryModal');
    if (modal) {
      modal.classList.remove('open');
      modal.setAttribute('aria-hidden', 'true');
    }
    syncBodyLock();
  }

  function submitAcquisitionRequest(opts) {
    var name = opts.name;
    var phone = opts.phone;
    var email = opts.email;
    var message = opts.message;
    var works = opts.works || [];
    var buttonEl = opts.buttonEl;
    var statusEl = opts.statusEl;
    var formEl = opts.formEl;

    if (buttonEl) {
      buttonEl.disabled = true;
      buttonEl.textContent = '⏳ SUBMITTING REQUEST...';
    }
    if (statusEl) {
      statusEl.style.color = 'var(--ink-soft)';
      statusEl.textContent = 'Submitting your request to Rivani Fine Art desk...';
    }

    var jsonPayload = {
      name: name,
      phone: phone,
      email: email || '',
      city: opts.city || '',
      message: message,
      works: works.map(function (w) {
        return { id: w.id, title: w.title, price: formatPrice(w.price) };
      })
    };

    var finishSuccess = function (confirmedByBackend) {
      if (confirmedByBackend && window.RivaniAnalytics) {
        window.RivaniAnalytics.identifyVisitor({ name: name, email: email || phone, city: opts.city });
        window.RivaniAnalytics.trackEvent('inquiry_submit', works[0] || null, { count: works.length, confirmed: true });
      }
      if (statusEl) {
        statusEl.style.color = '#195237';
        statusEl.innerHTML = '✓ <strong>Thank you!</strong> Your acquisition request has been submitted. Our curatorial team will review your inquiry and connect with you shortly.';
      }
      showInquirySuccess(works, name, phone);
      if (formEl) formEl.reset();
    };

    var fallbackGoogleScript = function () {
      var payload = new URLSearchParams();
      payload.append('name', name);
      payload.append('phone', phone);
      payload.append('email', email || 'N/A');
      payload.append('message', message);

      return fetch(CONFIG.acquisitionEndpoint, {
        method: 'POST',
        mode: 'no-cors',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: payload.toString()
      });
    };

    var submitPromise = (window.location.protocol === 'http:' || window.location.protocol === 'https:')
      ? fetch('/api/inquiries', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(jsonPayload)
        }).then(function (res) {
          if (!res.ok) throw new Error('Local API unavailable');
          return res.json();
        }).catch(fallbackGoogleScript)
      : fallbackGoogleScript();

    submitPromise
      .then(function () { finishSuccess(true); })
      .catch(function (err) {
        console.error('Submission error:', err);
        finishSuccess(false);
      })
      .finally(function () {
        if (buttonEl) {
          buttonEl.disabled = false;
          buttonEl.textContent = '✉️ SUBMIT ACQUISITION REQUEST';
        }
      });
  }

  function readInputVal(selector) {
    var el = $(selector);
    return el ? el.value.trim() : '';
  }

  function initGridColsSwitcher() {
    var switcher = $('#gridColsSwitcher');
    var grid = $('#artGrid');
    if (!switcher || !grid) return;

    function isMobileView() {
      return window.innerWidth <= 768;
    }

    function applyGridCols(cols) {
      var mode = isMobileView() ? 'mobile' : 'desktop';
      var n = parseInt(cols, 10) || (mode === 'mobile' ? 2 : 4);
      grid.setAttribute('data-cols', String(n));
      grid.style.setProperty('--art-cols', String(n));
      grid.classList.toggle('dense', !isMobileView() && n >= 5);

      $$('#gridColsSwitcher .grid-col-btn').forEach(function (btn) {
        if (btn.getAttribute('data-mode') === mode) {
          btn.classList.toggle('active', parseInt(btn.getAttribute('data-cols'), 10) === n);
        }
      });
    }

    function syncFromStorage() {
      var mode = isMobileView() ? 'mobile' : 'desktop';
      var saved = storage.get(mode === 'mobile' ? 'rivaniGridColsMobile' : 'rivaniGridColsV2', mode === 'mobile' ? 2 : 4);
      applyGridCols(saved);
    }

    $$('#gridColsSwitcher .grid-col-btn').forEach(function (btn) {
      btn.onclick = function () {
        var mode = btn.getAttribute('data-mode') || 'desktop';
        var cols = parseInt(btn.getAttribute('data-cols'), 10) || 4;
        storage.set(mode === 'mobile' ? 'rivaniGridColsMobile' : 'rivaniGridColsV2', cols);
        applyGridCols(cols);
      };
    });

    syncFromStorage();
    window.addEventListener('resize', syncFromStorage);
  }

  function initMobileScrollFeed() {
    var btn = $('#mobileScrollModeBtn');
    var overlay = $('#igScrollOverlay');
    var track = $('#igFeedTrack');
    var closeBtn = $('#igCloseBtn');
    if (!btn || !overlay || !track) return;

    var slideObserver = null;
    var pushedHistory = false;

    function closeIgScrollFeed(fromPopstate) {
      if (!overlay.classList.contains('open')) return;
      overlay.classList.remove('open');
      overlay.setAttribute('aria-hidden', 'true');
      if (slideObserver) {
        slideObserver.disconnect();
        slideObserver = null;
      }
      if (window.RivaniAnalytics) window.RivaniAnalytics.stopArtworkView();
      syncBodyLock();
      if (!fromPopstate && pushedHistory && window.history && window.history.state && window.history.state.rivaniIgScroll) {
        pushedHistory = false;
        window.history.back();
      } else {
        pushedHistory = false;
      }
    }

    function openIgScrollFeed() {
      var list = visible();
      if (!list.length) return;

      track.innerHTML = list.map(function (a) {
        var views = (a.views && a.views.length) ? a.views : [a.image];
        var isSaved = shortlist.indexOf(a.id) !== -1;
        var frameSnippet = a.framed_description || a.frame_type || 'Bespoke Frame';
        var dims = formatDimensionsDisplay(a.dimensions);
        var specs = [a.medium, frameSnippet].filter(Boolean).join(' · ');

        var dotsHtml = (views.length > 1)
          ? '<div class="ig-dots">' + views.map(function (_, dIdx) { return '<span class="ig-dot ' + (dIdx === 0 ? 'active' : '') + '"></span>'; }).join('') + '</div>'
          : '';

        var slidesHtml = views.map(function (src, i) {
          return '<div class="ig-h-item"><div class="ig-img-wrap"><img loading="lazy" src="' + escapeHtml(src) + '" alt="' + escapeHtml(a.title) + ' view ' + (i + 1) + '" />' + dotsHtml + '</div></div>';
        }).join('');

        return [
          '<article class="ig-slide" data-ig-id="' + a.id + '">',
          '  <img class="ig-slide-bg" src="' + escapeHtml(views[0]) + '" alt="" aria-hidden="true" />',
          '  <button type="button" class="ig-heart-btn ' + (isSaved ? 'saved' : '') + '" data-ig-save="' + a.id + '" aria-label="Save to shortlist">' + (isSaved ? '♥' : '♡') + '</button>',
          '  <div class="ig-h-track">' + slidesHtml + '</div>',
          '  <div class="ig-glass-caption" data-ig-open="' + a.id + '">',
          (dims ? '    <p class="ig-cap-dims">' + escapeHtml(dims) + '</p>' : ''),
          '    <h3 class="ig-cap-title">' + escapeHtml(a.title) + '</h3>',
          (specs ? '    <p class="ig-cap-specs">' + escapeHtml(specs) + '</p>' : ''),
          '  </div>',
          '</article>'
        ].join('\n');
      }).join('');

      overlay.classList.add('open');
      overlay.setAttribute('aria-hidden', 'false');
      document.body.classList.add('lock');
      track.scrollTop = 0;

      if (window.history && window.history.pushState) {
        window.history.pushState({ rivaniIgScroll: true }, '', '#scroll');
        pushedHistory = true;
      }

      $$('[data-ig-open]').forEach(function (el) {
        el.onclick = function () {
          var aid = +el.getAttribute('data-ig-open');
          closeIgScrollFeed(false);
          openProduct(aid);
        };
      });

      $$('[data-ig-save]').forEach(function (hb) {
        hb.onclick = function (e) {
          e.stopPropagation();
          var aid = +hb.getAttribute('data-ig-save');
          toggleShortlist(aid);
          var nowSaved = shortlist.indexOf(aid) !== -1;
          hb.classList.toggle('saved', nowSaved);
          hb.textContent = nowSaved ? '♥' : '♡';
        };
      });

      $$('#igFeedTrack .ig-h-track').forEach(function (ht) {
        var dotGroups = ht.querySelectorAll('.ig-dots');
        if (!dotGroups.length) return;
        ht.addEventListener('scroll', function () {
          var w = Math.max(ht.clientWidth, 1);
          var activeIdx = Math.round(ht.scrollLeft / w);
          for (var g = 0; g < dotGroups.length; g++) {
            var dots = dotGroups[g].querySelectorAll('.ig-dot');
            for (var i = 0; i < dots.length; i++) {
              dots[i].classList.toggle('active', i === activeIdx);
            }
          }
        }, { passive: true });
      });

      if (typeof IntersectionObserver !== 'undefined') {
        slideObserver = new IntersectionObserver(function (entries) {
          entries.forEach(function (entry) {
            if (!entry.isIntersecting) return;
            var aid = +entry.target.getAttribute('data-ig-id');
            var art = list.find(function (x) { return x.id === aid; });
            if (art && window.RivaniAnalytics) {
              window.RivaniAnalytics.trackArtworkView(art);
            }
          });
        }, { root: track, threshold: 0.65 });
        $$('#igFeedTrack .ig-slide').forEach(function (slide) {
          slideObserver.observe(slide);
        });
      }
    }

    btn.onclick = openIgScrollFeed;
    if (closeBtn) closeBtn.onclick = function () { closeIgScrollFeed(false); };
    window.addEventListener('popstate', function () {
      if (overlay.classList.contains('open')) {
        closeIgScrollFeed(true);
      }
    });

    var heroBtn = $('#heroViewGalleryBtn');
    var modeModal = $('#galleryModeModal');
    var modeCloseBtn = $('#galleryModeCloseBtn');
    var chooseScrollBtn = $('#chooseScrollModeBtn');
    var chooseGridBtn = $('#chooseGridModeBtn');

    function closeModeModal() {
      if (!modeModal) return;
      modeModal.classList.remove('open');
      modeModal.setAttribute('aria-hidden', 'true');
      syncBodyLock();
    }

    if (heroBtn && modeModal) {
      heroBtn.onclick = function (e) {
        if (window.innerWidth > 768) return; // Desktop scrolls directly to #available
        e.preventDefault();
        modeModal.classList.add('open');
        modeModal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('lock');
      };
      if (modeCloseBtn) modeCloseBtn.onclick = closeModeModal;
      modeModal.onclick = function (e) {
        if (e.target === modeModal) closeModeModal();
      };
      if (chooseScrollBtn) {
        chooseScrollBtn.onclick = function () {
          closeModeModal();
          openIgScrollFeed();
        };
      }
      if (chooseGridBtn) {
        chooseGridBtn.onclick = function () {
          closeModeModal();
          var avail = $('#available');
          if (avail) avail.scrollIntoView({ behavior: 'smooth' });
        };
      }
    }
  }

  function initApp() {
    initHeroSlideshow();
    initAdvisorySlideshow();
    initGridColsSwitcher();
    initMobileScrollFeed();
    renderFilters();
    renderTierFilters();
    if (supabaseSynced) {
      renderArt();
      renderMuse();
      renderCount();
      renderShortlist();
    } else {
      var grid = $('#artGrid');
      if (grid) {
        grid.innerHTML = '<div style="grid-column: 1/-1; padding: 60px 0; text-align: center; color: var(--ink-soft); font-family: \'Playfair Display\', serif; font-size: 18px;">Loading curated collection…</div>';
      }
    }

    var searchInput = $('#searchInput');
    if (searchInput) {
      searchInput.addEventListener('input', function (e) {
        query = e.target.value;
        renderArt();
      });
    }

    var mobileSearchToggle = $('#mobileSearchToggle');
    var searchInlineWrap = $('#searchInlineWrap');
    if (mobileSearchToggle && searchInlineWrap) {
      mobileSearchToggle.onclick = function () {
        var open = !searchInlineWrap.classList.contains('mobile-open');
        searchInlineWrap.classList.toggle('mobile-open', open);
        mobileSearchToggle.classList.toggle('active', open);
        mobileSearchToggle.setAttribute('aria-expanded', open ? 'true' : 'false');
        if (open && searchInput) {
          setTimeout(function () { searchInput.focus(); }, 60);
        }
      };
    }

    var searchBtn = $('#searchBtn');
    if (searchBtn) {
      searchBtn.onclick = function () {
        var avail = $('#available');
        if (avail) {
          avail.scrollIntoView({ behavior: 'smooth' });
          if (searchInlineWrap && mobileSearchToggle) {
            searchInlineWrap.classList.add('mobile-open');
            mobileSearchToggle.classList.add('active');
            mobileSearchToggle.setAttribute('aria-expanded', 'true');
          }
          var input = $('#searchInput');
          if (input) setTimeout(function () { input.focus(); }, 350);
        }
      };
    }

    var sb = $('#shortlistBtn');
    if (sb) sb.onclick = openDrawer;

    var os = $('#openShortlist');
    if (os) os.onclick = openDrawer;

    var directEmailBtn = $('#directEmailBtn');
    if (directEmailBtn) {
      directEmailBtn.onclick = function (e) {
        e.preventDefault();
        openInquiryModal();
      };
    }

    var popWaBtn = $('#popWhatsAppBtn');
    if (popWaBtn) {
      popWaBtn.onclick = function () {
        var name = readInputVal('#popName') || 'Collector';
        var phone = readInputVal('#popPhone');
        var city = readInputVal('#popCity');
        var msg = readInputVal('#popMessage');
        var worksSummary = currentInquiryWorks
          .map(function (w, i) { return (i + 1) + '. ' + w.title + ' (' + formatPrice(w.price) + ')'; })
          .join('\n');

        var text = [
          'RIVANI FINE ART — ACQUISITION INQUIRY',
          'Name: ' + name,
          (phone ? 'Phone: ' + phone : ''),
          (city ? 'City / Location: ' + city : ''),
          (worksSummary ? 'Artworks:\n' + worksSummary : ''),
          (msg ? 'Notes: ' + msg : ''),
          '-----------------------------------',
          'Sent to Rivani Fine Art desk.'
        ].filter(Boolean).join('\n');

        openWhatsAppInquiry(text);
      };
    }

    var popForm = $('#popInquiryForm');
    if (popForm) {
      popForm.onsubmit = function (e) {
        e.preventDefault();
        playChime();
        var name = readInputVal('#popName');
        var phone = readInputVal('#popPhone');
        var email = readInputVal('#popEmail');
        var city = readInputVal('#popCity');
        var message = readInputVal('#popMessage');

        if (!name || !phone) {
          alert('Please enter your Name and Phone / WhatsApp number.');
          return;
        }

        var worksSummary = currentInquiryWorks.map(function (w, i) {
          return (i + 1) + '. ' + w.title + ' (' + formatPrice(w.price) + (w.dimensions ? ', ' + w.dimensions : '') + ')';
        }).join('\n');

        var fullMsg = [
          (worksSummary ? 'Works of Interest:\n' + worksSummary : 'General acquisition inquiry from website.'),
          (city ? 'Location: ' + city : ''),
          (message ? 'Collector Notes: ' + message : '')
        ].filter(Boolean).join('\n\n');

        submitAcquisitionRequest({
          name: name,
          phone: phone,
          email: email,
          city: city,
          message: fullMsg,
          works: currentInquiryWorks,
          buttonEl: $('#popSubmitBtn'),
          formEl: popForm
        });
      };
    }

    $$('[data-close]').forEach(function (x) { x.onclick = closeModal; });
    $$('[data-drawer-close]').forEach(function (x) { x.onclick = closeDrawer; });
    $$('[data-inquiry-close]').forEach(function (x) { x.onclick = closeInquiryModal; });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') {
        closeModal();
        closeDrawer();
        closeInquiryModal();
      }
    });

    var contactForm = $('#contactForm');
    if (contactForm) {
      var getFormData = function () {
        return {
          name: readInputVal('#formName'),
          phone: readInputVal('#formPhone'),
          email: readInputVal('#formEmail'),
          city: readInputVal('#formCity'),
          message: readInputVal('#formMessage')
        };
      };

      var submitWa = $('#submitWhatsApp');
      if (submitWa) {
        submitWa.onclick = function () {
          var data = getFormData();
          if (!data.name || !data.phone) {
            alert('Please provide your Name and Phone / WhatsApp number.');
            return;
          }
          var text = [
            'RIVANI FINE ART — ACQUISITION INQUIRY',
            'Name: ' + data.name,
            'Phone / WhatsApp: ' + data.phone,
            (data.email ? 'Email: ' + data.email : ''),
            (data.city ? 'City / Location: ' + data.city : ''),
            (data.message ? 'Notes / Request: ' + data.message : ''),
            '-----------------------------------',
            'Inquiry sent to Rivani Fine Art desk.'
          ].filter(Boolean).join('\n');

          openWhatsAppInquiry(text);
          var fs = $('#formStatus');
          if (fs) {
            fs.style.color = '#195237';
            fs.textContent = '✓ Opening WhatsApp with your inquiry details...';
          }
        };
      }

      contactForm.onsubmit = function (e) {
        e.preventDefault();
        playChime();
        var data = getFormData();
        if (!data.name || !data.phone) {
          alert('Please provide your Name and Phone / WhatsApp number.');
          return;
        }

        var fullMessage = data.message;
        if (data.city) {
          fullMessage = 'City / Location: ' + data.city + (fullMessage ? '\n\n' + fullMessage : '');
        }

        submitAcquisitionRequest({
          name: data.name,
          phone: data.phone,
          email: data.email,
          city: data.city,
          message: fullMessage || 'Acquisition inquiry from website.',
          works: [],
          buttonEl: $('#submitFormBtn'),
          statusEl: $('#formStatus'),
          formEl: contactForm
        });
      };
    }

    window.openInquiryModal = openInquiryModal;
    window.closeInquiryModal = closeInquiryModal;
    window.openDrawer = openDrawer;
    window.closeDrawer = closeDrawer;
    window.sendShortlistEmail = sendShortlistEmail;
    window.playChime = playChime;

    initComplianceAndWelcome();
  }

  // Global DPDPA Analytics Consent Check
  window._hasAnalyticsConsent = function () {
    try {
      var raw = localStorage.getItem('rivani_dpdpa_consent') || localStorage.getItem('rivaniCookieConsent');
      if (!raw) return false;
      var parsed = JSON.parse(raw);
      return !!(parsed && (parsed.analytics === true || parsed.accepted === 'all' || parsed.level === 'all'));
    } catch (e) {
      return false;
    }
  };

  function initComplianceAndWelcome() {
    // 1. Cookie Consent Banner (DPDPA 2023)
    var cookieBanner = $('#dpdpaConsentBanner') || $('#cookieBanner');
    var consent = storage.get('rivani_dpdpa_consent', null) || storage.get('rivaniCookieConsent', null);
    if (cookieBanner && !consent) {
      cookieBanner.style.display = 'flex';
    }
    var acceptBtn = $('#cookieAcceptBtn');
    var essentialBtn = $('#cookieEssentialBtn');
    if (acceptBtn) {
      acceptBtn.onclick = function () {
        var payload = { accepted: 'all', analytics: true, level: 'all', at: new Date().toISOString() };
        storage.set('rivani_dpdpa_consent', payload);
        storage.set('rivaniCookieConsent', payload);
        if (cookieBanner) cookieBanner.style.display = 'none';
        if (window.RivaniAnalytics) window.RivaniAnalytics.enable();
      };
    }
    if (essentialBtn) {
      essentialBtn.onclick = function () {
        var payload = { accepted: 'essential', analytics: false, level: 'essential', at: new Date().toISOString() };
        storage.set('rivani_dpdpa_consent', payload);
        storage.set('rivaniCookieConsent', payload);
        if (cookieBanner) cookieBanner.style.display = 'none';
      };
    }

    // 2. Legal & Disclaimers Modal
    var legalModal = $('#legalModal');
    $$('[data-open-legal]').forEach(function (btn) {
      btn.onclick = function () {
        if (!legalModal) return;
        var target = btn.getAttribute('data-open-legal');
        legalModal.classList.add('open');
        legalModal.setAttribute('aria-hidden', 'false');
        document.body.classList.add('lock');
        if (target) {
          var sec = $('#legal-' + target);
          if (sec && sec.scrollIntoView) sec.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };
    });
    $$('[data-legal-close]').forEach(function (el) {
      el.onclick = function () {
        if (!legalModal) return;
        legalModal.classList.remove('open');
        legalModal.setAttribute('aria-hidden', 'true');
        syncBodyLock();
      };
    });

    // 3. Welcome "Keep in Touch" Email Capture Popup
    var welcomeModal = $('#welcomeEmailModal');
    var alreadyDone = storage.get('rivaniWelcomeDone', false);
    if (welcomeModal && !alreadyDone) {
      setTimeout(function () {
        welcomeModal.classList.add('open');
        welcomeModal.setAttribute('aria-hidden', 'false');
      }, 900);
    }

    function closeWelcome(markDone) {
      if (markDone) storage.set('rivaniWelcomeDone', true);
      if (!welcomeModal) return;
      welcomeModal.classList.remove('open');
      welcomeModal.setAttribute('aria-hidden', 'true');
      syncBodyLock();
    }

    $$('[data-welcome-close]').forEach(function (el) {
      el.onclick = function () { closeWelcome(true); };
    });

    var welcomeForm = $('#welcomeEmailForm');
    if (welcomeForm) {
      welcomeForm.onsubmit = function (e) {
        e.preventDefault();
        var email = readInputVal('#welcomeEmailInput');
        var name = readInputVal('#welcomeNameInput') || 'Collector Subscriber';
        var btn = $('#welcomeSubmitBtn');
        var statusEl = $('#welcomeStatus');
        if (!email) return;

        if (btn) {
          btn.disabled = true;
          btn.textContent = 'SAVING...';
        }

        // Log to Google Drive Sheet (existing Apps Script endpoint)
        var formBody = new URLSearchParams();
        formBody.append('name', name);
        formBody.append('email', email);
        formBody.append('phone', '');
        formBody.append('city', '');
        formBody.append('source', 'Welcome Keep-in-Touch Popup');
        formBody.append('works', 'Newsletter / Collector Circle');
        formBody.append('message', 'Subscribed via Welcome Email Popup');

        var driveOk = false;
        var sbOk = false;
        var driveReq = fetch(CONFIG.acquisitionEndpoint, {
          method: 'POST',
          mode: 'no-cors',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
          body: formBody.toString()
        }).then(function () { driveOk = true; }).catch(function () {});

        // Also log to Supabase newsletter_subscribers table if available
        var sbReq = (window.sbClient && typeof window.sbClient.from === 'function')
          ? window.sbClient.from('newsletter_subscribers').insert([{
              email: email,
              name: name,
              source: 'welcome_popup'
            }]).then(function (res) { if (!res || !res.error) sbOk = true; }, function () {})
          : Promise.resolve();

        Promise.all([driveReq, sbReq]).finally(function () {
          if ((driveOk || sbOk) && window.RivaniAnalytics) {
            window.RivaniAnalytics.identifyVisitor({ name: name, email: email });
            window.RivaniAnalytics.trackEvent('email_subscribe', null, { source: 'welcome_popup', confirmed: true });
          }
          storage.set('rivaniWelcomeDone', true);
          if (statusEl) {
            statusEl.style.color = '#195237';
            statusEl.textContent = 'Thank you — you are on the Rivani Collector List.';
          }
          if (btn) {
            btn.textContent = 'SUBSCRIBED ✓';
          }
          setTimeout(function () { closeWelcome(true); }, 1400);
        });
      };
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initApp);
  } else {
    initApp();
  }
})();
