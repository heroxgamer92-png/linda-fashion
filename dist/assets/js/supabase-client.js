/* ==========================================================================
   LINDA FASHION — Minimal Supabase client (dependency-free, Phase 2/3)
   --------------------------------------------------------------------------
   Only the publishable anon key lives in the browser — never a service or
   secret key. Every read/write from the browser carries the visitor's own
   JWT (or the anon key for true anonymous reads), and the DATABASE decides
   what is allowed via row-level security. Admin actions additionally check
   is_admin() — enforced both here and again by Postgres RLS policies.

   Embedded keys and project URL are public by design (they ship in every
   public Supabase frontend); they grant nothing RLS does not allow.
   ========================================================================== */
(function () {
  'use strict';

  var SUPABASE_URL = 'https://kwadbcyzpcmpkisophkg.supabase.co';
  var ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imt3YWRiY3l6cGNtcGtpc29waGtnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTU0NzEwMDQsImV4cCI6MjExMTA0NzAwNH0.NlZ8Eu_dYBn7S_mSQ6kNNOXkt_P9GCh2w79-qYaLjGw';
  var SESSION_KEY = 'linda.sb.session.v1';
  var REQUEST_TIMEOUT_MS = 15000;

  /* ---------- tiny helpers ---------- */
  function nowSec() { return Math.floor(Date.now() / 1000); }
  function jwtPayload(token) {
    try {
      var part = String(token || '').split('.')[1];
      part = part.replace(/-/g, '+').replace(/_/g, '/');
      while (part.length % 4) part += '=';
      return JSON.parse(atob(part));
    } catch (e) { return {}; }
  }
  function loadStored() {
    try { return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null'); } catch (e) { return null; }
  }
  function storeSession(s) {
    try { localStorage.setItem(SESSION_KEY, JSON.stringify(s)); } catch (e) { /* private mode */ }
    emit('auth');
  }
  function dropSession() {
    try { localStorage.removeItem(SESSION_KEY); } catch (e) { /* ignore */ }
    emit('auth');
  }
  var listeners = [];
  function onAuthChange(fn) { listeners.push(fn); }
  function emit(type) { listeners.forEach(function (fn) { try { fn(type); } catch (e) { if (window.console) console.error(e); } }); }

  function isExpired(s) {
    if (!s || !s.access_token) return true;
    var p = jwtPayload(s.access_token);
    return !p.exp || nowSec() > (p.exp - 30);
  }

  function normalizeSession(raw) {
    if (!raw || !raw.access_token) return null;
    return {
      access_token: raw.access_token,
      refresh_token: raw.refresh_token || (loadStored() || {}).refresh_token || null,
      token_type: raw.token_type || 'bearer',
      expires_in: raw.expires_in || 3600,
      expires_at: raw.expires_at || (nowSec() + (raw.expires_in || 3600)),
      user: raw.user || null
    };
  }

  /* ---------- fetch wrapper with timeout + one refresh-retry ---------- */
  async function request(path, opts, retried) {
    opts = opts || {};
    var headers = opts.headers ? Object.assign({}, opts.headers) : {};
    headers['apikey'] = ANON_KEY;
    if (!headers['Accept']) headers['Accept'] = 'application/json';
    var authed = opts.auth !== false;
    var session = authed ? await getSessionSoft() : null;
    if (session && session.access_token && !headers['Authorization']) {
      headers['Authorization'] = 'Bearer ' + session.access_token;
    } else if (!headers['Authorization'] && opts.auth !== 'none') {
      headers['Authorization'] = 'Bearer ' + ANON_KEY;
    }
    if (opts.body && !(opts.body instanceof FormData) && !headers['Content-Type']) {
      headers['Content-Type'] = 'application/json';
    }
    var ctrl = new AbortController();
    var t = window.setTimeout(function () { ctrl.abort(); }, opts.timeout || REQUEST_TIMEOUT_MS);
    var resp;
    try {
      resp = await fetch(SUPABASE_URL + path, {
        method: opts.method || 'GET',
        headers: headers,
        body: opts.body || undefined,
        signal: ctrl.signal,
        mode: 'cors',
        credentials: 'omit'
      });
    } catch (e) {
      window.clearTimeout(t);
      var err = new Error(e && e.name === 'AbortError' ? 'The request timed out.' : 'Network error — check your connection.');
      err.status = 0;
      throw err;
    }
    window.clearTimeout(t);
    var text = await resp.text();
    var data = null;
    if (text) { try { data = JSON.parse(text); } catch (e) { data = text; } }
    if (!resp.ok) {
      if (resp.status === 401 && authed && !retried && opts.method !== 'POST') {
        /* token rejected mid-flight — try a single refresh then retry */
        var fresh = await refreshStored();
        if (fresh) return request(path, opts, true);
      }
      var msg = (data && (data.msg || data.message || data.error_description || data.error)) || ('Request failed (' + resp.status + ')');
      var e2 = new Error(msg);
      e2.status = resp.status;
      e2.details = data;
      throw e2;
    }
    return data;
  }

  async function getSessionSoft() {
    var s = loadStored();
    if (!s) return null;
    if (!isExpired(s)) return s;
    return refreshStored();
  }

  async function refreshStored() {
    var s = loadStored();
    if (!s || !s.refresh_token) { dropSession(); return null; }
    try {
      var resp = await fetch(SUPABASE_URL + '/auth/v1/token?grant_type=refresh_token', {
        method: 'POST',
        headers: { 'apikey': ANON_KEY, 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: s.refresh_token }),
        mode: 'cors',
        credentials: 'omit'
      });
      var data = await resp.json();
      if (!resp.ok || !data.access_token) { dropSession(); return null; }
      var ns = normalizeSession(data);
      storeSession(ns);
      return ns;
    } catch (e) {
      /* transient network trouble — keep the stored refresh token; caller decides */
      return null;
    }
  }

  /* ================= AUTH ================= */
  async function getSession() { return getSessionSoft(); }

  /* Consume a recovery link hash (#access_token=…&type=recovery) and plant a
     session locally so updatePassword() can run. Returns session or null. */
  async function establishSessionFromHash() {
    var hash = window.location.hash || '';
    if (!hash) return null;
    var params = new URLSearchParams(hash.replace(/^#/, ''));
    var access = params.get('access_token');
    if (!access) return null;
    var s = {
      access_token: access,
      refresh_token: params.get('refresh_token') || null,
      token_type: 'bearer',
      expires_in: Number(params.get('expires_in') || 3600),
      expires_at: nowSec() + Number(params.get('expires_in') || 3600),
      user: null
    };
    try {
      var u = await request('/auth/v1/user', { method: 'GET', auth: 'none', headers: { 'Authorization': 'Bearer ' + access } });
      s.user = u || null;
    } catch (e) { /* recovery token may still be good for the update call */ }
    storeSession(s);
    try { window.history.replaceState(null, '', window.location.pathname); } catch (e) { /* ignore */ }
    return s;
  }

  async function signInWithPassword(email, password) {
    var data = await request('/auth/v1/token?grant_type=password', {
      method: 'POST',
      auth: 'none',
      body: JSON.stringify({ email: String(email).trim(), password: String(password) })
    });
    var s = normalizeSession(data);
    storeSession(s);
    return s;
  }

  async function signOut() {
    var s = loadStored();
    dropSession();
    if (s && s.access_token) {
      try {
        await fetch(SUPABASE_URL + '/auth/v1/logout', {
          method: 'POST',
          headers: { 'apikey': ANON_KEY, 'Authorization': 'Bearer ' + s.access_token },
          mode: 'cors',
          credentials: 'omit'
        });
      } catch (e) { /* local session already dropped — good enough */ }
    }
  }

  function aal() {
    var s = loadStored();
    if (!s) return null;
    var p = jwtPayload(s.access_token);
    return p.aal || 'aal1';
  }

  async function resetPasswordForEmail(email) {
    /* Resolve against the site root the page is served from, so the link also
       works when the site lives under a sub-path (e.g. /linda-fashion/). */
    var path = window.location.pathname;
    var adminAt = path.indexOf('/admin/');
    var siteRoot = adminAt !== -1 ? path.slice(0, adminAt + 1) : path.slice(0, path.lastIndexOf('/') + 1);
    var redirectTo = window.location.origin + siteRoot + 'update-password.html';
    return request('/auth/v1/recover', {
      method: 'POST',
      auth: 'none',
      body: JSON.stringify({ email: String(email).trim(), redirect_to: redirectTo })
    });
  }

  async function updatePassword(newPassword) {
    /* works with the recovery session established from the emailed link */
    return request('/auth/v1/user', { method: 'PUT', body: JSON.stringify({ password: String(newPassword) }) });
  }

  async function getUser() { return request('/auth/v1/user', { method: 'GET' }); }

  async function isAdmin() {
    var data = await request('/rest/v1/rpc/is_admin', { method: 'POST', body: '{}' });
    return data === true;
  }

  /* ---------- MFA (TOTP; Supabase free plan) ---------- */
  /* Same source as supabase-js listFactors(): the factors array on GET /auth/v1/user. */
  async function listFactors() {
    var u = await request('/auth/v1/user', { method: 'GET' });
    return (u && Array.isArray(u.factors)) ? u.factors : [];
  }

  /* GoTrue returns the QR as "data:image/svg+xml;utf-8,<raw svg>": unescaped markup (a "#" ends the
     URL, some mobile browsers reject raw "<" and newlines). Re-encode it so every browser can draw it. */
  function encodeSvgDataUri(uri) {
    var m = /^data:image\/svg\+xml(;[^,]*)?,([\s\S]*)$/.exec(String(uri || ''));
    if (!m || /;base64/i.test(m[1] || '')) return uri;
    var svg = m[2];
    if (svg.indexOf('<') === -1) { try { svg = decodeURIComponent(svg); } catch (e) { return uri; } }
    return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  }

  async function enrollTOTP() {
    var out = await request('/auth/v1/factors', {
      method: 'POST',
      /* friendly_name must be unique per user — stamp it so a second device can be added */
      body: JSON.stringify({ factor_type: 'totp', issuer: 'LINDA FASHION', friendly_name: 'LINDA FASHION ' + new Date().toISOString().slice(0, 16).replace('T', ' ') })
    });
    if (out && out.totp && out.totp.qr_code) out.totp.qr_code = encodeSvgDataUri(out.totp.qr_code);
    return out;
  }

  async function challengeFactor(factorId) {
    return request('/auth/v1/factors/' + encodeURIComponent(factorId) + '/challenge', { method: 'POST', body: '{}' });
  }

  async function verifyFactor(factorId, challengeId, code) {
    var data = await request('/auth/v1/factors/' + encodeURIComponent(factorId) + '/verify', {
      method: 'POST',
      body: JSON.stringify({ challenge_id: challengeId, code: String(code).trim() })
    });
    var s = normalizeSession(data);
    if (s) storeSession(s);
    return s;
  }

  async function unenrollFactor(factorId) {
    return request('/auth/v1/factors/' + encodeURIComponent(factorId), { method: 'DELETE' });
  }

  /* ================= REST (tables) ================= */
  /* rest(table, query, opts) — or rest('table?filters', opts), the form every
     admin write uses. Without this, the options object was read as the query
     string and every PATCH/POST/DELETE went out as a GET. */
  function restTable(table, query, opts) {
    if (query && typeof query === 'object') { opts = query; query = ''; }
    opts = opts || {};
    return request('/rest/v1/' + table + (query ? '?' + query : ''), {
      method: opts.method || 'GET',
      body: opts.body,
      headers: opts.headers,
      timeout: opts.timeout
    });
  }

  /* ================= STORAGE ================= */
  function publicUrl(path) {
    return SUPABASE_URL + '/storage/v1/object/public/' + path;
  }

  async function signedUrl(path, expiresInSec) {
    var out = await request('/storage/v1/object/sign/' + path, {
      method: 'POST',
      body: JSON.stringify({ expiresIn: expiresInSec || 120 })
    });
    if (out && out.signedURL) {
      return out.signedURL.indexOf('http') === 0 ? out.signedURL : SUPABASE_URL + '/storage/v1' + out.signedURL;
    }
    if (out && out.signedUrl) {
      return out.signedUrl.indexOf('http') === 0 ? out.signedUrl : SUPABASE_URL + '/storage/v1' + out.signedUrl;
    }
    return null;
  }

  /* XHR upload so we get real progress callbacks (fetch has none). */
  function uploadWithProgress(path, blob, onProgress, upsert) {
    return new Promise(function (resolve, reject) {
      var s = loadStored();
      var xhr = new XMLHttpRequest();
      xhr.open('POST', SUPABASE_URL + '/storage/v1/object/' + path, true);
      xhr.setRequestHeader('apikey', ANON_KEY);
      xhr.setRequestHeader('Authorization', 'Bearer ' + (s && s.access_token ? s.access_token : ANON_KEY));
      xhr.setRequestHeader('x-upsert', upsert ? 'true' : 'false');
      xhr.setRequestHeader('Content-Type', blob.type || 'image/webp');
      xhr.timeout = 120000;
      xhr.upload.onprogress = function (evt) {
        if (onProgress && evt.lengthComputable) onProgress(Math.round((evt.loaded / evt.total) * 100));
      };
      xhr.onload = function () {
        var data = null;
        try { data = JSON.parse(xhr.responseText || 'null'); } catch (e) { data = xhr.responseText; }
        if (xhr.status >= 200 && xhr.status < 300) { resolve(data); return; }
        var msg = (data && (data.message || data.error)) || ('Upload failed (' + xhr.status + ')');
        var err = new Error(msg);
        err.status = xhr.status;
        reject(err);
      };
      xhr.onerror = function () { var e = new Error('Network error during upload.'); e.status = 0; reject(e); };
      xhr.ontimeout = function () { var e = new Error('Upload timed out.'); e.status = 0; reject(e); };
      xhr.send(blob);
    });
  }

  async function fetchObjectBlob(path) {
    var s = loadStored();
    var resp = await fetch(SUPABASE_URL + '/storage/v1/object/' + path, {
      headers: { 'apikey': ANON_KEY, 'Authorization': 'Bearer ' + (s && s.access_token ? s.access_token : ANON_KEY) },
      mode: 'cors',
      credentials: 'omit'
    });
    if (!resp.ok) {
      var err = new Error('Could not read the stored file.');
      err.status = resp.status;
      throw err;
    }
    return resp.blob();
  }

  /* Delete whole object keys inside ONE bucket. */
  async function removeObjects(bucket, objectPaths) {
    var prefixes = (objectPaths || []).filter(Boolean);
    if (!prefixes.length) return true;
    return request('/storage/v1/object/' + encodeURIComponent(bucket), {
      method: 'DELETE',
      body: JSON.stringify({ prefixes: prefixes })
    });
  }

  window.LINDA_SB = {
    SUPABASE_URL: SUPABASE_URL,
    /* auth */
    getSession: getSession,
    establishSessionFromHash: establishSessionFromHash,
    signInWithPassword: signInWithPassword,
    signOut: signOut,
    onAuthChange: onAuthChange,
    aal: aal,
    resetPasswordForEmail: resetPasswordForEmail,
    updatePassword: updatePassword,
    getUser: getUser,
    isAdmin: isAdmin,
    listFactors: listFactors,
    enrollTOTP: enrollTOTP,
    challengeFactor: challengeFactor,
    verifyFactor: verifyFactor,
    unenrollFactor: unenrollFactor,
    /* rest */
    rest: restTable,
    /* storage */
    publicUrl: publicUrl,
    signedUrl: signedUrl,
    uploadWithProgress: uploadWithProgress,
    fetchObjectBlob: fetchObjectBlob,
    removeObjects: removeObjects
  };
})();
