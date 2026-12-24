(function () {
  'use strict';

  var SITE_SECTION = window.RIVANI_SITE_SECTION || 'main';

  var FILTER_BUCKETS = [
    'Abstract',
    'Figurative',
    'Landscape',
    'Sacred & Traditional',
    'Still Life',
    'Works on Paper'
  ];

  var SELECT_FIELDS = [
    {
      id: 'fArtist',
      customId: 'fArtistCustom',
      metaKey: 'artists',
      artKey: 'artist',
      defaultValue: 'Rivani Atelier',
      allowEmpty: false,
      presets: ['Rivani Atelier', 'Rivani Curated']
    },
    {
      id: 'fCategory',
      customId: 'fCategoryCustom',
      metaKey: 'categories',
      artKey: 'category',
      defaultValue: 'Abstract',
      allowEmpty: false,
      presets: [
        'Abstract', 'Abstract / Landscape', 'Abstract / Pattern',
        'Figurative', 'Figurative / Decorative', 'Figurative / Folk',
        'Figurative / Modern Indian', 'Figurative / Old Master', 'Folk / Figurative',
        'Landscape', 'Seascape', 'Still Life',
        'Traditional / Folk', 'Traditional / Pichwai', 'Traditional / Figurative',
        'Devotional / Traditional', 'Works on Paper'
      ]
    },
    {
      id: 'fOrientation',
      customId: 'fOrientationCustom',
      metaKey: 'orientations',
      artKey: 'orientation',
      defaultValue: 'Portrait',
      allowEmpty: false,
      presets: [
        'Portrait', 'Landscape', 'Square', 'Near-square',
        'Circular', 'Panoramic', '3-piece vertical set', '4-piece set'
      ]
    },
    {
      id: 'fMedium',
      customId: 'fMediumCustom',
      metaKey: 'mediums',
      artKey: 'medium',
      defaultValue: 'Oil on canvas',
      allowEmpty: false,
      presets: [
        'Oil on canvas', 'Oil and pigment on fine Belgian linen', 'Oil and acrylic on canvas',
        'Acrylic on canvas', 'Acrylic and texture on canvas', 'Acrylic and mixed media on canvas',
        'Mixed media on canvas', 'Mixed media and metallic pigment on canvas',
        'Gouache and mineral pigment on cloth', 'Watercolour on paper', 'Ink and watercolour on paper'
      ]
    },
    {
      id: 'fSupport',
      customId: 'fSupportCustom',
      metaKey: 'supports',
      artKey: 'support',
      defaultValue: 'canvas',
      allowEmpty: true,
      presets: [
        'canvas', 'fine Belgian linen', 'paper', 'archival paper',
        'cloth', 'board', 'circular wood panel'
      ]
    },
    {
      id: 'fFrameType',
      customId: 'fFrameTypeCustom',
      metaKey: 'frameTypes',
      artKey: 'frame_type',
      defaultValue: '',
      allowEmpty: true,
      presets: [
        'Slim shadow-gap frame', 'Slim float frame', 'Minimal float frame', 'Shadow-gap frame',
        'Simple gallery frame', 'Classic gallery frame', 'Slim gallery frame', 'Slim gallery frames',
        'Matted gallery frame', 'Box frame', 'Deep box frame', 'Classic frame', 'Classic moulded frame',
        'Classic ornate frame', 'Ornate moulded frame', 'Ornate carved frame', 'Ornate portrait frame',
        'Museum-profile ornate frame', 'Layered classic frame', 'Layered portrait frame',
        'Carved classic frame', 'Broad classic frame', 'Slim metal / gallery frame',
        'Frameless / concealed shadow gap', 'Unframed circular panel'
      ]
    },
    {
      id: 'fFrameMaterial',
      customId: 'fFrameMaterialCustom',
      metaKey: 'frameMaterials',
      artKey: 'frame_material',
      defaultValue: '',
      allowEmpty: true,
      presets: [
        'Wood', 'Teak', 'Teak / hardwood', 'Walnut wood',
        'Carved wood', 'Light wood', 'Metal', 'Wood panel', 'None'
      ]
    },
    {
      id: 'fFrameColour',
      customId: 'fFrameColourCustom',
      metaKey: 'frameColours',
      artKey: 'frame_colour',
      defaultValue: '',
      allowEmpty: true,
      presets: [
        'Black', 'Charcoal black', 'Gold', 'Antique gold', 'Champagne gold',
        'Dark brown', 'Medium brown', 'Espresso / black', 'Black + gold',
        'Dark brown + gold', 'Dark brown + warm gold', 'Dark brown / bronze',
        'Dark brown / charcoal', 'Dark carved walnut', 'Gold + deep blue',
        'Gold + dark inner slip', 'Light wood / champagne', 'Pale gold / warm wood',
        'None', 'No decorative frame'
      ]
    },
    {
      id: 'fFrameFinish',
      customId: 'fFrameFinishCustom',
      metaKey: 'frameFinishes',
      artKey: 'frame_finish',
      defaultValue: '',
      allowEmpty: true,
      presets: [
        'Matte', 'Matte / ebonized', 'Matte / satin', 'Satin', 'Satin wood',
        'Soft satin', 'Natural teak', 'Walnut', 'Walnut / espresso',
        'Walnut / gilt inner slip', 'Antiqued', 'Antiqued gilt', 'Rich antiqued gilt',
        'Antiqued / carved', 'Aged / carved', 'Carved / antiqued',
        'Carved walnut / teak', 'Ebonized / gilt inner slip', 'Painted edge',
        'Pale oak / satin', 'Unframed / concealed shadow gap'
      ]
    },
    {
      id: 'fMountLiner',
      customId: 'fMountLinerCustom',
      metaKey: 'mountLiners',
      artKey: 'mount_liner',
      defaultValue: 'None',
      allowEmpty: false,
      presets: [
        'None', 'Cream liner', 'Warm ivory liner', 'Ivory mounts',
        'Wide ivory mounts', 'Wide off-white mounts', 'Wide warm-ivory mount'
      ]
    }
  ];

  var state = {
    artworks: [],
    muse: [],
    inquiries: [],
    meta: {},
    settings: {
      hide_ai_artworks: false,
      hide_all_prices: false
    },
    editingId: null,
    views: [],
    dragIndex: null,
    colDragIndex: null,
    orderDirty: false,
    currentUserEmail: null,
    currentUserRole: 'master_admin',
    pendingOtpEmail: null,
    adminUsers: []
  };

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

  function showToast(msg, isError) {
    var toast = $('#toast');
    if (!toast) return;
    toast.textContent = msg;
    toast.className = 'toast show' + (isError ? ' error' : '');
    clearTimeout(showToast._timer);
    showToast._timer = setTimeout(function () {
      toast.className = 'toast';
    }, 3200);
  }

  function sanitizeArtworkForSupabase(body) {
    var copy = Object.assign({}, body);
    delete copy.muse; // muse is kept in muse dataset / table, not a column on artworks
    delete copy.id;

    // Convert dimensions / numbers to valid types or null
    if (copy.height_cm !== undefined && copy.height_cm !== null) {
      var h = parseFloat(copy.height_cm);
      copy.height_cm = isNaN(h) ? null : h;
    }
    if (copy.width_cm !== undefined && copy.width_cm !== null) {
      var w = parseFloat(copy.width_cm);
      copy.width_cm = isNaN(w) ? null : w;
    }
    if (copy.panel_count !== undefined && copy.panel_count !== null) {
      var pc = parseInt(copy.panel_count, 10);
      copy.panel_count = isNaN(pc) ? 1 : pc;
    }
    if (copy.price) {
      var digits = String(copy.price).replace(/[^\d]/g, '');
      copy.price_inr = digits ? parseInt(digits, 10) : null;
    }
    if (!copy.slug && copy.title) {
      copy.slug = copy.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }
    if (copy.hasOwnProperty('is_ai_generated')) {
      copy.is_ai_generated = copy.is_ai_generated === true;
    }
    if (copy.hasOwnProperty('collection_tier')) {
      copy.collection_tier = copy.collection_tier ? String(copy.collection_tier).trim() : null;
    }
    if (copy.display_order !== undefined && copy.display_order !== null) {
      var ord = parseInt(copy.display_order, 10);
      copy.display_order = isNaN(ord) ? null : ord;
    }
    return copy;
  }

  function sortArtworksByOrder(list) {
    return (list || []).slice().sort(function (a, b) {
      var oa = (a.display_order !== null && a.display_order !== undefined) ? Number(a.display_order) : Number(a.id || 0);
      var ob = (b.display_order !== null && b.display_order !== undefined) ? Number(b.display_order) : Number(b.id || 0);
      if (oa !== ob) return oa - ob;
      return Number(a.id || 0) - Number(b.id || 0);
    });
  }

  function api(url, opts) {
    opts = opts || {};
    var method = (opts.method || 'GET').toUpperCase();

    // Check if Supabase provider is active
    if (window.RivaniBackend && window.RivaniBackend.isSupabase()) {
      var sb = window.RivaniBackend.getClient();

      function filterBySection(list) {
        return (list || []).filter(function (a) {
          if (SITE_SECTION === 'newvoices') return a.site_section === 'newvoices';
          return !a.site_section || a.site_section === 'main';
        });
      }

      // Artworks endpoints
      if (url === '/api/artworks' && method === 'GET') {
        return sb.from('artworks').select('*').order('id', { ascending: true }).then(function (res) {
          if (res.error) throw res.error;
          return { artworks: sortArtworksByOrder(filterBySection(res.data)) };
        });
      }
      if (url === '/api/artworks/reorder' && (method === 'PUT' || method === 'POST')) {
        var reorderBody = JSON.parse(opts.body || '{}');
        var updates = Array.isArray(reorderBody.updates)
          ? reorderBody.updates
          : (Array.isArray(reorderBody.order)
              ? reorderBody.order.map(function (aid, idx) { return { id: aid, display_order: idx + 1 }; })
              : []);

        var chunkSize = 12;
        var chain = Promise.resolve();
        for (var c = 0; c < updates.length; c += chunkSize) {
          (function (chunk) {
            chain = chain.then(function () {
              return Promise.all(chunk.map(function (u) {
                return sb.from('artworks').update({ display_order: u.display_order }).eq('id', u.id).then(function (r) {
                  if (r.error) throw r.error;
                  return r;
                });
              }));
            });
          })(updates.slice(c, c + chunkSize));
        }

        return chain.then(function () {
          return sb.from('artworks').select('*').order('id', { ascending: true }).then(function (all) {
            if (all.error) throw all.error;
            return { artworks: sortArtworksByOrder(filterBySection(all.data)) };
          });
        });
      }
      if (url === '/api/settings' && method === 'GET') {
        return sb.from('site_settings').select('*').eq('id', 1).maybeSingle().then(function (res) {
          if (res.error || !res.data) {
            return { settings: { hide_ai_artworks: false, hide_all_prices: false } };
          }
          return { settings: res.data };
        }).catch(function () {
          return { settings: { hide_ai_artworks: false, hide_all_prices: false } };
        });
      }
      if (url === '/api/settings' && (method === 'PUT' || method === 'POST' || method === 'PATCH')) {
        var sBody = JSON.parse(opts.body || '{}');
        var upsertData = {
          id: 1,
          hide_ai_artworks: sBody.hide_ai_artworks === true,
          hide_all_prices: sBody.hide_all_prices === true,
          updated_at: new Date().toISOString()
        };
        return sb.from('site_settings').upsert([upsertData], { onConflict: 'id' }).select().then(function (res) {
          if (res.error) throw res.error;
          return { settings: (res.data && res.data[0]) || upsertData };
        });
      }
      if (url === '/api/artworks' && method === 'POST') {
        var rawBody = JSON.parse(opts.body || '{}');
        var body = sanitizeArtworkForSupabase(rawBody);
        body.site_section = SITE_SECTION;
        body.updated_at = new Date().toISOString();
        return sb.from('artworks').insert([body]).select().then(function (res) {
          if (res.error) throw res.error;
          return sb.from('artworks').select('*').order('id', { ascending: true }).then(function (all) {
            return { artwork: res.data[0], artworks: sortArtworksByOrder(filterBySection(all.data)) };
          });
        });
      }
      if (url.indexOf('/api/artworks/') === 0 && (method === 'PUT' || method === 'PATCH')) {
        var id = url.split('/').pop();
        var rawBody = JSON.parse(opts.body || '{}');
        var body = sanitizeArtworkForSupabase(rawBody);
        body.updated_at = new Date().toISOString();
        return sb.from('artworks').update(body).eq('id', id).select().then(function (res) {
          if (res.error) throw res.error;
          return sb.from('artworks').select('*').order('id', { ascending: true }).then(function (all) {
            return { artwork: res.data ? res.data[0] : body, artworks: sortArtworksByOrder(filterBySection(all.data)) };
          });
        });
      }
      if (url.indexOf('/api/artworks/') === 0 && method === 'DELETE') {
        var id = url.split('/').pop();
        return sb.from('artworks').delete().eq('id', id).then(function (res) {
          if (res.error) throw res.error;
          return sb.from('artworks').select('*').order('id', { ascending: true }).then(function (all) {
            return { artworks: sortArtworksByOrder(filterBySection(all.data)) };
          });
        });
      }

      // Meta dropdown endpoint
      if (url === '/api/meta' && method === 'GET') {
        return sb.from('artworks').select('*').then(function (res) {
          var arts = res.data || [];
          var meta = { artists: [], categories: [], mediums: [], frameTypes: [], frameColours: [], frameFinishes: [], orientations: [] };
          arts.forEach(function (a) {
            if (a.artist) meta.artists.push(a.artist);
            if (a.category) meta.categories.push(a.category);
            if (a.medium) meta.mediums.push(a.medium);
            if (a.frame_type) meta.frameTypes.push(a.frame_type);
            if (a.frame_colour) meta.frameColours.push(a.frame_colour);
            if (a.frame_finish) meta.frameFinishes.push(a.frame_finish);
            if (a.orientation) meta.orientations.push(a.orientation);
          });
          return meta;
        });
      }

      // Fallback for muse & inquiries in Supabase mode
      if (url === '/api/muse' && method === 'GET') {
        return Promise.resolve({ muse: window.RIVANI_MUSE || [] });
      }
      if (url === '/api/inquiries' && method === 'GET') {
        return Promise.resolve({ inquiries: [] });
      }
    }

    // Default: local server WEBrick API
    return fetch(url, opts).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) {
          throw new Error(data.error || 'Request failed');
        }
        return data;
      });
    });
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

  function switchTab(tabName, skipHistory) {
    if (!tabName) return;
    if (state.currentTab === 'editor' && tabName !== 'editor' && state.hasUnsavedChanges) {
      if (!window.confirm('You have unsaved changes in the artwork form. Leave without saving?')) {
        if (skipHistory && window.history && window.history.pushState) {
          window.history.pushState({ rivaniAdminTab: 'editor' }, '', '#editor');
        }
        return;
      }
      state.hasUnsavedChanges = false;
    }
    state.currentTab = tabName;
    $$('.nav-item').forEach(function (btn) {
      btn.classList.toggle('active', btn.getAttribute('data-tab') === tabName);
    });
    $$('.tab-panel').forEach(function (panel) {
      panel.classList.toggle('active', panel.id === 'tab-' + tabName);
    });
    if (!skipHistory && window.history && window.history.pushState) {
      var targetHash = '#' + tabName;
      if (window.location.hash !== targetHash) {
        window.history.pushState({ rivaniAdminTab: tabName }, '', targetHash);
      }
    }
  }

  function updateNavBadges() {
    var activeCount = state.artworks.filter(function (a) { return (a.status || 'published').toLowerCase() !== 'deleted'; }).length;
    var recycleCount = state.artworks.filter(function (a) { return (a.status || '').toLowerCase() === 'deleted'; }).length;
    if ($('#navCountArtworks')) $('#navCountArtworks').textContent = activeCount;
    if ($('#navCountRecycle')) $('#navCountRecycle').textContent = recycleCount;
    if ($('#navCountMuse')) $('#navCountMuse').textContent = state.muse.length;
    if ($('#navCountInquiries')) $('#navCountInquiries').textContent = state.inquiries.length;
  }

  function formatImgUrl(path) {
    if (!path) return '/assets/images/image_1.jpg';
    if (path.indexOf('http') === 0 || path.indexOf('data:') === 0 || path.indexOf('/') === 0) return path;
    if (SITE_SECTION === 'newvoices') return '../' + path;
    return '/' + path;
  }

  // ---------- DROPDOWN HELPERS ----------
  function mergeUniqueValues(presets, liveList) {
    var seen = {};
    var out = [];
    (presets || []).concat(liveList || []).forEach(function (v) {
      var s = (v === null || v === undefined) ? '' : String(v).trim();
      if (!s || seen[s]) return;
      seen[s] = true;
      out.push(s);
    });
    return out;
  }

  function populateAllDropdowns() {
    SELECT_FIELDS.forEach(function (cfg) {
      var sel = $('#' + cfg.id);
      if (!sel) return;
      var currentVal = getSelectFieldValue(cfg);
      var liveVals = (state.meta && state.meta[cfg.metaKey]) || [];
      var items = mergeUniqueValues(cfg.presets, liveVals);

      var html = [];
      if (cfg.allowEmpty) {
        html.push('<option value="">— Select / None —</option>');
      }
      items.forEach(function (val) {
        html.push('<option value="' + escapeHtml(val) + '">' + escapeHtml(val) + '</option>');
      });
      html.push('<option value="__custom__">Other / Custom...</option>');
      sel.innerHTML = html.join('');

      setSelectFieldValue(cfg, currentVal || cfg.defaultValue);
    });
  }

  function syncCustomVisibility(selectEl, customEl) {
    if (!selectEl || !customEl) return;
    var isCustom = selectEl.value === '__custom__';
    customEl.style.display = isCustom ? 'block' : 'none';
  }

  function setSelectFieldValue(cfg, value) {
    var sel = $('#' + cfg.id);
    var custom = $('#' + cfg.customId);
    if (!sel) return;

    var val = (value === null || value === undefined) ? '' : String(value).trim();
    if (!val && cfg.defaultValue && !cfg.allowEmpty) {
      val = cfg.defaultValue;
    }

    var hasOpt = Array.prototype.some.call(sel.options, function (opt) {
      return opt.value === val;
    });

    if (!val && cfg.allowEmpty) {
      sel.value = '';
      if (custom) custom.value = '';
    } else if (hasOpt) {
      sel.value = val;
      if (custom) custom.value = '';
    } else {
      sel.value = '__custom__';
      if (custom) custom.value = val;
    }
    syncCustomVisibility(sel, custom);
  }

  function getSelectFieldValue(cfg) {
    var sel = $('#' + cfg.id);
    var custom = $('#' + cfg.customId);
    if (!sel) return '';
    if (sel.value === '__custom__') {
      return custom ? custom.value.trim() : '';
    }
    return sel.value.trim();
  }

  function setPanelCountValue(count) {
    var sel = $('#fPanelCount');
    var custom = $('#fPanelCountCustom');
    var val = String(count || 1);
    var hasOpt = Array.prototype.some.call(sel.options, function (o) { return o.value === val; });
    if (hasOpt) {
      sel.value = val;
      custom.value = '';
    } else {
      sel.value = '__custom__';
      custom.value = val;
    }
    syncCustomVisibility(sel, custom);
  }

  function getPanelCountValue() {
    var sel = $('#fPanelCount');
    var custom = $('#fPanelCountCustom');
    if (sel.value === '__custom__') {
      return parseInt(custom.value, 10) || 1;
    }
    return parseInt(sel.value, 10) || 1;
  }

  function getFieldConfig(id) {
    return SELECT_FIELDS.find(function (c) { return c.id === id; });
  }

  // ---------- DATA LOADING ----------
  function loadAll() {
    return Promise.all([
      api('/api/artworks'),
      api('/api/muse'),
      api('/api/inquiries'),
      api('/api/meta'),
      api('/api/settings').catch(function () { return { settings: { hide_ai_artworks: false, hide_all_prices: false } }; })
    ]).then(function (results) {
      state.artworks = sortArtworksByOrder(results[0].artworks || []);
      state.savedOrderMap = {};
      state.artworks.forEach(function (a) {
        state.savedOrderMap[a.id] = (a.display_order !== null && a.display_order !== undefined) ? Number(a.display_order) : null;
      });
      state.muse = results[1].muse || [];
      state.inquiries = results[2].inquiries || [];
      state.meta = results[3] || {};
      state.settings = (results[4] && results[4].settings) || { hide_ai_artworks: false, hide_all_prices: false };
      state.orderDirty = false;
      populateAllDropdowns();
      updateNavBadges();
      renderSiteControls();
      renderCollection();
      renderRecycleBin();
      renderMuseAdmin();
      renderCategories();
      renderInquiries();
      renderRecentList();
      populateMuseArtworkSelect();
      if (state.currentUserRole === 'master_admin') loadAdminUsers();
      syncOpenCallDrafts(true);
    }).catch(function (err) {
      showToast('Failed to load studio data: ' + err.message, true);
    });
  }

  function mapOpenCallGenre(genre) {
    var g = String(genre || '').trim();
    if (!g) return 'Abstract';
    if (/abstract/i.test(g)) return 'Abstract';
    if (/figurative|portrait|figure/i.test(g)) return 'Figurative';
    if (/landscape|seascape/i.test(g)) return 'Landscape';
    if (/still life/i.test(g)) return 'Still Life';
    if (/paper|drawing|ink|watercolour|watercolor|print/i.test(g)) return 'Works on Paper';
    if (/traditional|folk|pichwai|sacred|devotional/i.test(g)) return 'Traditional / Folk';
    return g;
  }

  function syncOpenCallDrafts(silent) {
    var feedName = SITE_SECTION === 'newvoices' ? 'newvoices' : 'rivani_main';
    var btn = $('#syncOpenCallBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Syncing Open Call…';
    }

    var feedPromise = (window.RivaniBackend && window.RivaniBackend.isSupabase() && window.RivaniBackend.fetchOpenCallFeed)
      ? window.RivaniBackend.fetchOpenCallFeed(feedName)
      : Promise.reject(new Error('Open Call feed requires Supabase Edge Function in cloud mode.'));

    return feedPromise
      .then(function (data) {
        if (!data || data.status !== 'success' || !Array.isArray(data.artists)) {
          if (!silent) showToast('No Open Call feed data returned.', true);
          return;
        }
        var toImport = data.artists.filter(function (item) {
          var refId = String(item.refId || '').trim();
          if (!refId) return false;
          return !state.artworks.some(function (a) {
            return (a.source_title && a.source_title === 'opencall:' + refId) ||
                   (a.notes && a.notes.indexOf('Open Call Ref: ' + refId) !== -1);
          });
        });

        if (!toImport.length) {
          if (!silent) showToast('Open Call drafts are already up to date.');
          return;
        }

        var chain = Promise.resolve();
        var importedCount = 0;
        toImport.forEach(function (item) {
          chain = chain.then(function () {
            var refId = String(item.refId || '').trim();
            var artistName = String(item.artistName || 'Open Call Artist').trim();
            var genre = String(item.artGenre || 'Abstract').trim();
            var summary = String(item.artworksSummary || '').trim();
            var title = (summary && summary.length <= 72)
              ? summary
              : (artistName + ' — ' + (genre || 'Open Call Submission'));

            var imgs = Array.isArray(item.imageUrls)
              ? item.imageUrls.map(function (u) { return String(u || '').trim(); }).filter(Boolean)
              : [];

            var descParts = [];
            if (item.artistStatement) descParts.push(String(item.artistStatement).trim());
            if (summary && summary !== title) descParts.push('Submitted Works: ' + summary);

            var notesParts = ['Open Call Ref: ' + refId];
            if (item.practiceYears) notesParts.push('Practice: ' + item.practiceYears + ' yrs');
            if (item.socialLinks) notesParts.push('Social: ' + item.socialLinks);
            if (item.driveFolderLink) notesParts.push('Drive Folder: ' + item.driveFolderLink);
            if (item.publishedAt) notesParts.push('Pushed: ' + item.publishedAt);

            var payload = {
              title: title,
              artist: artistName,
              category: mapOpenCallGenre(genre),
              orientation: 'Portrait',
              status: 'draft',
              medium: 'Oil on canvas',
              support: 'canvas',
              price: 'Price on Request',
              panel_count: 1,
              description: descParts.join('\n\n'),
              notes: notesParts.join(' | '),
              source_title: 'opencall:' + refId,
              is_ai_generated: false,
              image: imgs[0] || '/assets/images/image_1.jpg',
              primary_image: imgs[0] || '/assets/images/image_1.jpg',
              views: imgs.length ? imgs : ['/assets/images/image_1.jpg']
            };

            return api('/api/artworks', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify(payload)
            }).then(function (res) {
              if (res && res.artworks) state.artworks = sortArtworksByOrder(res.artworks);
              importedCount++;
            }).catch(function (err) {
              console.warn('Failed importing Open Call refId ' + refId + ':', err);
            });
          });
        });

        return chain.then(function () {
          if (importedCount > 0) {
            updateNavBadges();
            renderCollection();
            renderRecentList();
            showToast('Imported ' + importedCount + ' Open Call artist draft(s)!');
          }
        });
      })
      .catch(function (err) {
        if (!silent) showToast('Open Call sync failed: ' + err.message, true);
      })
      .finally(function () {
        if (btn) {
          btn.disabled = false;
          btn.textContent = 'Sync Open Call Drafts';
        }
      });
  }

  function renderSiteControls() {
    var aiBtn = $('#toggleHideAiBtn');
    var aiLabel = $('#toggleHideAiLabel');
    var priceBtn = $('#toggleHidePricesBtn');
    var priceLabel = $('#toggleHidePricesLabel');
    var saveOrderBtn = $('#saveCatalogOrderBtn');

    if (aiBtn && aiLabel) {
      var hideAi = !!state.settings.hide_ai_artworks;
      aiBtn.classList.toggle('is-hidden', hideAi);
      aiLabel.textContent = hideAi
        ? 'AI Artworks: Hidden from Website (Click to Show)'
        : 'AI Artworks: Visible on Website (Click to Hide)';
    }
    if (priceBtn && priceLabel) {
      var hidePrices = !!state.settings.hide_all_prices;
      priceBtn.classList.toggle('is-hidden', hidePrices);
      priceLabel.textContent = hidePrices
        ? 'All Prices: Hidden (Price on Request) (Click to Show)'
        : 'All Prices: Visible on Website (Click to Hide)';
    }
    if (saveOrderBtn) {
      saveOrderBtn.disabled = !state.orderDirty;
      saveOrderBtn.className = state.orderDirty ? 'btn btn-green' : 'btn btn-outline';
      saveOrderBtn.textContent = state.orderDirty ? 'Save Catalogue Order *' : 'Save Catalogue Order';
    }
  }

  function updateSiteSetting(patch) {
    var next = {
      hide_ai_artworks: patch.hasOwnProperty('hide_ai_artworks') ? !!patch.hide_ai_artworks : !!state.settings.hide_ai_artworks,
      hide_all_prices: patch.hasOwnProperty('hide_all_prices') ? !!patch.hide_all_prices : !!state.settings.hide_all_prices
    };
    return api('/api/settings', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(next)
    }).then(function (data) {
      state.settings = (data && data.settings) || next;
      renderSiteControls();
      showToast('Website visibility setting updated.');
    }).catch(function (err) {
      showToast('Could not save setting: ' + err.message, true);
    });
  }

  function moveArtworkOrder(fromIdx, toIdx) {
    var active = state.artworks.filter(function (a) { return (a.status || 'published').toLowerCase() !== 'deleted'; });
    var deleted = state.artworks.filter(function (a) { return (a.status || 'published').toLowerCase() === 'deleted'; });
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= active.length || toIdx >= active.length) {
      return;
    }
    var moved = active.splice(fromIdx, 1)[0];
    active.splice(toIdx, 0, moved);
    state.artworks = active.concat(deleted);
    state.artworks.forEach(function (a, i) { a.display_order = i + 1; });
    state.orderDirty = true;
    renderSiteControls();
    renderCollection();
  }

  function compressRemoteUrlToWebP(url) {
    return new Promise(function (resolve, reject) {
      fetch(url)
        .then(function (r) {
          if (!r.ok) throw new Error('Fetch failed (' + r.status + ')');
          return r.blob();
        })
        .then(function (blob) {
          var objUrl = URL.createObjectURL(blob);
          var img = new Image();
          img.onload = function () {
            try {
              var maxDim = 1600;
              var w = img.naturalWidth || img.width;
              var h = img.naturalHeight || img.height;
              if (w > maxDim || h > maxDim) {
                if (w >= h) { h = Math.round((h * maxDim) / w); w = maxDim; }
                else { w = Math.round((w * maxDim) / h); h = maxDim; }
              }
              var canvas = document.createElement('canvas');
              canvas.width = w;
              canvas.height = h;
              canvas.getContext('2d').drawImage(img, 0, 0, w, h);
              canvas.toBlob(function (webpBlob) {
                URL.revokeObjectURL(objUrl);
                if (!webpBlob) { reject(new Error('WebP conversion failed')); return; }
                var baseName = (url.split('/').pop() || 'artwork').split('?')[0].replace(/\.[^.]+$/, '');
                var file = new File([webpBlob], baseName + '.webp', { type: 'image/webp' });
                resolve(file);
              }, 'image/webp', 0.82);
            } catch (err) {
              URL.revokeObjectURL(objUrl);
              reject(err);
            }
          };
          img.onerror = function () {
            URL.revokeObjectURL(objUrl);
            reject(new Error('Image decode failed'));
          };
          img.src = objUrl;
        })
        .catch(reject);
    });
  }

  function optimizeExistingImages() {
    if (!window.RivaniBackend || !window.RivaniBackend.isSupabase()) {
      showToast('Optimize Images requires Supabase Cloud mode.', true);
      return;
    }
    var targets = state.artworks.filter(function (a) {
      if ((a.status || 'published').toLowerCase() === 'deleted') return false;
      var urls = (Array.isArray(a.views) && a.views.length) ? a.views : (a.image ? [a.image] : []);
      return urls.some(function (u) { return u && !/\.webp(\?|$)/i.test(u); });
    });
    if (!targets.length) {
      showToast('All active artwork images are already optimized WebP ✓');
      return;
    }
    if (!window.confirm('Convert non-WebP images across ' + targets.length + ' artwork(s) to compressed WebP (max 1600px) and update listings?')) return;

    var btn = $('#optimizeImagesBtn');
    if (btn) btn.disabled = true;
    var updated = 0;
    var chain = Promise.resolve();

    targets.forEach(function (art, idx) {
      chain = chain.then(function () {
        if (btn) btn.textContent = 'Optimizing ' + (idx + 1) + '/' + targets.length + '…';
        var origUrls = (Array.isArray(art.views) && art.views.length) ? art.views.slice() : [art.image];
        var newUrls = [];
        var subChain = Promise.resolve();
        origUrls.forEach(function (u) {
          subChain = subChain.then(function () {
            if (!u || /\.webp(\?|$)/i.test(u)) {
              newUrls.push(u);
              return;
            }
            var fullUrl = formatImgUrl(u);
            return compressRemoteUrlToWebP(fullUrl)
              .then(function (webpFile) { return window.RivaniBackend.uploadImage(webpFile); })
              .then(function (up) { newUrls.push(up.path); })
              .catch(function () { newUrls.push(u); });
          });
        });
        return subChain.then(function () {
          var changed = newUrls.some(function (u, i) { return u !== origUrls[i]; });
          if (!changed) return;
          updated += 1;
          return api('/api/artworks/' + art.id, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ image: newUrls[0], views: newUrls })
          });
        });
      });
    });

    chain.then(function () {
      showToast('Optimized images on ' + updated + ' artwork(s) to WebP!');
      return loadAll();
    }).catch(function (err) {
      showToast('Image optimization error: ' + err.message, true);
    }).finally(function () {
      if (btn) {
        btn.disabled = false;
        btn.textContent = 'Optimize Images (WebP)';
      }
    });
  }

  function saveCatalogOrder() {
    var orderIds = state.artworks.map(function (a) { return a.id; });
    var savedMap = state.savedOrderMap || {};
    var updates = [];
    state.artworks.forEach(function (a, idx) {
      var targetOrder = idx + 1;
      if (savedMap[a.id] !== targetOrder) {
        updates.push({ id: a.id, display_order: targetOrder });
      }
    });
    if (!updates.length) {
      state.orderDirty = false;
      renderSiteControls();
      showToast('Catalogue order is already up to date.');
      return;
    }

    var btn = $('#saveCatalogOrderBtn');
    if (btn) {
      btn.disabled = true;
      btn.textContent = 'Saving (' + updates.length + ')…';
    }
    api('/api/artworks/reorder', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ order: orderIds, updates: updates })
    }).then(function (data) {
      state.artworks = sortArtworksByOrder(data.artworks || state.artworks);
      state.savedOrderMap = {};
      state.artworks.forEach(function (a) {
        state.savedOrderMap[a.id] = (a.display_order !== null && a.display_order !== undefined) ? Number(a.display_order) : null;
      });
      state.orderDirty = false;
      renderSiteControls();
      renderCollection();
      showToast('Saved order (' + updates.length + ' artwork' + (updates.length === 1 ? '' : 's') + ' updated).');
    }).catch(function (err) {
      showToast('Failed to save order: ' + err.message, true);
      renderSiteControls();
    });
  }

  var COLLECTION_TIERS = ['Rivani Diamond', 'Rivani Gold', 'Rivani Silver', 'Rivani Masters'];

  function getTierClass(tier) {
    if (!tier) return '';
    var t = tier.toLowerCase();
    if (t.indexOf('diamond') !== -1) return 'diamond';
    if (t.indexOf('gold') !== -1) return 'gold';
    if (t.indexOf('silver') !== -1) return 'silver';
    if (t.indexOf('masters') !== -1) return 'masters';
    return '';
  }

  function updateArtworkTier(id, tierValue) {
    var val = tierValue ? String(tierValue).trim() : null;
    api('/api/artworks/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ collection_tier: val })
    }).then(function (data) {
      state.artworks = sortArtworksByOrder(data.artworks || state.artworks);
      renderCollection();
      showToast(val ? ('Marked as ' + val) : 'Collection tier cleared.');
    }).catch(function (err) {
      showToast('Failed to update tier: ' + err.message, true);
    });
  }

  // ---------- COLLECTION TAB ----------
  function parseNumericPrice(val) {
    if (!val || /price on request/i.test(String(val))) return 0;
    var digits = String(val).replace(/[^0-9.]/g, '');
    return parseFloat(digits) || 0;
  }

  function populateArtistFilter() {
    var sel = $('#colArtistFilter');
    if (!sel) return;
    var prev = sel.value || 'all';
    var counts = {};
    state.artworks.forEach(function (a) {
      if ((a.status || 'published').toLowerCase() === 'deleted') return;
      var name = (a.artist || 'Rivani Atelier').trim();
      counts[name] = (counts[name] || 0) + 1;
    });
    var names = Object.keys(counts).sort(function (a, b) {
      return a.toLowerCase().localeCompare(b.toLowerCase());
    });
    sel.innerHTML = '<option value="all">All Artists (' + names.length + ')</option>' + names.map(function (n) {
      return '<option value="' + escapeHtml(n) + '">' + escapeHtml(n) + ' (' + counts[n] + ')</option>';
    }).join('');
    if (prev !== 'all' && counts[prev]) {
      sel.value = prev;
    } else {
      sel.value = 'all';
    }
  }

  function updateArtistBulkBar(artistFilter) {
    var bar = $('#artistBulkBar');
    if (!bar) return;
    if (!artistFilter || artistFilter === 'all') {
      bar.style.display = 'none';
      return;
    }
    var works = state.artworks.filter(function (a) {
      return (a.status || 'published').toLowerCase() !== 'deleted' &&
             (a.artist || 'Rivani Atelier').trim() === artistFilter;
    });
    if (!works.length) {
      bar.style.display = 'none';
      return;
    }
    var pubCount = works.filter(function (a) { return (a.status || 'published').toLowerCase() === 'published'; }).length;
    var hiddenCount = works.length - pubCount;
    bar.style.display = 'flex';
    if ($('#artistBulkTitle')) $('#artistBulkTitle').textContent = artistFilter;
    if ($('#artistBulkCounts')) {
      $('#artistBulkCounts').textContent = works.length + ' total · ' + pubCount + ' live · ' + hiddenCount + ' hidden/draft';
    }
  }

  function bulkUpdateArtistStatus(artistName, newStatus) {
    var works = state.artworks.filter(function (a) {
      return (a.status || 'published').toLowerCase() !== 'deleted' &&
             (a.artist || 'Rivani Atelier').trim() === artistName;
    });
    if (!works.length) return;
    var actionLabel = newStatus === 'published' ? 'publish / enable on website' : 'hide / disable on website';
    if (!window.confirm('Update all ' + works.length + ' work(s) by "' + artistName + '" to ' + actionLabel + '?')) return;

    var latestData = null;
    var chain = Promise.resolve();
    works.forEach(function (a) {
      chain = chain.then(function () {
        return api('/api/artworks/' + a.id, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: newStatus })
        }).then(function (data) { latestData = data; });
      });
    });

    chain.then(function () {
      if (latestData && latestData.artworks) {
        state.artworks = sortArtworksByOrder(latestData.artworks);
      }
      updateNavBadges();
      renderCollection();
      renderCategories();
      renderRecentList();
      showToast('Updated ' + works.length + ' work(s) by ' + artistName + ' to ' + newStatus + '.');
    }).catch(function (err) {
      showToast('Failed to update artist works: ' + err.message, true);
    });
  }

  function bulkUpdateArtistPrice(artistName, mode, rawVal) {
    var works = state.artworks.filter(function (a) {
      return (a.status || 'published').toLowerCase() !== 'deleted' &&
             (a.artist || 'Rivani Atelier').trim() === artistName;
    });
    if (!works.length) return;

    var numVal = parseFloat(rawVal);
    if (mode !== 'por' && (isNaN(numVal) || (mode === 'flat' && numVal < 0))) {
      showToast('Enter a valid number for the price adjustment.', true);
      return;
    }

    var desc = mode === 'por'
      ? 'set ALL works to "Price on Request"'
      : (mode === 'flat' ? ('set ALL works to ' + formatDisplayPrice(String(Math.round(numVal)))) : ('adjust prices by ' + (numVal >= 0 ? '+' : '') + numVal + '%'));
    if (!window.confirm('Apply bulk pricing to ' + works.length + ' work(s) by "' + artistName + '" (' + desc + ')?')) return;

    var updatedCount = 0;
    var latestData = null;
    var chain = Promise.resolve();
    works.forEach(function (a) {
      var newPrice = null;
      if (mode === 'por') {
        newPrice = 'Price on Request';
      } else if (mode === 'flat') {
        newPrice = formatDisplayPrice(String(Math.round(numVal)));
      } else if (mode === 'percent') {
        var cur = parseNumericPrice(a.price);
        if (cur > 0) {
          var nextVal = Math.max(100, Math.round(cur * (1 + numVal / 100)));
          newPrice = formatDisplayPrice(String(nextVal));
        }
      }
      if (!newPrice) return;
      updatedCount += 1;
      chain = chain.then(function () {
        return api('/api/artworks/' + a.id, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ price: newPrice })
        }).then(function (data) { latestData = data; });
      });
    });

    if (!updatedCount) {
      showToast('No priced works found to adjust by percentage (works marked "Price on Request" were skipped).', true);
      return;
    }

    chain.then(function () {
      if (latestData && latestData.artworks) {
        state.artworks = sortArtworksByOrder(latestData.artworks);
      }
      renderCollection();
      renderRecentList();
      showToast('Updated pricing on ' + updatedCount + ' work(s) by ' + artistName + '.');
    }).catch(function (err) {
      showToast('Failed to update artist pricing: ' + err.message, true);
    });
  }

  function renderCollection() {
    populateArtistFilter();
    var q = ($('#colSearch').value || '').toLowerCase().trim();
    var artistFilter = $('#colArtistFilter') ? $('#colArtistFilter').value : 'all';
    var catFilter = $('#colCategoryFilter').value;
    var statusFilter = $('#colStatusFilter').value;
    var aiFilter = $('#colAiFilter') ? $('#colAiFilter').value : 'all';
    var tierFilter = $('#colTierFilter') ? $('#colTierFilter').value : 'all';
    var sortFilter = $('#colSortFilter') ? $('#colSortFilter').value : 'order';
    var canReorder = !q && artistFilter === 'all' && catFilter === 'All' && statusFilter === 'all' && aiFilter === 'all' && tierFilter === 'all' && sortFilter === 'order';

    updateArtistBulkBar(artistFilter);

    var hintEl = $('#orderHintText');
    if (hintEl) {
      hintEl.textContent = canReorder
        ? 'Drag cards or use # order selector to arrange'
        : 'Clear search, filters & sort to reorder artworks';
    }

    var list = state.artworks.filter(function (a) {
      var st = (a.status || 'published').toLowerCase();
      if (st === 'deleted') return false;
      if (artistFilter !== 'all' && (a.artist || 'Rivani Atelier').trim() !== artistFilter) return false;
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (aiFilter === 'ai' && !a.is_ai_generated) return false;
      if (aiFilter === 'original' && a.is_ai_generated) return false;
      if (tierFilter === 'unassigned' && a.collection_tier) return false;
      if (tierFilter !== 'all' && tierFilter !== 'unassigned' && a.collection_tier !== tierFilter) return false;
      if (catFilter !== 'All' && !matchCategoryFilter(a.category, catFilter) && a.category !== catFilter) return false;
      if (!q) return true;
      var hay = [a.id, a.title, a.artist, a.category, a.collection_tier, a.medium, a.dimensions, a.price].filter(Boolean).join(' ').toLowerCase();
      return hay.indexOf(q) !== -1;
    });

    if (sortFilter === 'artist_az') {
      list.sort(function (a, b) {
        var cmp = (a.artist || '').toLowerCase().localeCompare((b.artist || '').toLowerCase());
        return cmp !== 0 ? cmp : (a.title || '').localeCompare(b.title || '');
      });
    } else if (sortFilter === 'price_asc') {
      list.sort(function (a, b) { return parseNumericPrice(a.price) - parseNumericPrice(b.price); });
    } else if (sortFilter === 'price_desc') {
      list.sort(function (a, b) { return parseNumericPrice(b.price) - parseNumericPrice(a.price); });
    } else if (sortFilter === 'newest') {
      list.sort(function (a, b) { return Number(b.id || 0) - Number(a.id || 0); });
    }

    $('#collectionSummary').textContent = 'Showing ' + list.length + ' of ' + state.artworks.length + ' artworks';

    var grid = $('#collectionGrid');
    if (!list.length) {
      grid.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;">No matching artworks found.</div>';
      return;
    }

    var totalCount = list.length;
    grid.innerHTML = list.map(function (a, idx) {
      var st = (a.status || 'published').toLowerCase();
      var isAi = !!a.is_ai_generated;
      var orderControlsHtml = '';
      if (canReorder) {
        var posOpts = list.map(function (_item, posIdx) {
          return '<option value="' + posIdx + '" ' + (posIdx === idx ? 'selected' : '') + '>Order #' + (posIdx + 1) + '</option>';
        }).join('');
        orderControlsHtml = [
          '<div class="col-order-row">',
          '  <select class="col-order-select" data-col-order-select="' + idx + '" aria-label="Artwork display order">' + posOpts + '</select>',
          '  <button type="button" class="col-order-btn" data-col-move="' + idx + ':-1" ' + (idx === 0 ? 'disabled' : '') + ' title="Move earlier">←</button>',
          '  <button type="button" class="col-order-btn" data-col-move="' + idx + ':1" ' + (idx === totalCount - 1 ? 'disabled' : '') + ' title="Move later">→</button>',
          '</div>'
        ].join('');
      }

      var tierVal = a.collection_tier || '';
      var isOpenCall = !!(a.source_title && a.source_title.indexOf('opencall:') === 0);
      var tierOpts = '<option value="">Tier: Unassigned</option>' + COLLECTION_TIERS.map(function (t) {
        return '<option value="' + escapeHtml(t) + '" ' + (tierVal === t ? 'selected' : '') + '>' + escapeHtml(t) + '</option>';
      }).join('');

      return [
        '<article class="col-card" ' + (canReorder ? 'draggable="true" data-col-idx="' + idx + '"' : '') + '>',
        '  <div class="col-card-img" data-edit-id="' + a.id + '">',
        '    <img loading="lazy" src="' + escapeHtml(formatImgUrl(a.image)) + '" alt="' + escapeHtml(a.title) + '" />',
        '    <span class="status-pill ' + escapeHtml(st) + '">' + escapeHtml(st) + '</span>',
        (isOpenCall ? '    <span class="opencall-pill">Open Call</span>' : ''),
        (isAi ? '    <span class="ai-pill">AI Image</span>' : ''),
        (tierVal ? '    <span class="tier-pill ' + getTierClass(tierVal) + '">' + escapeHtml(tierVal.replace(/^Rivani\s+/i, '')) + '</span>' : ''),
        '    <span class="id-pill">#' + (canReorder ? (idx + 1) : (a.display_order || (idx + 1))) + ' <span style="opacity:0.65;font-weight:400;">(ID ' + a.id + ')</span></span>',
        '  </div>',
        '  <div class="col-card-body">',
        '    <div class="col-card-cat">' + escapeHtml(a.category) + '</div>',
        '    <h3 class="col-card-title">' + escapeHtml(a.title) + '</h3>',
        '    <div class="col-card-sub">' + escapeHtml(a.dimensions || '') + ' · <strong>' + escapeHtml(a.price || '') + '</strong></div>',
        '    <div class="col-tier-row">',
        '      <select class="col-tier-select" data-col-tier-id="' + a.id + '" aria-label="Rivani Collection Tier">' + tierOpts + '</select>',
        '    </div>',
        orderControlsHtml,
        '    <div class="col-card-actions">',
        '      <button type="button" class="btn btn-dark btn-sm" data-edit-id="' + a.id + '">Edit Posting</button>',
        '      <button type="button" class="btn btn-danger btn-sm" data-delete-id="' + a.id + '">Delete</button>',
        '    </div>',
        '  </div>',
        '</article>'
      ].join('\n');
    }).join('');

    $$('[data-edit-id]').forEach(function (el) {
      el.onclick = function () {
        openEditor(+el.getAttribute('data-edit-id'));
      };
    });

    $$('[data-delete-id]').forEach(function (btn) {
      btn.onclick = function (e) {
        e.stopPropagation();
        deleteArtwork(+btn.getAttribute('data-delete-id'));
      };
    });

    $$('[data-col-tier-id]').forEach(function (sel) {
      sel.onclick = function (e) { e.stopPropagation(); };
      sel.onchange = function (e) {
        e.stopPropagation();
        updateArtworkTier(+sel.getAttribute('data-col-tier-id'), sel.value);
      };
    });

    if (canReorder) {
      $$('[data-col-order-select]').forEach(function (sel) {
        sel.onchange = function () {
          moveArtworkOrder(+sel.getAttribute('data-col-order-select'), +sel.value);
        };
      });
      $$('[data-col-move]').forEach(function (btn) {
        btn.onclick = function (e) {
          e.stopPropagation();
          var parts = btn.getAttribute('data-col-move').split(':');
          moveArtworkOrder(+parts[0], +parts[0] + (+parts[1]));
        };
      });
      $$('.col-card[data-col-idx]').forEach(function (card) {
        card.addEventListener('dragstart', function (e) {
          state.colDragIndex = +card.getAttribute('data-col-idx');
          card.classList.add('dragging');
          if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
        });
        card.addEventListener('dragend', function () {
          state.colDragIndex = null;
          $$('.col-card').forEach(function (c) { c.classList.remove('dragging', 'drag-over'); });
        });
        card.addEventListener('dragover', function (e) {
          if (state.colDragIndex === null) return;
          e.preventDefault();
          card.classList.add('drag-over');
        });
        card.addEventListener('dragleave', function () {
          card.classList.remove('drag-over');
        });
        card.addEventListener('drop', function (e) {
          if (state.colDragIndex === null) return;
          e.preventDefault();
          var targetIdx = +card.getAttribute('data-col-idx');
          var fromIdx = state.colDragIndex;
          state.colDragIndex = null;
          moveArtworkOrder(fromIdx, targetIdx);
        });
      });
    }
  }

  // ---------- EDITOR TAB ----------
  function resetEditor() {
    state.editingId = null;
    state.views = [];
    state.hasUnsavedChanges = false;
    $('#editorEyebrow').textContent = 'NEW POSTING';
    $('#editorHeading').textContent = 'Upload & Edit Artwork Posting';
    $('#editorDeleteBtn').style.display = 'none';
    $('#artworkForm').reset();

    SELECT_FIELDS.forEach(function (cfg) {
      setSelectFieldValue(cfg, cfg.defaultValue);
    });
    setPanelCountValue(1);
    $('#fStatus').value = 'published';
    if ($('#fIsAi')) $('#fIsAi').value = 'false';
    if ($('#fCollectionTier')) $('#fCollectionTier').value = '';
    $('#fMuseEnabled').checked = false;
    $('#museImageSelectWrap').style.display = 'none';

    renderViews();
    refreshMuseImageOptions();
    updatePreview();
  }

  function openEditor(id) {
    var a = state.artworks.find(function (x) { return x.id === id; });
    if (!a) return;

    state.editingId = a.id;
    state.views = Array.isArray(a.views) && a.views.length ? a.views.slice() : (a.image ? [a.image] : []);

    $('#editorEyebrow').textContent = 'EDITING POSTING #' + a.id;
    $('#editorHeading').textContent = a.title;
    $('#editorDeleteBtn').style.display = 'inline-flex';

    $('#fTitle').value = a.title || '';
    SELECT_FIELDS.forEach(function (cfg) {
      setSelectFieldValue(cfg, a[cfg.artKey]);
    });
    setPanelCountValue(a.panel_count || 1);

    $('#fStatus').value = a.status || 'published';
    if ($('#fIsAi')) $('#fIsAi').value = a.is_ai_generated ? 'true' : 'false';
    if ($('#fCollectionTier')) $('#fCollectionTier').value = a.collection_tier || '';
    $('#fPrice').value = a.price || '';
    $('#fHeightCm').value = a.height_cm || '';
    $('#fWidthCm').value = a.width_cm || '';
    $('#fDimensions').value = a.dimensions || '';
    $('#fFramedDimensions').value = a.framed_dimensions || '';
    $('#fFramedDescription').value = a.framed_description || '';
    $('#fDescription').value = a.description || '';
    $('#fNotes').value = a.notes || '';

    var museMatch = state.muse.find(function (m) { return Number(m.artworkId) === Number(a.id); });
    $('#fMuseEnabled').checked = !!museMatch;
    $('#museImageSelectWrap').style.display = museMatch ? 'block' : 'none';

    renderViews();
    refreshMuseImageOptions(museMatch ? museMatch.image : null);
    updatePreview();
    state.hasUnsavedChanges = false;
    switchTab('editor');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function moveViewTo(fromIdx, toIdx) {
    if (fromIdx === toIdx || fromIdx < 0 || toIdx < 0 || fromIdx >= state.views.length || toIdx >= state.views.length) {
      return;
    }
    var item = state.views.splice(fromIdx, 1)[0];
    state.views.splice(toIdx, 0, item);
    renderViews();
    refreshMuseImageOptions();
    updatePreview();
  }

  function renderViews() {
    var container = $('#viewsList');
    if (!state.views.length) {
      container.innerHTML = '<div class="hint" style="grid-column:1/-1;">No photos added yet. Click the box above or drag multiple images here.</div>';
      return;
    }

    container.innerHTML = state.views.map(function (src, idx) {
      var orderOptions = state.views.map(function (_s, posIdx) {
        var label = posIdx === 0 ? '#1 (Primary)' : '#' + (posIdx + 1);
        return '<option value="' + posIdx + '" ' + (posIdx === idx ? 'selected' : '') + '>Order: ' + label + '</option>';
      }).join('');

      return [
        '<div class="view-tile ' + (idx === 0 ? 'primary' : '') + '" draggable="true" data-tile-idx="' + idx + '">',
        '  <div class="view-thumb">',
        '    <img src="' + escapeHtml(formatImgUrl(src)) + '" alt="View ' + (idx + 1) + '" />',
        '    <span class="view-badge">' + (idx === 0 ? '#1 · Primary' : '#' + (idx + 1)) + '</span>',
        '  </div>',
        '  <div class="view-controls">',
        '    <select class="view-order-select" data-order-select="' + idx + '" aria-label="Image order">' + orderOptions + '</select>',
        '    <div class="view-btn-row">',
        (idx > 0 ? '<button type="button" data-make-primary="' + idx + '" title="Move to #1 (Primary)">★ #1</button>' : ''),
        (idx > 0 ? '<button type="button" data-move-view="' + idx + ':-1" title="Move left">←</button>' : ''),
        (idx < state.views.length - 1 ? '<button type="button" data-move-view="' + idx + ':1" title="Move right">→</button>' : ''),
        '      <button type="button" data-remove-view="' + idx + '" title="Remove photo">×</button>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join('\n');
    }).join('');

    $$('[data-order-select]').forEach(function (sel) {
      sel.onchange = function () {
        var fromIdx = +sel.getAttribute('data-order-select');
        var toIdx = +sel.value;
        moveViewTo(fromIdx, toIdx);
      };
    });

    $$('[data-make-primary]').forEach(function (btn) {
      btn.onclick = function () {
        moveViewTo(+btn.getAttribute('data-make-primary'), 0);
      };
    });

    $$('[data-move-view]').forEach(function (btn) {
      btn.onclick = function () {
        var parts = btn.getAttribute('data-move-view').split(':');
        var idx = +parts[0];
        var delta = +parts[1];
        moveViewTo(idx, idx + delta);
      };
    });

    $$('[data-remove-view]').forEach(function (btn) {
      btn.onclick = function () {
        var idx = +btn.getAttribute('data-remove-view');
        state.views.splice(idx, 1);
        renderViews();
        refreshMuseImageOptions();
        updatePreview();
      };
    });

    // Drag-and-drop reordering across view tiles
    $$('[data-tile-idx]').forEach(function (tile) {
      tile.addEventListener('dragstart', function (e) {
        state.dragIndex = +tile.getAttribute('data-tile-idx');
        tile.classList.add('dragging');
        if (e.dataTransfer) {
          e.dataTransfer.effectAllowed = 'move';
          e.dataTransfer.setData('text/plain', String(state.dragIndex));
        }
      });

      tile.addEventListener('dragover', function (e) {
        if (state.dragIndex === null) return;
        e.preventDefault();
        tile.classList.add('drag-target');
      });

      tile.addEventListener('dragleave', function () {
        tile.classList.remove('drag-target');
      });

      tile.addEventListener('drop', function (e) {
        if (state.dragIndex === null) return;
        e.preventDefault();
        e.stopPropagation();
        tile.classList.remove('drag-target');
        var toIdx = +tile.getAttribute('data-tile-idx');
        var fromIdx = state.dragIndex;
        state.dragIndex = null;
        moveViewTo(fromIdx, toIdx);
      });

      tile.addEventListener('dragend', function () {
        state.dragIndex = null;
        $$('[data-tile-idx]').forEach(function (t) {
          t.classList.remove('dragging', 'drag-target');
        });
      });
    });
  }

  function refreshMuseImageOptions(preferred) {
    var sel = $('#fMuseImage');
    var prev = preferred || sel.value;
    var options = state.views.slice();
    if (prev && options.indexOf(prev) === -1) options.unshift(prev);
    if (!options.length) {
      sel.innerHTML = '<option value="">Upload a photo above first</option>';
      return;
    }
    sel.innerHTML = options.map(function (src, i) {
      var label = (i === 0 ? '#1 Primary: ' : '#' + (i + 1) + ': ') + src.split('/').pop();
      return '<option value="' + escapeHtml(src) + '">' + escapeHtml(label) + '</option>';
    }).join('');
    if (prev) sel.value = prev;
  }

  function compressImageToWebP(file) {
    if (!file || !file.type || file.type.indexOf('image/') !== 0 || file.type === 'image/svg+xml' || file.type === 'image/gif') {
      return Promise.resolve(file);
    }
    return new Promise(function (resolve) {
      var objUrl = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        try {
          var maxDim = 1920;
          var w = img.naturalWidth || img.width;
          var h = img.naturalHeight || img.height;
          if (w > maxDim || h > maxDim) {
            if (w >= h) {
              h = Math.round((h * maxDim) / w);
              w = maxDim;
            } else {
              w = Math.round((w * maxDim) / h);
              h = maxDim;
            }
          }
          var canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          var ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, w, h);
          canvas.toBlob(function (blob) {
            URL.revokeObjectURL(objUrl);
            if (!blob) { resolve(file); return; }
            var baseName = (file.name || 'artwork').replace(/\.[^.]+$/, '');
            var webpFile = new File([blob], baseName + '.webp', { type: 'image/webp' });
            resolve(webpFile);
          }, 'image/webp', 0.84);
        } catch (err) {
          URL.revokeObjectURL(objUrl);
          resolve(file);
        }
      };
      img.onerror = function () {
        URL.revokeObjectURL(objUrl);
        resolve(file);
      };
      img.src = objUrl;
    });
  }

  function promptCropImage(file) {
    var modal = $('#cropModal');
    var canvas = $('#cropCanvas');
    if (!modal || !canvas || !file || !file.type || file.type.indexOf('image/') !== 0 || file.type === 'image/svg+xml' || file.type === 'image/gif') {
      return compressImageToWebP(file);
    }

    return new Promise(function (resolve) {
      var objUrl = URL.createObjectURL(file);
      var img = new Image();
      img.onload = function () {
        var natW = img.naturalWidth || img.width;
        var natH = img.naturalHeight || img.height;
        var maxStageW = Math.min(760, Math.max(280, window.innerWidth - 72));
        var maxStageH = Math.min(480, Math.max(220, Math.round(window.innerHeight * 0.54)));
        var scale = Math.min(maxStageW / natW, maxStageH / natH, 1);
        var cw = Math.max(120, Math.round(natW * scale));
        var ch = Math.max(120, Math.round(natH * scale));
        canvas.width = cw;
        canvas.height = ch;

        var ctx = canvas.getContext('2d');
        var ratio = null; // null = free
        var box = {
          x: Math.round(cw * 0.075),
          y: Math.round(ch * 0.075),
          w: Math.round(cw * 0.85),
          h: Math.round(ch * 0.85)
        };

        if ($('#cropFileName')) $('#cropFileName').textContent = file.name + ' (' + natW + ' × ' + natH + ' px)';

        function clampBox(b) {
          var minSize = 28;
          b.w = Math.max(minSize, Math.min(cw, b.w));
          b.h = Math.max(minSize, Math.min(ch, b.h));
          b.x = Math.max(0, Math.min(cw - b.w, b.x));
          b.y = Math.max(0, Math.min(ch - b.h, b.y));
          return b;
        }

        function applyRatio(newRatio) {
          ratio = newRatio;
          if (!ratio) { draw(); return; }
          var cx = box.x + box.w / 2;
          var cy = box.y + box.h / 2;
          var w = cw * 0.82;
          var h = w / ratio;
          if (h > ch * 0.86) {
            h = ch * 0.86;
            w = h * ratio;
          }
          box = clampBox({ x: cx - w / 2, y: cy - h / 2, w: w, h: h });
          draw();
        }

        function updateDimLabel() {
          var outW = Math.max(1, Math.round((box.w / cw) * natW));
          var outH = Math.max(1, Math.round((box.h / ch) * natH));
          if ($('#cropDimInfo')) {
            $('#cropDimInfo').textContent = 'Selection: ' + outW + ' × ' + outH + ' px (Drag to move · Corners to resize)';
          }
        }

        function draw() {
          ctx.clearRect(0, 0, cw, ch);
          ctx.drawImage(img, 0, 0, cw, ch);

          // Dim outside crop
          ctx.fillStyle = 'rgba(0, 0, 0, 0.52)';
          ctx.fillRect(0, 0, cw, box.y);
          ctx.fillRect(0, box.y + box.h, cw, ch - (box.y + box.h));
          ctx.fillRect(0, box.y, box.x, box.h);
          ctx.fillRect(box.x + box.w, box.y, cw - (box.x + box.w), box.h);

          // Rule of thirds
          ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
          ctx.lineWidth = 1;
          ctx.beginPath();
          ctx.moveTo(box.x + box.w / 3, box.y);
          ctx.lineTo(box.x + box.w / 3, box.y + box.h);
          ctx.moveTo(box.x + (box.w * 2) / 3, box.y);
          ctx.lineTo(box.x + (box.w * 2) / 3, box.y + box.h);
          ctx.moveTo(box.x, box.y + box.h / 3);
          ctx.lineTo(box.x + box.w, box.y + box.h / 3);
          ctx.moveTo(box.x, box.y + (box.h * 2) / 3);
          ctx.lineTo(box.x + box.w, box.y + (box.h * 2) / 3);
          ctx.stroke();

          // Border
          ctx.strokeStyle = '#ffffff';
          ctx.lineWidth = 2;
          ctx.strokeRect(box.x, box.y, box.w, box.h);

          // Corner handles
          var hs = 10;
          ctx.fillStyle = '#ffffff';
          [
            [box.x, box.y],
            [box.x + box.w, box.y],
            [box.x, box.y + box.h],
            [box.x + box.w, box.y + box.h]
          ].forEach(function (pt) {
            ctx.fillRect(pt[0] - hs / 2, pt[1] - hs / 2, hs, hs);
          });
          updateDimLabel();
        }

        function getCanvasPos(ev) {
          var rect = canvas.getBoundingClientRect();
          return {
            x: ((ev.clientX - rect.left) / rect.width) * cw,
            y: ((ev.clientY - rect.top) / rect.height) * ch
          };
        }

        function hitHandle(px, py) {
          var pad = 16;
          if (Math.abs(px - box.x) <= pad && Math.abs(py - box.y) <= pad) return 'nw';
          if (Math.abs(px - (box.x + box.w)) <= pad && Math.abs(py - box.y) <= pad) return 'ne';
          if (Math.abs(px - box.x) <= pad && Math.abs(py - (box.y + box.h)) <= pad) return 'sw';
          if (Math.abs(px - (box.x + box.w)) <= pad && Math.abs(py - (box.y + box.h)) <= pad) return 'se';
          if (px >= box.x && px <= box.x + box.w && py >= box.y && py <= box.y + box.h) return 'move';
          return 'new';
        }

        var dragMode = null;
        var dragStart = null;
        var origBox = null;

        function onPointerDown(ev) {
          ev.preventDefault();
          var pos = getCanvasPos(ev);
          dragMode = hitHandle(pos.x, pos.y);
          dragStart = pos;
          origBox = Object.assign({}, box);
          if (canvas.setPointerCapture) {
            try { canvas.setPointerCapture(ev.pointerId); } catch (e) {}
          }
        }

        function onPointerMove(ev) {
          if (!dragMode) return;
          var pos = getCanvasPos(ev);
          var dx = pos.x - dragStart.x;
          var dy = pos.y - dragStart.y;
          var minS = 28;

          if (dragMode === 'move') {
            box = clampBox({ x: origBox.x + dx, y: origBox.y + dy, w: origBox.w, h: origBox.h });
          } else if (dragMode === 'new') {
            var nx = Math.min(dragStart.x, pos.x);
            var ny = Math.min(dragStart.y, pos.y);
            var nw = Math.max(minS, Math.abs(dx));
            var nh = ratio ? nw / ratio : Math.max(minS, Math.abs(dy));
            box = clampBox({ x: nx, y: ny, w: nw, h: nh });
          } else {
            var b = Object.assign({}, origBox);
            if (dragMode === 'se') {
              b.w = Math.max(minS, Math.min(cw - b.x, origBox.w + dx));
              b.h = ratio ? b.w / ratio : Math.max(minS, Math.min(ch - b.y, origBox.h + dy));
            } else if (dragMode === 'sw') {
              var newW = Math.max(minS, Math.min(origBox.x + origBox.w, origBox.w - dx));
              b.x = origBox.x + origBox.w - newW;
              b.w = newW;
              b.h = ratio ? b.w / ratio : Math.max(minS, Math.min(ch - b.y, origBox.h + dy));
            } else if (dragMode === 'ne') {
              b.w = Math.max(minS, Math.min(cw - b.x, origBox.w + dx));
              var newH = ratio ? b.w / ratio : Math.max(minS, Math.min(origBox.y + origBox.h, origBox.h - dy));
              b.y = origBox.y + origBox.h - newH;
              b.h = newH;
            } else if (dragMode === 'nw') {
              var nw2 = Math.max(minS, Math.min(origBox.x + origBox.w, origBox.w - dx));
              var nh2 = ratio ? nw2 / ratio : Math.max(minS, Math.min(origBox.y + origBox.h, origBox.h - dy));
              b.x = origBox.x + origBox.w - nw2;
              b.y = origBox.y + origBox.h - nh2;
              b.w = nw2;
              b.h = nh2;
            }
            if (b.y + b.h > ch) {
              b.h = ch - b.y;
              if (ratio) b.w = b.h * ratio;
            }
            if (b.x + b.w > cw) {
              b.w = cw - b.x;
              if (ratio) b.h = b.w / ratio;
            }
            box = clampBox(b);
          }
          draw();
        }

        function onPointerUp() { dragMode = null; }

        canvas.onpointerdown = onPointerDown;
        canvas.onpointermove = onPointerMove;
        canvas.onpointerup = onPointerUp;
        canvas.onpointercancel = onPointerUp;

        var ratioBtns = $$('#cropRatioBar .crop-ratio-btn');
        ratioBtns.forEach(function (btn) {
          btn.classList.toggle('active', btn.getAttribute('data-ratio') === 'free');
          btn.onclick = function () {
            ratioBtns.forEach(function (b) { b.classList.remove('active'); });
            btn.classList.add('active');
            var val = btn.getAttribute('data-ratio');
            applyRatio(val === 'free' ? null : parseFloat(val));
          };
        });

        function cleanup() {
          modal.style.display = 'none';
          canvas.onpointerdown = null;
          canvas.onpointermove = null;
          canvas.onpointerup = null;
          canvas.onpointercancel = null;
        }

        $('#cropCancelBtn').onclick = function () {
          cleanup();
          URL.revokeObjectURL(objUrl);
          resolve({ cancelled: true });
        };

        $('#cropSkipBtn').onclick = function () {
          cleanup();
          URL.revokeObjectURL(objUrl);
          compressImageToWebP(file).then(resolve);
        };

        $('#cropApplyBtn').onclick = function () {
          var sx = Math.max(0, Math.round((box.x / cw) * natW));
          var sy = Math.max(0, Math.round((box.y / ch) * natH));
          var sw = Math.max(1, Math.round((box.w / cw) * natW));
          var sh = Math.max(1, Math.round((box.h / ch) * natH));
          var maxDim = 1920;
          var outW = sw;
          var outH = sh;
          if (outW > maxDim || outH > maxDim) {
            if (outW >= outH) {
              outH = Math.round((outH * maxDim) / outW);
              outW = maxDim;
            } else {
              outW = Math.round((outW * maxDim) / outH);
              outH = maxDim;
            }
          }
          var outCanvas = document.createElement('canvas');
          outCanvas.width = outW;
          outCanvas.height = outH;
          outCanvas.getContext('2d').drawImage(img, sx, sy, sw, sh, 0, 0, outW, outH);
          outCanvas.toBlob(function (blob) {
            cleanup();
            URL.revokeObjectURL(objUrl);
            if (!blob) {
              compressImageToWebP(file).then(resolve);
              return;
            }
            var baseName = (file.name || 'artwork').replace(/\.[^.]+$/, '');
            resolve(new File([blob], baseName + '.webp', { type: 'image/webp' }));
          }, 'image/webp', 0.84);
        };

        modal.style.display = 'flex';
        draw();
      };
      img.onerror = function () {
        URL.revokeObjectURL(objUrl);
        compressImageToWebP(file).then(resolve);
      };
      img.src = objUrl;
    });
  }

  function uploadFile(file) {
    return promptCropImage(file).then(function (readyFile) {
      if (readyFile && readyFile.cancelled) return { cancelled: true };
      if (window.RivaniBackend && window.RivaniBackend.isSupabase()) {
        return window.RivaniBackend.uploadImage(readyFile);
      }
      return new Promise(function (resolve, reject) {
        var reader = new FileReader();
        reader.onload = function () {
          api('/api/upload', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              filename: readyFile.name,
              dataUrl: reader.result
            })
          }).then(resolve).catch(reject);
        };
        reader.onerror = function () { reject(new Error('Could not read file ' + readyFile.name)); };
        reader.readAsDataURL(readyFile);
      });
    });
  }

  function handleUploadFiles(fileList, onEachUploaded) {
    var files = Array.prototype.slice.call(fileList || []);
    if (!files.length) return;

    var prog = $('#uploadProgress');
    if (prog) {
      prog.style.display = 'block';
      prog.textContent = 'Uploading 0 of ' + files.length + ' image(s)...';
    }

    var completed = 0;
    // Upload sequentially in selected order so multi-file order stays deterministic
    var chain = Promise.resolve();
    files.forEach(function (file) {
      chain = chain.then(function () {
        return uploadFile(file).then(function (res) {
          if (res && res.cancelled) return;
          completed += 1;
          if (prog) {
            prog.textContent = 'Uploaded ' + completed + ' of ' + files.length + ': ' + file.name;
          }
          onEachUploaded(res.path);
        });
      });
    });

    chain
      .then(function () {
        if (completed > 0) showToast('Uploaded ' + completed + ' image(s) in order.');
        else showToast('Upload cancelled.');
      })
      .catch(function (err) {
        showToast(err.message, true);
      })
      .finally(function () {
        if (prog) {
          setTimeout(function () { prog.style.display = 'none'; }, 1600);
        }
      });
  }

  function computeDimensionsString() {
    var h = parseInt($('#fHeightCm').value, 10);
    var w = parseInt($('#fWidthCm').value, 10);
    if (h > 0 && w > 0) {
      var hIn = Math.round(h / 2.54);
      var wIn = Math.round(w / 2.54);
      return hIn + ' × ' + wIn + ' in (' + h + ' × ' + w + ' cm)';
    }
    return '';
  }

  function buildFramedSummary() {
    var explicit = $('#fFramedDescription').value.trim();
    if (explicit) return explicit;
    var parts = [
      getSelectFieldValue(getFieldConfig('fFrameColour')),
      getSelectFieldValue(getFieldConfig('fFrameMaterial')),
      getSelectFieldValue(getFieldConfig('fFrameType'))
    ].filter(function (v) { return v && v !== 'None' && v !== 'No decorative frame'; });
    return parts.join(' ');
  }

  function formatDisplayPrice(raw) {
    var val = (raw || '').trim();
    if (!val || /price on request/i.test(val)) return 'Price on Request';
    var digitsOnly = val.replace(/[^\d]/g, '');
    if (digitsOnly) {
      var num = parseInt(digitsOnly, 10);
      if (num > 0) return '₹' + num.toLocaleString('en-IN');
    }
    if (val.charAt(0) !== '₹') return '₹' + val;
    return val;
  }

  function updatePreview() {
    var img = state.views[0];
    var prevImg = $('#prevImg');
    var prevPlaceholder = $('#prevPlaceholder');
    if (img) {
      prevImg.src = formatImgUrl(img);
      prevImg.style.display = 'block';
      if (prevPlaceholder) prevPlaceholder.style.display = 'none';
    } else {
      prevImg.removeAttribute('src');
      prevImg.style.display = 'none';
      if (prevPlaceholder) prevPlaceholder.style.display = 'flex';
    }

    var cat = getSelectFieldValue(getFieldConfig('fCategory')) || 'CATEGORY';
    var medium = getSelectFieldValue(getFieldConfig('fMedium')) || 'Oil on canvas';
    var framing = buildFramedSummary() || 'Custom Archival Frame';

    $('#prevCat').textContent = cat.toUpperCase();
    $('#prevDims').textContent = $('#fDimensions').value.trim() || computeDimensionsString() || '';
    $('#prevTitle').textContent = $('#fTitle').value.trim() || 'Untitled Artwork';
    $('#prevSpecs').textContent = medium + ' · ' + framing;
    $('#prevPrice').textContent = formatDisplayPrice($('#fPrice').value);
  }

  function saveArtwork(overrideStatus) {
    var title = $('#fTitle').value.trim();
    if (!title) {
      showToast('Please enter an Artwork Title.', true);
      $('#fTitle').focus();
      return;
    }
    var category = getSelectFieldValue(getFieldConfig('fCategory'));
    if (!category) {
      showToast('Please choose or enter a Category.', true);
      return;
    }
    if (!state.views.length) {
      showToast('Please upload at least one artwork photo.', true);
      return;
    }

    var status = overrideStatus || $('#fStatus').value;
    var rawPrice = ($('#fPrice').value || '').trim();
    var finalPrice = 'Price on Request';
    if (rawPrice && !/price on request/i.test(rawPrice)) {
      finalPrice = formatDisplayPrice(rawPrice);
    }

    var payload = {
      title: title,
      artist: getSelectFieldValue(getFieldConfig('fArtist')) || 'Rivani Atelier',
      category: category,
      orientation: getSelectFieldValue(getFieldConfig('fOrientation')) || 'Portrait',
      status: status,
      is_ai_generated: $('#fIsAi') ? ($('#fIsAi').value === 'true') : false,
      collection_tier: $('#fCollectionTier') ? ($('#fCollectionTier').value || null) : null,
      medium: getSelectFieldValue(getFieldConfig('fMedium')) || 'Oil on canvas',
      support: getSelectFieldValue(getFieldConfig('fSupport')),
      price: finalPrice,
      height_cm: $('#fHeightCm').value.trim(),
      width_cm: $('#fWidthCm').value.trim(),
      panel_count: getPanelCountValue(),
      dimensions: $('#fDimensions').value.trim() || computeDimensionsString(),
      frame_type: getSelectFieldValue(getFieldConfig('fFrameType')),
      frame_material: getSelectFieldValue(getFieldConfig('fFrameMaterial')),
      frame_colour: getSelectFieldValue(getFieldConfig('fFrameColour')),
      frame_finish: getSelectFieldValue(getFieldConfig('fFrameFinish')),
      mount_liner: getSelectFieldValue(getFieldConfig('fMountLiner')) || 'None',
      framed_dimensions: $('#fFramedDimensions').value.trim(),
      framed_description: buildFramedSummary(),
      description: $('#fDescription').value.trim(),
      notes: $('#fNotes').value.trim(),
      image: state.views[0],
      primary_image: state.views[0],
      views: state.views,
      muse: {
        enabled: $('#fMuseEnabled').checked,
        image: $('#fMuseImage').value || state.views[0]
      }
    };

    var isEdit = state.editingId !== null;
    var url = isEdit ? '/api/artworks/' + state.editingId : '/api/artworks';
    var method = isEdit ? 'PUT' : 'POST';

    $('#savePublishBtn').disabled = true;
    $('#saveDraftBtn').disabled = true;

    api(url, {
      method: method,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    }).then(function (data) {
      state.artworks = data.artworks || state.artworks;
      state.muse = data.muse || state.muse;
      return api('/api/meta').then(function (meta) {
        state.meta = meta || state.meta;
        populateAllDropdowns();
        updateNavBadges();
        renderCollection();
        renderMuseAdmin();
        renderCategories();
        renderRecentList();
        populateMuseArtworkSelect();
        if (!isEdit && data.artwork) {
          openEditor(data.artwork.id);
        } else if (data.artwork) {
          openEditor(data.artwork.id);
        }
        showToast(isEdit ? 'Artwork posting updated.' : 'New artwork posted to catalogue.');
      });
    }).catch(function (err) {
      showToast(err.message, true);
    }).finally(function () {
      $('#savePublishBtn').disabled = false;
      $('#saveDraftBtn').disabled = false;
    });
  }

  function deleteArtwork(id) {
    var art = state.artworks.find(function (a) { return a.id === id; });
    if (!art) return;
    if (!window.confirm('Move "' + art.title + '" (#' + id + ') to the Recycle Bin?\n\nOnly the Master Admin can permanently delete items from the Recycle Bin.')) return;

    api('/api/artworks/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: 'deleted' })
    }).then(function (data) {
      state.artworks = sortArtworksByOrder(data.artworks || state.artworks);
      updateNavBadges();
      renderCollection();
      renderRecycleBin();
      renderCategories();
      renderRecentList();
      if (state.editingId === id) {
        resetEditor();
        switchTab('collection');
      }
      showToast('Moved "' + art.title + '" to Recycle Bin.');
    }).catch(function (err) {
      showToast(err.message, true);
    });
  }

  function restoreArtwork(id, targetStatus) {
    var art = state.artworks.find(function (a) { return a.id === id; });
    if (!art) return;
    api('/api/artworks/' + id, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status: targetStatus || 'draft' })
    }).then(function (data) {
      state.artworks = sortArtworksByOrder(data.artworks || state.artworks);
      updateNavBadges();
      renderCollection();
      renderRecycleBin();
      renderCategories();
      renderRecentList();
      showToast('Restored "' + art.title + '" as ' + (targetStatus || 'draft') + '.');
    }).catch(function (err) {
      showToast(err.message, true);
    });
  }

  function permanentlyDeleteArtwork(id) {
    if (state.currentUserRole !== 'master_admin') {
      showToast('Only the Master Admin can permanently delete from the Recycle Bin.', true);
      return;
    }
    var art = state.artworks.find(function (a) { return a.id === id; });
    if (!art) return;
    if (!window.confirm('PERMANENTLY DELETE "' + art.title + '" (#' + id + ')?\n\nThis cannot be undone.')) return;

    api('/api/artworks/' + id, { method: 'DELETE' })
      .then(function (data) {
        state.artworks = sortArtworksByOrder(data.artworks || []);
        updateNavBadges();
        renderCollection();
        renderRecycleBin();
        renderCategories();
        renderRecentList();
        showToast('Permanently deleted "' + art.title + '".');
      }).catch(function (err) {
        showToast(err.message, true);
      });
  }

  function renderRecycleBin() {
    var grid = $('#recycleGrid');
    if (!grid) return;
    var deletedList = state.artworks.filter(function (a) {
      return (a.status || '').toLowerCase() === 'deleted';
    });
    if (!deletedList.length) {
      grid.innerHTML = '<div class="card" style="grid-column:1/-1;text-align:center;">Recycle Bin is empty.</div>';
      return;
    }
    var isMaster = state.currentUserRole === 'master_admin';
    grid.innerHTML = deletedList.map(function (a) {
      return [
        '<article class="col-card">',
        '  <div class="col-card-img">',
        '    <img loading="lazy" src="' + escapeHtml(formatImgUrl(a.image)) + '" alt="' + escapeHtml(a.title) + '" />',
        '    <span class="status-pill draft">Recycle Bin</span>',
        '    <span class="id-pill">ID #' + a.id + '</span>',
        '  </div>',
        '  <div class="col-card-body">',
        '    <div class="col-card-cat">' + escapeHtml(a.category) + '</div>',
        '    <h3 class="col-card-title">' + escapeHtml(a.title) + '</h3>',
        '    <div class="col-card-sub">' + escapeHtml(a.artist || '') + ' · <strong>' + escapeHtml(a.price || '') + '</strong></div>',
        '    <div class="col-card-actions" style="flex-wrap:wrap;">',
        '      <button type="button" class="btn btn-dark btn-sm" data-restore-draft="' + a.id + '">Restore as Draft</button>',
        '      <button type="button" class="btn btn-green btn-sm" data-restore-pub="' + a.id + '">Restore &amp; Publish</button>',
        (isMaster ? '<button type="button" class="btn btn-danger btn-sm" data-perm-delete="' + a.id + '">Delete Forever</button>' : ''),
        '    </div>',
        '  </div>',
        '</article>'
      ].join('\n');
    }).join('');

    $$('[data-restore-draft]').forEach(function (b) {
      b.onclick = function () { restoreArtwork(+b.getAttribute('data-restore-draft'), 'draft'); };
    });
    $$('[data-restore-pub]').forEach(function (b) {
      b.onclick = function () { restoreArtwork(+b.getAttribute('data-restore-pub'), 'published'); };
    });
    $$('[data-perm-delete]').forEach(function (b) {
      b.onclick = function () { permanentlyDeleteArtwork(+b.getAttribute('data-perm-delete')); };
    });
  }

  function renderRecentList() {
    var container = $('#recentList');
    var recent = state.artworks.slice(0, 6);
    container.innerHTML = recent.map(function (a) {
      return [
        '<div class="recent-item" data-recent-id="' + a.id + '">',
        '  <img src="' + escapeHtml(formatImgUrl(a.image)) + '" alt="" />',
        '  <div class="recent-item-info">',
        '    <strong>' + escapeHtml(a.title) + '</strong>',
        '    <span>#' + a.id + ' · ' + escapeHtml(a.price || '') + '</span>',
        '  </div>',
        '</div>'
      ].join('');
    }).join('');

    $$('[data-recent-id]').forEach(function (el) {
      el.onclick = function () {
        openEditor(+el.getAttribute('data-recent-id'));
      };
    });
  }

  // ---------- MUSE HOMES TAB ----------
  function populateMuseArtworkSelect() {
    var sel = $('#museLinkArtwork');
    if (!sel) return;
    sel.innerHTML = state.artworks.map(function (a) {
      return '<option value="' + a.id + '">#' + a.id + ' — ' + escapeHtml(a.title) + '</option>';
    }).join('');
  }

  function renderMuseAdmin() {
    var grid = $('#museAdminGrid');
    if (!state.muse.length) {
      grid.innerHTML = '<div class="card">No Muse entries yet.</div>';
      return;
    }

    grid.innerHTML = state.muse.map(function (item, idx) {
      var artOptions = state.artworks.map(function (a) {
        return '<option value="' + a.id + '" ' + (Number(a.id) === Number(item.artworkId) ? 'selected' : '') + '>#' + a.id + ' — ' + escapeHtml(a.title) + '</option>';
      }).join('');

      return [
        '<div class="muse-admin-card">',
        '  <img loading="lazy" src="' + escapeHtml(formatImgUrl(item.image)) + '" alt="' + escapeHtml(item.title) + '" />',
        '  <div class="muse-admin-body">',
        '    <select class="input" data-muse-link="' + idx + '">' + artOptions + '</select>',
        '    <div class="view-btn-row">',
        (idx > 0 ? '<button type="button" data-muse-move="' + idx + ':-1">← Move</button>' : ''),
        (idx < state.muse.length - 1 ? '<button type="button" data-muse-move="' + idx + ':1">Move →</button>' : ''),
        '      <button type="button" data-muse-remove="' + idx + '">Remove</button>',
        '    </div>',
        '  </div>',
        '</div>'
      ].join('\n');
    }).join('');

    $$('[data-muse-link]').forEach(function (sel) {
      sel.onchange = function () {
        var idx = +sel.getAttribute('data-muse-link');
        var aid = +sel.value;
        var art = state.artworks.find(function (a) { return a.id === aid; });
        if (art) {
          state.muse[idx].artworkId = art.id;
          state.muse[idx].title = art.title;
        }
      };
    });

    $$('[data-muse-move]').forEach(function (btn) {
      btn.onclick = function () {
        var parts = btn.getAttribute('data-muse-move').split(':');
        var idx = +parts[0];
        var next = idx + (+parts[1]);
        if (next < 0 || next >= state.muse.length) return;
        var tmp = state.muse[idx];
        state.muse[idx] = state.muse[next];
        state.muse[next] = tmp;
        renderMuseAdmin();
      };
    });

    $$('[data-muse-remove]').forEach(function (btn) {
      btn.onclick = function () {
        var idx = +btn.getAttribute('data-muse-remove');
        state.muse.splice(idx, 1);
        updateNavBadges();
        renderMuseAdmin();
      };
    });
  }

  function saveMuseOrder() {
    api('/api/muse', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ muse: state.muse })
    }).then(function (data) {
      state.muse = data.muse || [];
      updateNavBadges();
      renderMuseAdmin();
      showToast('Muse gallery saved.');
    }).catch(function (err) {
      showToast(err.message, true);
    });
  }

  // ---------- CATEGORIES TAB ----------
  function renderCategories() {
    var container = $('#categoriesView');
    container.innerHTML = FILTER_BUCKETS.map(function (bucket) {
      var matching = state.artworks.filter(function (a) { return matchCategoryFilter(a.category, bucket); });
      var tags = {};
      matching.forEach(function (a) {
        tags[a.category] = (tags[a.category] || 0) + 1;
      });
      var tagHtml = Object.keys(tags).map(function (tag) {
        return '<button type="button" class="cat-tag" data-jump-cat="' + escapeHtml(tag) + '">' + escapeHtml(tag) + ' (' + tags[tag] + ')</button>';
      }).join('');

      return [
        '<div class="cat-bucket-card">',
        '  <p class="eyebrow">FILTER TAB</p>',
        '  <h3>' + escapeHtml(bucket) + ' (' + matching.length + ')</h3>',
        '  <div class="cat-tag-list">' + (tagHtml || '<span class="hint">No works yet</span>') + '</div>',
        '</div>'
      ].join('\n');
    }).join('');

    $$('[data-jump-cat]').forEach(function (btn) {
      btn.onclick = function () {
        var cat = btn.getAttribute('data-jump-cat');
        $('#colCategoryFilter').value = 'All';
        $('#colSearch').value = cat;
        renderCollection();
        switchTab('collection');
      };
    });
  }

  // ---------- INQUIRIES TAB ----------
  function renderInquiries() {
    var list = $('#inquiriesList');
    if (!state.inquiries.length) {
      list.innerHTML = '<div class="card">No acquisition inquiries recorded locally yet. Submissions from the website forms will appear here automatically.</div>';
      return;
    }

    list.innerHTML = state.inquiries.map(function (inq) {
      var works = (inq.works || []).map(function (w) { return w.title; }).join(', ');
      var statuses = ['New', 'Contacted', 'Viewing Scheduled', 'Acquired'];
      var opts = statuses.map(function (s) {
        return '<option value="' + s + '" ' + (inq.status === s ? 'selected' : '') + '>' + s + '</option>';
      }).join('');

      return [
        '<div class="inquiry-row-card">',
        '  <div>',
        '    <h3>' + escapeHtml(inq.name) + '</h3>',
        '    <div class="inquiry-meta">' + escapeHtml(inq.phone) + (inq.email ? ' · ' + escapeHtml(inq.email) : '') + (inq.city ? ' · ' + escapeHtml(inq.city) : '') + ' · ' + escapeHtml(inq.created_at || '') + '</div>',
        (works ? '<div class="inquiry-meta"><strong>Works:</strong> ' + escapeHtml(works) + '</div>' : ''),
        '    <p class="inquiry-msg">' + escapeHtml(inq.message) + '</p>',
        '  </div>',
        '  <div>',
        '    <select class="input" data-inq-status="' + escapeHtml(inq.id) + '">' + opts + '</select>',
        '  </div>',
        '</div>'
      ].join('\n');
    }).join('');

    $$('[data-inq-status]').forEach(function (sel) {
      sel.onchange = function () {
        var id = sel.getAttribute('data-inq-status');
        api('/api/inquiries/' + encodeURIComponent(id), {
          method: 'PATCH',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ status: sel.value })
        }).then(function () {
          showToast('Inquiry status updated.');
        }).catch(function (err) {
          showToast(err.message, true);
        });
      };
    });
  }

  // ---------- WIRING ----------
  function init() {
    $$('.nav-item').forEach(function (btn) {
      btn.onclick = function () {
        var tab = btn.getAttribute('data-tab');
        if (tab === 'editor' && btn.id === 'navNewArtwork') {
          resetEditor();
        }
        switchTab(tab);
      };
    });

    $('#topAddBtn').onclick = function () {
      resetEditor();
      switchTab('editor');
    };
    $('#editorBackBtn').onclick = function () { switchTab('collection'); };
    $('#resetEditorBtn').onclick = resetEditor;
    $('#editorDeleteBtn').onclick = function () {
      if (state.editingId !== null) deleteArtwork(state.editingId);
    };

    $('#colSearch').addEventListener('input', renderCollection);
    if ($('#colArtistFilter')) $('#colArtistFilter').addEventListener('change', renderCollection);
    $('#colCategoryFilter').addEventListener('change', renderCollection);
    $('#colStatusFilter').addEventListener('change', renderCollection);
    if ($('#colAiFilter')) $('#colAiFilter').addEventListener('change', renderCollection);
    if ($('#colTierFilter')) $('#colTierFilter').addEventListener('change', renderCollection);
    if ($('#colSortFilter')) $('#colSortFilter').addEventListener('change', renderCollection);

    if ($('#artistEnableAllBtn')) {
      $('#artistEnableAllBtn').onclick = function () {
        var artistName = $('#colArtistFilter') ? $('#colArtistFilter').value : 'all';
        if (artistName !== 'all') bulkUpdateArtistStatus(artistName, 'published');
      };
    }
    if ($('#artistDisableAllBtn')) {
      $('#artistDisableAllBtn').onclick = function () {
        var artistName = $('#colArtistFilter') ? $('#colArtistFilter').value : 'all';
        if (artistName !== 'all') bulkUpdateArtistStatus(artistName, 'hidden');
      };
    }
    if ($('#artistBulkPriceMode')) {
      $('#artistBulkPriceMode').onchange = function () {
        var mode = $('#artistBulkPriceMode').value;
        var inp = $('#artistBulkPriceValue');
        if (!inp) return;
        if (mode === 'por') {
          inp.style.display = 'none';
        } else {
          inp.style.display = '';
          inp.placeholder = mode === 'flat' ? 'e.g. 45000' : 'e.g. 10 or -15';
        }
      };
    }
    if ($('#artistApplyPriceBtn')) {
      $('#artistApplyPriceBtn').onclick = function () {
        var artistName = $('#colArtistFilter') ? $('#colArtistFilter').value : 'all';
        if (artistName === 'all') return;
        var mode = $('#artistBulkPriceMode') ? $('#artistBulkPriceMode').value : 'percent';
        var val = $('#artistBulkPriceValue') ? $('#artistBulkPriceValue').value : '';
        bulkUpdateArtistPrice(artistName, mode, val);
      };
    }

    if ($('#toggleHideAiBtn')) {
      $('#toggleHideAiBtn').onclick = function () {
        updateSiteSetting({ hide_ai_artworks: !state.settings.hide_ai_artworks });
      };
    }
    if ($('#toggleHidePricesBtn')) {
      $('#toggleHidePricesBtn').onclick = function () {
        updateSiteSetting({ hide_all_prices: !state.settings.hide_all_prices });
      };
    }
    if ($('#saveCatalogOrderBtn')) {
      $('#saveCatalogOrderBtn').onclick = saveCatalogOrder;
    }
    if ($('#optimizeImagesBtn')) {
      $('#optimizeImagesBtn').onclick = optimizeExistingImages;
    }
    if ($('#syncOpenCallBtn')) {
      $('#syncOpenCallBtn').onclick = function () { syncOpenCallDrafts(false); };
    }

    // Wire all Select + Custom fields uniformly
    SELECT_FIELDS.forEach(function (cfg) {
      var sel = $('#' + cfg.id);
      var custom = $('#' + cfg.customId);
      if (sel) {
        sel.addEventListener('change', function () {
          syncCustomVisibility(sel, custom);
          if (sel.value === '__custom__' && custom) custom.focus();
          updatePreview();
        });
      }
      if (custom) {
        custom.addEventListener('input', updatePreview);
      }
    });

    var panelSel = $('#fPanelCount');
    var panelCustom = $('#fPanelCountCustom');
    if (panelSel) {
      panelSel.addEventListener('change', function () {
        syncCustomVisibility(panelSel, panelCustom);
        if (panelSel.value === '__custom__' && panelCustom) panelCustom.focus();
      });
    }

    // Multiple image uploads (file picker + clickable/droppable dropzone)
    $('#imageFileInput').addEventListener('change', function (e) {
      handleUploadFiles(e.target.files, function (path) {
        state.views.push(path);
        renderViews();
        refreshMuseImageOptions();
        updatePreview();
      });
      e.target.value = '';
    });

    var dz = $('#dropZone');
    dz.addEventListener('click', function () {
      $('#imageFileInput').click();
    });
    dz.addEventListener('keydown', function (e) {
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        $('#imageFileInput').click();
      }
    });
    dz.addEventListener('dragover', function (e) {
      if (state.dragIndex !== null) return;
      e.preventDefault();
      dz.classList.add('dragover');
    });
    dz.addEventListener('dragleave', function () { dz.classList.remove('dragover'); });
    dz.addEventListener('drop', function (e) {
      if (state.dragIndex !== null) return;
      e.preventDefault();
      dz.classList.remove('dragover');
      handleUploadFiles(e.dataTransfer.files, function (path) {
        state.views.push(path);
        renderViews();
        refreshMuseImageOptions();
        updatePreview();
      });
    });

    if ($('#fMuseEnabled')) {
      $('#fMuseEnabled').addEventListener('change', function (e) {
        if ($('#museImageSelectWrap')) $('#museImageSelectWrap').style.display = e.target.checked ? 'block' : 'none';
        refreshMuseImageOptions();
      });
    }

    if ($('#museFileInput')) {
      $('#museFileInput').addEventListener('change', function (e) {
        handleUploadFiles(e.target.files, function (path) {
          if (state.views.indexOf(path) === -1) state.views.push(path);
          renderViews();
          refreshMuseImageOptions(path);
          updatePreview();
        });
        e.target.value = '';
      });
    }

    $('#porToggleBtn').onclick = function () {
      $('#fPrice').value = 'Price on Request';
      updatePreview();
    };

    $('#autoDescBtn').onclick = function () {
      var title = $('#fTitle').value.trim() || 'This artwork';
      var cat = (getSelectFieldValue(getFieldConfig('fCategory')) || 'fine art').toLowerCase();
      var med = (getSelectFieldValue(getFieldConfig('fMedium')) || 'mixed media on canvas').toLowerCase();
      var frame = buildFramedSummary();
      var sentence = title + ' is an original ' + cat + ' work executed in ' + med + '.' +
        (frame ? ' Presented in a ' + frame.toLowerCase() + '.' : '');
      $('#fDescription').value = sentence;
    };

    ['#fHeightCm', '#fWidthCm'].forEach(function (sel) {
      $(sel).addEventListener('input', function () {
        var computed = computeDimensionsString();
        if (computed) $('#fDimensions').value = computed;
        updatePreview();
      });
    });

    ['#fTitle', '#fPrice', '#fDimensions', '#fFramedDescription'].forEach(function (sel) {
      $(sel).addEventListener('input', updatePreview);
    });

    $('#artworkForm').addEventListener('submit', function (e) {
      e.preventDefault();
      saveArtwork(null);
    });
    $('#saveDraftBtn').onclick = function () { saveArtwork('draft'); };

    if ($('#museStandaloneFile')) {
      $('#museStandaloneFile').addEventListener('change', function (e) {
        handleUploadFiles(e.target.files, function (path) {
          if ($('#museNewImage')) $('#museNewImage').value = path;
        });
        e.target.value = '';
      });
    }

    if ($('#addMuseEntryBtn')) {
      $('#addMuseEntryBtn').onclick = function () {
        var aid = +$('#museLinkArtwork').value;
        var img = $('#museNewImage').value.trim();
        if (!aid || !img) {
          showToast('Select an artwork and upload/enter an interior image.', true);
          return;
        }
        api('/api/muse', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ artworkId: aid, image: img })
        }).then(function (data) {
          state.muse = data.muse || [];
          $('#museNewImage').value = '';
          updateNavBadges();
          renderMuseAdmin();
          showToast('Added to Muse Series.');
        }).catch(function (err) {
          showToast(err.message, true);
        });
      };
    }

    if ($('#saveMuseOrderBtn')) {
      $('#saveMuseOrderBtn').onclick = saveMuseOrder;
    }

    // Base history guard so browser Back navigates admin tabs instead of exiting to the main site
    var initialHashTab = (window.location.hash || '').replace(/^#/, '');
    var validTab = (initialHashTab && $('#tab-' + initialHashTab)) ? initialHashTab : 'dashboard';
    state.currentTab = validTab;
    if (validTab !== 'dashboard') switchTab(validTab, true);
    if (window.history && window.history.replaceState && window.history.pushState) {
      window.history.replaceState({ rivaniAdminGuard: true, rivaniAdminTab: 'dashboard' }, '', '#dashboard');
      window.history.pushState({ rivaniAdminTab: validTab }, '', '#' + validTab);
      window.addEventListener('popstate', function (e) {
        if (e.state && e.state.rivaniAdminGuard) {
          switchTab('dashboard', true);
          window.history.pushState({ rivaniAdminTab: 'dashboard' }, '', '#dashboard');
          return;
        }
        var target = (e.state && e.state.rivaniAdminTab) || (window.location.hash || '').replace(/^#/, '') || 'dashboard';
        if ($('#tab-' + target)) {
          switchTab(target, true);
        } else {
          switchTab('dashboard', true);
        }
      });
    }

    var artFormEl = $('#artworkForm');
    if (artFormEl) {
      artFormEl.addEventListener('input', function () { state.hasUnsavedChanges = true; });
      artFormEl.addEventListener('change', function () { state.hasUnsavedChanges = true; });
    }
    window.addEventListener('beforeunload', function (e) {
      if (state.hasUnsavedChanges) {
        e.preventDefault();
        e.returnValue = '';
      }
    });

    // Check Supabase authentication & setup status
    setupAuthAndBackend();
  }

  function evaluatePasswordStrength(pw) {
    if (!pw) return { ok: true, msg: 'Leave blank to keep existing password.' };
    var checks = [
      pw.length >= 12,
      /[A-Z]/.test(pw),
      /[a-z]/.test(pw),
      /[0-9]/.test(pw),
      /[^A-Za-z0-9]/.test(pw)
    ];
    var score = checks.filter(Boolean).length;
    if (score === 5) return { ok: true, msg: 'Strong password ✓ (12+ chars, upper, lower, digit, symbol)' };
    return { ok: false, msg: 'Weak (' + score + '/5): Needs 12+ chars, uppercase, lowercase, number, and symbol.' };
  }

  function generateStrongPassword() {
    var upper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
    var lower = 'abcdefghijkmnopqrstuvwxyz';
    var nums = '23456789';
    var syms = '!@#$%^&*-_+=';
    var all = upper + lower + nums + syms;
    var chars = [
      upper[Math.floor(Math.random() * upper.length)],
      lower[Math.floor(Math.random() * lower.length)],
      nums[Math.floor(Math.random() * nums.length)],
      syms[Math.floor(Math.random() * syms.length)]
    ];
    for (var i = 0; i < 12; i++) {
      chars.push(all[Math.floor(Math.random() * all.length)]);
    }
    return chars.sort(function () { return Math.random() - 0.5; }).join('');
  }

  function loadAdminUsers() {
    var sb = window.RivaniBackend && window.RivaniBackend.getClient();
    if (!sb) return;
    sb.from('admin_users').select('*').order('created_at', { ascending: true }).then(function (res) {
      if (res.error) return;
      state.adminUsers = res.data || [];
      renderAdminUsers();
    });
  }

  function renderAdminUsers() {
    var tbody = $('#adminUsersBody');
    if (!tbody) return;
    if (!state.adminUsers.length) {
      tbody.innerHTML = '<tr><td colspan="5" style="text-align:center;padding:18px;">Run <strong>supabase-admin-auth.sql</strong> in Supabase to manage private admin accounts.</td></tr>';
      return;
    }
    tbody.innerHTML = state.adminUsers.map(function (u) {
      var isSelf = state.currentUserEmail && u.email.toLowerCase() === state.currentUserEmail.toLowerCase();
      return [
        '<tr>',
        '  <td><strong>' + escapeHtml(u.email) + '</strong></td>',
        '  <td>' + escapeHtml(u.display_name || '—') + '</td>',
        '  <td>' + (u.role === 'master_admin' ? 'Master Admin' : 'Curator') + '</td>',
        '  <td>' + (u.active ? '<span style="color:var(--green);font-weight:600;">Active</span>' : '<span style="color:#c93b2b;">Disabled</span>') + '</td>',
        '  <td>',
        (!isSelf ? '<button type="button" class="btn btn-outline btn-sm" data-toggle-admin="' + escapeHtml(u.email) + '" data-next-active="' + (!u.active) + '">' + (u.active ? 'Disable' : 'Enable') + '</button>' : '<span class="hint">Current User</span>'),
        '  </td>',
        '</tr>'
      ].join('');
    }).join('');

    $$('[data-toggle-admin]').forEach(function (btn) {
      btn.onclick = function () {
        var email = btn.getAttribute('data-toggle-admin');
        var nextActive = btn.getAttribute('data-next-active') === 'true';
        window.RivaniBackend.manageAdminUser({ action: 'toggle_active', email: email, active: nextActive })
          .then(function () {
            showToast('Updated access for ' + email);
            loadAdminUsers();
          })
          .catch(function (err) { showToast(err.message, true); });
      };
    });
  }

  function setupAuthAndBackend() {
    var isCloud = window.RivaniBackend && window.RivaniBackend.isSupabase();
    var statusPill = $('#backendStatusPill');
    var statusText = $('#backendStatusText');
    var userPill = $('#adminUserPill');
    var userEmail = $('#adminUserEmail');
    var authModal = $('#authModal');
    var authForm = $('#authForm');
    var authOtpForm = $('#authOtpForm');
    var authError = $('#authError');
    var authOtpError = $('#authOtpError');
    var authBypassBtn = $('#authBypassLocalBtn');
    var logoutBtn = $('#adminLogoutBtn');

    if (!isCloud) {
      if (statusPill) statusPill.className = 'backend-indicator local';
      if (statusText) statusText.textContent = 'LOCAL DEV MODE (NO LOGIN)';
      if ($('#navUsers')) $('#navUsers').style.display = 'none';
      loadAll();
      return;
    }

    if (statusPill) statusPill.className = 'backend-indicator cloud';
    if (statusText) statusText.textContent = 'SUPABASE CLOUD';

    function completeAuthenticatedEntry(email) {
      window.RivaniBackend.getAdminProfile(email).then(function (profile) {
        if (!profile || !profile.active) {
          window.RivaniBackend.signOut();
          if (authModal) authModal.style.display = 'flex';
          if (authError) {
            authError.textContent = 'Access denied: ' + email + ' is not an authorized active admin.';
            authError.style.display = 'block';
          }
          return;
        }
        state.currentUserEmail = email;
        state.currentUserRole = profile.role || 'curator';
        if ($('#navUsers')) {
          $('#navUsers').style.display = (state.currentUserRole === 'master_admin') ? 'flex' : 'none';
        }
        if (authModal) authModal.style.display = 'none';
        if (userPill) userPill.style.display = 'inline-flex';
        if (userEmail) userEmail.textContent = email + ' (' + (state.currentUserRole === 'master_admin' ? 'Master' : 'Curator') + ')';
        loadAll();
      }).catch(function (err) {
        showToast('Could not verify admin role: ' + err.message, true);
      });
    }

    var otpVerifiedKey = 'rivaniOtpVerified_' + SITE_SECTION;

    // Seamless SSO handoff when switching between Rivani Main <-> New Voices Admin
    function consumeSsoHash() {
      var hash = window.location.hash || '';
      if (hash.indexOf('sso_at=') === -1) return Promise.resolve(false);
      var params = new URLSearchParams(hash.replace(/^#/, ''));
      var at = params.get('sso_at');
      var rt = params.get('sso_rt');
      if (window.history && window.history.replaceState) {
        window.history.replaceState(null, '', window.location.pathname + window.location.search);
      }
      var sb = window.RivaniBackend.getClient();
      if (!sb || !at || !rt) return Promise.resolve(false);
      return sb.auth.setSession({ access_token: at, refresh_token: rt }).then(function (res) {
        if (res && res.data && res.data.session) {
          try { sessionStorage.setItem(otpVerifiedKey, '1'); } catch (e) {}
          return true;
        }
        return false;
      }).catch(function () { return false; });
    }

    // Wire switcher buttons to carry active session across subdomains
    $$('.switcher-btn').forEach(function (link) {
      if (link.classList.contains('active')) return;
      link.addEventListener('click', function (e) {
        var sb = window.RivaniBackend.getClient();
        if (!sb) return;
        e.preventDefault();
        var targetHref = link.getAttribute('href');
        sb.auth.getSession().then(function (res) {
          var sess = res && res.data && res.data.session;
          if (sess && sess.access_token && sess.refresh_token) {
            var sep = targetHref.indexOf('#') !== -1 ? '&' : '#';
            window.location.href = targetHref + sep + 'sso_at=' + encodeURIComponent(sess.access_token) + '&sso_rt=' + encodeURIComponent(sess.refresh_token);
          } else {
            window.location.href = targetHref;
          }
        }).catch(function () {
          window.location.href = targetHref;
        });
      });
    });

    consumeSsoHash().then(function () {
      return window.RivaniBackend.getSession();
    }).then(function (session) {
      var otpOk = false;
      try { otpOk = sessionStorage.getItem(otpVerifiedKey) === '1'; } catch (e) {}
      if (session && session.user && otpOk) {
        completeAuthenticatedEntry(session.user.email);
      } else {
        if (authModal) authModal.style.display = 'flex';
        var isLocalHost = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1';
        if (authBypassBtn && isLocalHost) {
          authBypassBtn.style.display = 'block';
          authBypassBtn.onclick = function () {
            window.localStorage.removeItem('rivani_force_supabase');
            location.href = location.pathname;
          };
        } else if (authBypassBtn) {
          authBypassBtn.style.display = 'none';
        }
      }
    });

    if (authForm) {
      authForm.onsubmit = function (e) {
        e.preventDefault();
        var email = $('#authEmail').value.trim().toLowerCase();
        var pass = $('#authPassword').value;
        var btn = $('#authSubmitBtn');
        btn.disabled = true;
        btn.textContent = 'Verifying Password & Sending OTP...';
        if (authError) authError.style.display = 'none';

        window.RivaniBackend.signIn(email, pass).then(function (res) {
          if (res.error) throw res.error;
          return window.RivaniBackend.getAdminProfile(email).then(function (profile) {
            if (!profile || !profile.active) {
              return window.RivaniBackend.signOut().then(function () {
                throw new Error('This email is not authorized for Rivani Admin access.');
              });
            }
            return window.RivaniBackend.sendOtp(email).then(function (otpRes) {
              if (otpRes.error) throw otpRes.error;
              state.pendingOtpEmail = email;
              authForm.style.display = 'none';
              if (authOtpForm) authOtpForm.style.display = 'block';
              if ($('#authSubtitle')) $('#authSubtitle').textContent = 'We sent a 6-digit OTP code to ' + email + '. Enter it below to complete sign-in.';
            });
          });
        }).catch(function (err) {
          if (authError) {
            authError.textContent = err.message || 'Login failed. Please check credentials.';
            authError.style.display = 'block';
          }
        }).finally(function () {
          btn.disabled = false;
          btn.textContent = 'Verify Password & Send OTP';
        });
      };
    }

    if (authOtpForm) {
      authOtpForm.onsubmit = function (e) {
        e.preventDefault();
        var code = ($('#authOtpCode').value || '').trim();
        var email = state.pendingOtpEmail || $('#authEmail').value.trim().toLowerCase();
        var btn = $('#authOtpSubmitBtn');
        btn.disabled = true;
        btn.textContent = 'Verifying OTP...';
        if (authOtpError) authOtpError.style.display = 'none';

        window.RivaniBackend.verifyOtp(email, code).then(function (res) {
          if (res.error) throw res.error;
          try { sessionStorage.setItem(otpVerifiedKey, '1'); } catch (err) {}
          showToast('Welcome back, ' + email);
          completeAuthenticatedEntry(email);
        }).catch(function (err) {
          if (authOtpError) {
            authOtpError.textContent = err.message || 'Invalid or expired OTP code.';
            authOtpError.style.display = 'block';
          }
        }).finally(function () {
          btn.disabled = false;
          btn.textContent = 'Verify OTP & Enter Studio';
        });
      };
    }

    if ($('#authResendOtpBtn')) {
      $('#authResendOtpBtn').onclick = function () {
        var email = state.pendingOtpEmail || $('#authEmail').value.trim().toLowerCase();
        if (!email) return;
        window.RivaniBackend.sendOtp(email).then(function (r) {
          if (r.error) throw r.error;
          showToast('New OTP sent to ' + email);
        }).catch(function (err) { showToast(err.message, true); });
      };
    }

    if ($('#authBackToPassBtn')) {
      $('#authBackToPassBtn').onclick = function () {
        if (authOtpForm) authOtpForm.style.display = 'none';
        if (authForm) authForm.style.display = 'block';
      };
    }

    if ($('#uGenPassBtn')) {
      $('#uGenPassBtn').onclick = function () {
        var pw = generateStrongPassword();
        $('#uPassword').value = pw;
        var st = evaluatePasswordStrength(pw);
        if ($('#uPassStrength')) $('#uPassStrength').textContent = st.msg;
      };
    }

    if ($('#uPassword')) {
      $('#uPassword').addEventListener('input', function () {
        var st = evaluatePasswordStrength($('#uPassword').value);
        if ($('#uPassStrength')) {
          $('#uPassStrength').textContent = st.msg;
          $('#uPassStrength').style.color = st.ok ? 'var(--green)' : '#c93b2b';
        }
      });
    }

    if ($('#adminUserForm')) {
      $('#adminUserForm').onsubmit = function (e) {
        e.preventDefault();
        var email = $('#uEmail').value.trim().toLowerCase();
        var displayName = $('#uName').value.trim();
        var role = $('#uRole').value;
        var pw = $('#uPassword').value;
        var st = evaluatePasswordStrength(pw);
        if (pw && !st.ok) {
          showToast(st.msg, true);
          return;
        }
        var btn = $('#uSaveBtn');
        btn.disabled = true;
        btn.textContent = 'Saving...';
        window.RivaniBackend.manageAdminUser({
          action: 'upsert',
          email: email,
          display_name: displayName,
          role: role,
          password: pw,
          active: true
        }).then(function () {
          showToast('Authorized ' + email + ' on Supabase.');
          $('#adminUserForm').reset();
          loadAdminUsers();
        }).catch(function (err) {
          showToast(err.message, true);
        }).finally(function () {
          btn.disabled = false;
          btn.textContent = 'Save & Authorize User';
        });
      };
    }

    if (logoutBtn) {
      logoutBtn.onclick = function () {
        try { sessionStorage.removeItem(otpVerifiedKey); } catch (e) {}
        window.RivaniBackend.signOut().then(function () {
          location.reload();
        });
      };
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
