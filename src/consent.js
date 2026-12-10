/* HorahFlow · consentimiento de cookies (LSSI art. 22.2 y guía de la AEPD).
 *
 * Reglas que cumple:
 * - Nada publicitario se carga antes de que la persona acepte.
 * - «Rechazar» está al mismo nivel que «Aceptar» (mismo tamaño y estilo) en la primera capa.
 * - Ninguna casilla viene marcada; se puede cambiar o retirar en cualquier momento («Configurar cookies»).
 * - No bloquea la web: se puede navegar sin contestar (y entonces no se carga nada).
 * - La elección se guarda 12 meses; si cambia lo que usamos (VERSION), se vuelve a preguntar.
 *
 * El píxel de Meta solo mide visitas a la web pública y dos conversiones (registro y pago).
 * Nunca se envía nada de la app: ni importes de tus gastos, ni correos, ni datos personales.
 * Por eso la configuración automática del píxel (que lee botones y textos de la página) está desactivada.
 */
(function () {
  'use strict';
  var KEY = 'hf:consent';
  var VERSION = 1;
  var MAX_AGE = 365 * 864e5;
  var PIXEL = String(window.HF_PIXEL || '').replace(/\D/g, '');
  var loaded = false, queue = [];

  function read() {
    try {
      var c = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!c || c.v !== VERSION || !(Date.now() - c.t < MAX_AGE)) return null;
      return c;
    } catch (e) { return null; }
  }
  function save(ads) {
    var c = { v: VERSION, ads: !!ads, t: Date.now() };
    try { localStorage.setItem(KEY, JSON.stringify(c)); } catch (e) {}
    return c;
  }
  var state = read();

  // Origen de la visita (utm_* de los enlaces de nuestros anuncios). Solo durante esta sesión del navegador,
  // solo en nuestro dominio y solo para saber qué campaña trajo cada registro. No se comparte con nadie.
  var SRC_KEY = 'hf:src';
  try {
    var q = new URLSearchParams(location.search), src = {};
    ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'].forEach(function (k) { var v = q.get(k); if (v) src[k.slice(4)] = v.slice(0, 80); });
    if (q.get('fbclid')) src.fb = 1;
    if (Object.keys(src).length && !sessionStorage.getItem(SRC_KEY)) sessionStorage.setItem(SRC_KEY, JSON.stringify(src));
  } catch (e) {}

  // Zona privada: la app (#app-…) y el retorno del pago. Ahí nunca se cuenta una «visita».
  function isApp() { return /^#(app-|pago-)/.test(location.hash); }

  function loadPixel() {
    if (loaded || !PIXEL) return;
    loaded = true;
    /* Código oficial de Meta, sin cambios salvo el formato */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('set', 'autoConfig', false, PIXEL);
    window.fbq('init', PIXEL);
    if (!isApp()) window.fbq('track', 'PageView');
    while (queue.length) window.fbq.apply(null, queue.shift());
  }

  // Al retirar el consentimiento se borran las cookies que el píxel deja en nuestro dominio.
  function wipe() {
    if (window.fbq) try { window.fbq('consent', 'revoke'); } catch (e) {}
    ['_fbp', '_fbc'].forEach(function (n) {
      var host = location.hostname, parts = host.split('.');
      var domains = ['', host, '.' + host]; if (parts.length > 2) domains.push('.' + parts.slice(-2).join('.'));
      domains.forEach(function (d) { document.cookie = n + '=; Max-Age=0; path=/' + (d ? '; domain=' + d : ''); });
    });
  }

  function apply(c) {
    state = c;
    if (c && c.ads) { if (window.fbq && loaded) try { window.fbq('consent', 'grant'); } catch (e) {} loadPixel(); }
    else { wipe(); queue = []; }
  }

  /* ---------- interfaz ---------- */
  var CSS = '#hf-cc{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147483000;max-width:560px;margin:0 auto;background:#fff;color:#15141a;border:1px solid #e7e5ee;border-radius:18px;box-shadow:0 18px 50px rgba(20,18,30,.18);padding:18px 18px 16px;font:14px/1.5 Manrope,system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-height:calc(100vh - 32px);overflow:auto}'
    + '#hf-cc h2{font-size:16px;font-weight:800;margin:0 0 6px}#hf-cc p{margin:0 0 12px;color:#4a4858}#hf-cc a{color:#15141a;font-weight:700;text-decoration:underline}'
    + '#hf-cc .r{display:flex;gap:8px;flex-wrap:wrap}#hf-cc button{flex:1 1 140px;min-height:44px;border-radius:12px;font:inherit;font-weight:800;cursor:pointer;padding:10px 14px}'
    + '#hf-cc .main{background:#15141a;color:#fff;border:1.5px solid #15141a}#hf-cc .sec{background:#fff;color:#15141a;border:1.5px solid #d8d6e0}'
    + '#hf-cc .opt{border:1px solid #ecebf1;border-radius:12px;padding:12px;margin:0 0 10px;display:flex;gap:12px;align-items:flex-start}#hf-cc .opt b{display:block}#hf-cc .opt span{color:#62606f;font-size:13px}'
    + '#hf-cc input[type=checkbox]{width:22px;height:22px;flex:0 0 22px;margin-top:2px;accent-color:#15141a}#hf-cc button:focus-visible,#hf-cc input:focus-visible,#hf-cc a:focus-visible{outline:3px solid #6d5dfc;outline-offset:2px}'
    + '#hf-cc .lnk{all:unset;cursor:pointer;font-weight:700;text-decoration:underline;color:#15141a;display:inline-block;padding:11px 4px;margin:-11px 0;min-height:18px}#hf-cc:not(.det) h2{display:none}'
    + '@media (max-width:520px){#hf-cc{left:10px;right:10px;bottom:10px;padding:14px 14px 12px;font-size:13.5px}#hf-cc h2{font-size:15px;margin-bottom:4px}#hf-cc p{margin-bottom:10px}#hf-cc .r button{flex:1 1 0;min-width:0;padding:8px;min-height:40px}#hf-cc:not(.det){padding:12px 12px 10px;font-size:13px}#hf-cc:not(.det) p{margin-bottom:8px}}';
  function el(html) { var d = document.createElement('div'); d.innerHTML = html; return d.firstChild; }
  function close() { var b = document.getElementById('hf-cc'); if (b) b.remove(); }

  function show(detail) {
    close();
    if (!document.getElementById('hf-cc-css')) { var s = document.createElement('style'); s.id = 'hf-cc-css'; s.textContent = CSS; document.head.appendChild(s); }
    var ads = !!(state && state.ads);
    var html = '<div id="hf-cc"' + (detail ? ' class="det"' : '') + ' role="region" aria-label="Aviso de cookies">'
      + '<h2>Cookies</h2>'
      + (detail
        ? '<p>Elige qué permites. Puedes cambiarlo cuando quieras desde «Configurar cookies», al pie de la web.</p>'
          + '<label class="opt"><input type="checkbox" checked disabled><div><b>Técnicas (siempre activas)</b><span>Mantienen tu sesión iniciada y guardan tus preferencias. Sin ellas la web no funciona.</span></div></label>'
          + '<label class="opt"><input type="checkbox" id="hf-cc-ads"' + (ads ? ' checked' : '') + '><div><b>Medición de anuncios (Meta)</b><span>Nos dicen si alguien llegó desde un anuncio nuestro de Facebook o Instagram y si acabó registrándose. No enviamos nada de tu cuenta ni de tus gastos.</span></div></label>'
          + '<div class="r"><button type="button" class="sec" data-a="save">Guardar mi elección</button><button type="button" class="main" data-a="yes">Aceptar todas</button></div>'
        : '<p>Solo si aceptas, usamos cookies de Meta para saber si nuestros anuncios funcionan. Nunca dentro de tu cuenta. <a href="/cookies/">Más info</a> · <button type="button" class="lnk" data-a="cfg">Configurar</button></p>'
          + '<div class="r"><button type="button" class="main" data-a="no">Rechazar</button><button type="button" class="main" data-a="yes">Aceptar</button></div>')
      + '</div>';
    var box = el(html);
    box.addEventListener('click', function (e) {
      var a = e.target.closest && e.target.closest('button[data-a]'); if (!a) return;
      var act = a.getAttribute('data-a');
      if (act === 'cfg') { show(true); return; }
      var val = act === 'yes' ? true : act === 'no' ? false : !!document.getElementById('hf-cc-ads').checked;
      apply(save(val)); close();
    });
    document.body.appendChild(box);
    var first = box.querySelector('button'); if (detail && first) first.focus({ preventScroll: true });
  }

  window.HFConsent = {
    open: function () { show(true); },
    source: function () { try { return JSON.parse(sessionStorage.getItem(SRC_KEY) || 'null'); } catch (e) { return null; } },
    ads: function () { return !!(state && state.ads); },
    // Conversiones: solo si hay consentimiento. Nunca con datos personales.
    track: function (name, params) {
      if (!(state && state.ads) || !PIXEL) return;
      var args = ['track', name].concat(params ? [params] : []);
      if (loaded && window.fbq) window.fbq.apply(null, args); else queue.push(args);
    }
  };

  // Enlaces «Configurar cookies» en cualquier parte de la web o de la app.
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-cookies]'); if (!a) return;
    e.preventDefault(); show(true);
  });

  function start() { if (state) apply(state); else show(false); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();
