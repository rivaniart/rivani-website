// Rivani Studio - Supabase Backend Provider Adapter
(function () {
  'use strict';

  var SUPABASE_URL = 'https://snhegkedgnrtifilpfhv.supabase.co';
  var SUPABASE_ANON_KEY = 'sb_publishable_swhOIv9aw70abC3pC4SSbA_sCeScTy4';

  var sb = null;
  if (window.supabase && typeof window.supabase.createClient === 'function') {
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: {
        persistSession: true,
        autoRefreshToken: true
      }
    });
    window.sbClient = sb;
  }

  window.RivaniBackend = {
    isSupabase: function () {
      // If we are hosted anywhere on the web (e.g. GitHub Pages or custom domain)
      // or if explicitly connected to Supabase
      return !!sb && (
        window.location.hostname !== 'localhost' &&
        window.location.hostname !== '127.0.0.1' ||
        window.localStorage.getItem('rivani_force_supabase') === 'true' ||
        window.location.search.indexOf('provider=supabase') !== -1
      );
    },
    getClient: function () {
      return sb;
    },
    getSession: function () {
      if (!sb) return Promise.resolve(null);
      return sb.auth.getSession().then(function (res) {
        return res.data ? res.data.session : null;
      });
    },
    signIn: function (email, password) {
      if (!sb) return Promise.reject(new Error('Supabase client not initialized'));
      return sb.auth.signInWithPassword({ email: email, password: password });
    },
    sendOtp: function (email) {
      if (!sb) return Promise.reject(new Error('Supabase client not initialized'));
      return sb.auth.signInWithOtp({
        email: email,
        options: { shouldCreateUser: false }
      });
    },
    verifyOtp: function (email, token) {
      if (!sb) return Promise.reject(new Error('Supabase client not initialized'));
      return sb.auth.verifyOtp({
        email: email,
        token: token,
        type: 'email'
      });
    },
    getAdminProfile: function (email) {
      if (!sb || !email) return Promise.resolve(null);
      return sb.from('admin_users')
        .select('*')
        .ilike('email', email)
        .maybeSingle()
        .then(function (res) {
          if (res.error) {
            if (/does not exist|relation/i.test(res.error.message || '')) {
              return { email: email, role: 'master_admin', active: true, _uninitialized: true };
            }
            throw res.error;
          }
          return res.data;
        });
    },
    manageAdminUser: function (payload) {
      if (!sb) return Promise.reject(new Error('Supabase client not initialized'));
      return sb.functions.invoke('manage-admin-users', { body: payload }).then(function (res) {
        if (res.error) throw new Error(res.error.message || 'Edge Function error');
        if (res.data && res.data.error) throw new Error(res.data.error);
        return res.data;
      });
    },
    fetchOpenCallFeed: function (feedName) {
      if (!sb) return Promise.reject(new Error('Supabase client not initialized'));
      return sb.functions.invoke('opencall-feed', { body: { feed: feedName } }).then(function (res) {
        if (res.error) throw new Error(res.error.message || 'Open Call Edge Function error');
        if (res.data && res.data.error) throw new Error(res.data.error);
        return res.data;
      });
    },
    signOut: function () {
      if (!sb) return Promise.resolve();
      return sb.auth.signOut();
    },
    // Upload image directly to Supabase storage bucket
    uploadImage: function (file) {
      if (!sb) return Promise.reject(new Error('Supabase client unavailable'));
      var cleanName = file.name.replace(/[^a-zA-Z0-9_\-\.]/g, '_');
      var path = 'artworks/' + Date.now() + '_' + cleanName;
      return sb.storage.from('artwork-images').upload(path, file, {
        cacheControl: '3600',
        contentType: file.type || undefined,
        upsert: true
      }).then(function (res) {
        if (res.error) throw res.error;
        var publicData = sb.storage.from('artwork-images').getPublicUrl(path);
        return {
          path: publicData.data.publicUrl,
          filename: cleanName
        };
      });
    }
  };
})();
