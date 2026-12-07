// HorahFlow — build (sin dependencias). Vercel lo ejecuta en cada cambio de GitHub.
// Genera en /dist:
//   /index.html                 la web + la app (una sola página)
//   /blog/, /blog/<slug>/       artículos desde /posts/*.md
//   /privacidad/ /cookies/ /condiciones/ /aviso-legal/
//   /sitemap.xml, /robots.txt, /blog/feed.xml, clave de IndexNow
// Uso: node build.mjs

import fs from "node:fs";
import path from "node:path";
import vm from "node:vm";
import crypto from "node:crypto";

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const CFG = JSON.parse(fs.readFileSync(path.join(ROOT, "site.config.json"), "utf8"));
const SITE = CFG.url.replace(/\/$/, "");
const DIST = path.join(ROOT, "dist");
const SRC = p => fs.readFileSync(path.join(ROOT, "src", p), "utf8");
// Fecha de hoy en España (en UTC, de 23:00 a 00:00 seguiría siendo «ayer» y los artículos de hoy no saldrían)
const TODAY = new Date().toLocaleDateString("sv-SE", { timeZone: "Europe/Madrid" });

/* ---------- utilidades ---------- */
const esc = s => String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const write = (p, c) => { fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, c); };
const copyDir = (a, b) => { fs.mkdirSync(b, { recursive: true }); for (const f of fs.readdirSync(a)) { const s = path.join(a, f), d = path.join(b, f); fs.statSync(s).isDirectory() ? copyDir(s, d) : fs.copyFileSync(s, d); } };
const fmtDate = d => new Date(d + "T12:00:00Z").toLocaleDateString("es-ES", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
const slugify = s => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const jsonld = o => JSON.stringify(o).replace(/</g, "\\u003c");
const dataUri = p => "data:image/png;base64," + fs.readFileSync(path.join(ROOT, "public", p)).toString("base64");

/* ---------- imágenes ---------- */
function imgSize(src) {
  try {
    const b = fs.readFileSync(path.join(ROOT, "public", src));
    if (b.readUInt32BE(0) === 0x89504e47) return { w: b.readUInt32BE(16), h: b.readUInt32BE(20) };
    if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
      const t = b.toString("ascii", 12, 16);
      if (t === "VP8 ") return { w: b.readUInt16LE(26) & 0x3fff, h: b.readUInt16LE(28) & 0x3fff };
      if (t === "VP8L") { const n = b.readUInt32LE(21); return { w: (n & 0x3fff) + 1, h: ((n >> 14) & 0x3fff) + 1 }; }
      if (t === "VP8X") return { w: 1 + b.readUIntLE(24, 3), h: 1 + b.readUIntLE(27, 3) };
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      let i = 2;
      while (i < b.length) {
        if (b[i] !== 0xff) { i++; continue; }
        const m = b[i + 1], len = b.readUInt16BE(i + 2);
        if (m >= 0xc0 && m <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(m)) return { h: b.readUInt16BE(i + 5), w: b.readUInt16BE(i + 7) };
        i += 2 + len;
      }
    }
  } catch (e) {}
  return null;
}
function imgTag(src, alt, eager) {
  const s = imgSize(src);
  if (!s) throw new Error(`No encuentro la imagen ${src} (debe estar en public${src})`);
  return `<img src="${esc(src)}" alt="${esc(alt)}" width="${s.w}" height="${s.h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async">`;
}

/* ---------- markdown mínimo ---------- */
function inline(s) {
  // El código va primero y se aparta: un «GOOGLE *» dentro de `...` no debe abrir cursivas.
  const codes = [];
  return esc(s)
    .replace(/`(.+?)`/g, (m, c) => `\u0000${codes.push(c) - 1}\u0000`)
    .replace(/\*\*(.+?)\*\*/g, "<strong>$1</strong>")
    .replace(/\*(?!\s)(.+?)(?<!\s)\*/g, "<em>$1</em>")
    .replace(/\u0000(\d+)\u0000/g, (m, i) => `<code>${codes[i]}</code>`)
    .replace(/\[(.+?)\]\((.+?)\)/g, (m, t, u) => {
      const ext = /^https?:\/\//.test(u) && !u.startsWith(SITE);
      return `<a href="${u}"${ext ? ' target="_blank" rel="noopener"' : ""}>${t}</a>`;
    });
}
const CTA = `<div class="cta-inline"><p>¿Cuánto se te escapa a ti? Descúbrelo en un minuto.</p><a class="btn btn-dark btn-sm" href="/#registro">Probar HorahFlow gratis</a></div>`;
// Calculadora mini de los artículos. Precios = los de src/calculadora.html (revísalos juntos).
// Los enlaces llevan utm_* para medir en Vercel Analytics cuánta gente pasa del blog a la app.
const MINI_CALC = [["netflix", "Netflix", 14.99], ["spotify", "Spotify", 11.99], ["amazon-prime", "Amazon Prime", 4.99], ["disney", "Disney+", 10.99],
  ["hbo", "HBO Max", 10.99], ["youtube", "YouTube Premium", 15.99], ["icloud", "iCloud+", 2.99], ["chatgpt", "ChatGPT Plus", 22.99],
  ["amazon-music", "Amazon Music", 12.99], ["gimnasio", "Gimnasio", 39.9]];
const utm = (slug, medium) => `utm_source=blog&amp;utm_medium=${medium}&amp;utm_campaign=${encodeURIComponent(slug)}`;
const eurTxt = n => n.toFixed(2).replace(".", ",") + " €";
const calcWidget = slug => `<div class="mcalc" data-slug="${esc(slug)}">
<div class="mcalc-h"><b>¿Cuánto pagas tú en suscripciones?</b><span>Toca las que tienes. Sin registro y sin guardar nada.</span></div>
<div class="mcalc-chips">${MINI_CALC.map(([k, n, pr]) => `<button type="button" data-k="${k}" data-p="${pr}" aria-pressed="false">${esc(n)} <i>${eurTxt(pr)}</i></button>`).join("")}</div>
<div class="mcalc-res"><div><b class="mcalc-m">0 €</b><span>al mes</span></div><div><b class="mcalc-y">0 €</b><span>al año</span></div></div>
<p class="mcalc-tip">Y faltan las que no recuerdas: las que se esconden tras <code>APPLE.COM/BILL</code>, <code>GOOGLE *</code> o <code>PAYPAL *</code>.</p>
<div class="mcalc-act"><a class="btn btn-green btn-sm" href="/?${utm(slug, "calc")}#registro">Encuentra todas las tuyas gratis</a><a class="mcalc-full" href="/calculadora-suscripciones/?${utm(slug, "calc-full")}">Calculadora completa →</a></div>
</div>`;
// La calculadora mini se pinta en cada artículo: sustituye a la primera [[cta]] (o va donde ponga [[calc]]).
const CALC_MARK = "<!--CALC-->";
function markdown(md) {
  const out = []; let list = null, para = [], tpl = null, tldr = null, calc = /^\[\[calc\]\]$/m.test(md);
  const flushP = () => { if (para.length) { out.push(`<p>${inline(para.join(" "))}</p>`); para = []; } };
  const flushL = () => { if (list) { out.push(`<${list.t}>${list.items.map(i => `<li>${inline(i)}</li>`).join("")}</${list.t}>`); list = null; } };
  for (const raw of md.split(/\r?\n/)) {
    const line = raw.trim(); let m;
    if (tpl) { if (line === ":::") { tpl.push(...(para.length ? [para.splice(0)] : [])); out.push(`<div class="template">${tpl.map(x => `<p>${inline(x.join(" "))}</p>`).join("")}</div>`); tpl = null; } else if (!line) { if (para.length) tpl.push(para.splice(0)); } else para.push(line); continue; }
    if (tldr) {
      const tp = () => { if (para.length) tldr.push(`<p>${inline(para.splice(0).join(" "))}</p>`); };
      const tl = () => { if (tldr.li.length) tldr.push(`<ul>${tldr.li.splice(0).map(i => `<li>${inline(i)}</li>`).join("")}</ul>`); };
      if (line === ":::") { tp(); tl(); out.push(`<div class="tldr"><b>En resumen</b>${tldr.join("")}</div>`); tldr = null; }
      else if ((m = line.match(/^[-*]\s+(.*)/))) { tp(); tldr.li.push(m[1]); }
      else if (!line) { tp(); tl(); } else { tl(); para.push(line); }
      continue;
    }
    if (line === "::: resumen") { flushP(); flushL(); tldr = Object.assign([], { li: [] }); continue; }
    if (line === "[[calc]]") { flushP(); flushL(); out.push(CALC_MARK); continue; }
    if (line === "::: plantilla") { flushP(); flushL(); tpl = []; continue; }
    if (!line) { flushP(); flushL(); continue; }
    if (line === "[[cta]]") { flushP(); flushL(); out.push(calc ? CTA : CALC_MARK); calc = true; continue; }
    if ((m = line.match(/^!\[(.*?)\]\((\S+?)(?:\s+"(.*)")?\)$/))) { flushP(); flushL(); out.push(`<figure>${imgTag(m[2], m[1])}${m[3] ? `<figcaption>${inline(m[3])}</figcaption>` : ""}</figure>`); continue; }
    if ((m = line.match(/^(#{2,4})\s+(.*)/))) { flushP(); flushL(); const n = m[1].length; out.push(`<h${n} id="${slugify(m[2])}">${inline(m[2])}</h${n}>`); continue; }
    if ((m = line.match(/^[-*]\s+(.*)/))) { flushP(); if (!list || list.t !== "ul") { flushL(); list = { t: "ul", items: [] }; } list.items.push(m[1]); continue; }
    if ((m = line.match(/^\d+[.)]\s+(.*)/))) { flushP(); if (!list || list.t !== "ol") { flushL(); list = { t: "ol", items: [] }; } list.items.push(m[1]); continue; }
    if ((m = line.match(/^>\s?(.*)/))) { flushP(); flushL(); out.push(`<blockquote>${inline(m[1])}</blockquote>`); continue; }
    flushL(); para.push(line);
  }
  flushP(); flushL();
  return out.join("\n");
}

/* ---------- artículos ---------- */
function parsePost(file) {
  const src = fs.readFileSync(file, "utf8");
  const m = src.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  const name = path.basename(file);
  if (!m) throw new Error(`Falta la cabecera --- en ${name}`);
  const meta = {};
  for (const l of m[1].split(/\r?\n/)) { const i = l.indexOf(":"); if (i < 0) continue; meta[l.slice(0, i).trim()] = l.slice(i + 1).trim().replace(/^["']|["']$/g, ""); }
  for (const k of ["title", "description", "date", "tag", "image", "imageAlt"]) if (!meta[k]) throw new Error(`Falta "${k}" en ${name}`);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(meta.date)) throw new Error(`Fecha inválida en ${name} (usa AAAA-MM-DD)`);
  if (meta.updated && !/^\d{4}-\d{2}-\d{2}$/.test(meta.updated)) throw new Error(`Fecha "updated" inválida en ${name} (usa AAAA-MM-DD)`);
  if (/PENDIENTE/.test(meta.imageAlt + (meta.imageCaption || ""))) throw new Error(`Completa imageAlt/imageCaption en ${name}`);
  if (!imgSize(meta.image)) throw new Error(`No encuentro la portada ${meta.image} de ${name}`);
  const words = m[2].split(/\s+/).filter(Boolean).length;
  return { ...meta, slug: meta.slug || path.basename(file, ".md"), draft: meta.draft === "true", html: markdown(m[2]), min: Math.max(2, Math.round(words / 200)), words };
}
const all = fs.readdirSync(path.join(ROOT, "posts")).filter(f => f.endsWith(".md")).map(f => parsePost(path.join(ROOT, "posts", f)));
// Borradores (draft: true) y fechas futuras no se publican: así se pueden programar.
const posts = all.filter(p => !p.draft && p.date <= TODAY).sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
const seen = new Set(); for (const p of posts) { if (seen.has(p.slug)) throw new Error(`Slug repetido: ${p.slug}`); seen.add(p.slug); }

/* ---------- textos legales (mismo contenido que la app) ---------- */
const legalCtx = vm.createContext({ CFG: { legal: CFG.legal }, esc });
const L = vm.runInContext(SRC("legal.js") + "\n;({ LEGAL, LEGAL_UPDATED, legalComplete })", legalCtx);
const LEGAL_SLUG = { privacidad: "privacidad", cookies: "cookies", terminos: "condiciones", "aviso-legal": "aviso-legal" };
const fixLegalLinks = h => h.replace(/href="#(privacidad|cookies|terminos|aviso-legal)"/g, (x, k) => `href="/${LEGAL_SLUG[k]}/"`);

/* ---------- plantilla común ---------- */
const STYLES = SRC("styles.css");
const CONSENT_V = crypto.createHash("sha256").update(SRC("consent.js")).digest("hex").slice(0, 10);
const HEAD_COMMON = `<meta name="theme-color" content="#ffffff">
<link rel="icon" type="image/png" href="/assets/favicon.png">
<link rel="apple-touch-icon" href="/assets/apple-touch-icon.png">
<meta property="og:site_name" content="HorahFlow">
<meta property="og:locale" content="es_ES">
<meta name="twitter:card" content="summary_large_image">
<link rel="alternate" type="application/rss+xml" title="Blog de HorahFlow" href="${SITE}/blog/feed.xml">
<script>window.va=window.va||function(){(window.vaq=window.vaq||[]).push(arguments)};</script>
<script defer src="/_vercel/insights/script.js"></script>
<script>window.HF_PIXEL="${String(CFG.metaPixel || '').replace(/\D/g, '')}";</script>
<script defer src="/assets/consent.js?v=${CONSENT_V}"></script>${CFG.googleVerification ? `\n<meta name="google-site-verification" content="${esc(CFG.googleVerification)}">` : ""}
<link rel="preload" href="/fonts/manrope.woff" as="font" type="font/woff" crossorigin>
<style>@font-face{font-family:'Manrope';src:url('/fonts/manrope.woff') format('woff');font-weight:200 800;font-style:normal;font-display:swap}</style>`;
const metaTags = ({ title, description, canonical, ogImage, ogType = "website" }) => `<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:type" content="${ogType}">
<meta property="og:url" content="${canonical}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
<meta property="og:image" content="${ogImage}">
<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">`;
const pageTitle = t => (t.length + 12 <= 64 ? `${t} | HorahFlow` : t);

const header = `<header class="nav" id="nav"><div class="wrap">
  <a href="/" class="logo" aria-label="HorahFlow, inicio"><img src="/assets/logo.png" alt="HorahFlow" width="520" height="199"></a>
  <nav class="links"><a href="/calculadora-suscripciones/" class="nav-calc">Calculadora <span class="nav-free">Gratis</span></a><a href="/#como-funciona">Cómo funciona</a><a href="/#demo">Demo</a><a href="/#precios">Precios</a><a href="/blog/">Blog</a></nav>
  <div class="right"><a class="btn btn-ghost btn-sm" href="/#entrar">Entrar</a><a class="btn btn-dark btn-sm" href="/#registro">Empezar gratis</a>
  <button class="burger" aria-label="Menú" onclick="document.getElementById('nav').classList.toggle('open')"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h16M4 12h16M4 18h16"/></svg></button></div>
</div></header>`;
const footer = () => `<footer class="foot"><div class="wrap">
    <div><img src="/assets/logo.png" alt="HorahFlow" width="520" height="199" style="height:26px;width:auto;margin-bottom:14px"><p style="max-width:300px">Encuentra las fugas de dinero que no ves. Suscripciones, cobros recurrentes y gasto hormiga, en un solo panel.</p></div>
    <div><h4>Producto</h4><a href="/#como-funciona">Cómo funciona</a><a href="/#demo">Demo</a><a href="/#precios">Precios</a><a href="/#registro">Crear cuenta</a></div>
    <div><h4>Recursos</h4><a href="/calculadora-suscripciones/">Calculadora de suscripciones</a><a href="/blog/">Blog</a>${posts.slice(0, 2).map(p => `<a href="/blog/${p.slug}/">${esc(p.short || p.title)}</a>`).join("")}</div>
    <div><h4>Legal</h4><a href="/seguridad/">Seguridad</a><a href="/privacidad/">Privacidad</a><a href="/cookies/">Cookies</a><a href="/cookies/" data-cookies>Configurar cookies</a><a href="/condiciones/">Condiciones</a>${L.legalComplete() ? '<a href="/aviso-legal/">Aviso legal</a>' : ""}<a href="mailto:hola@horahflow.com">hola@horahflow.com</a></div>
    <div class="legal"><span>© ${new Date().getFullYear()} HorahFlow · horahflow.com</span><span>Hecho en España</span></div>
  </div></footer>`;

function page({ title, description, canonical, ogImage = `${SITE}/assets/og.png`, ogType, body, ld, extraHead = "" }) {
  return `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${metaTags({ title, description, canonical, ogImage, ogType })}
${HEAD_COMMON}
${extraHead}<link rel="stylesheet" href="/assets/site.css">
<script type="application/ld+json">${jsonld(ld)}</script>
</head>
<body>
${header}
<main>
${body}
</main>
${footer()}
<script>addEventListener('scroll',()=>document.getElementById('nav').classList.toggle('scrolled',scrollY>8),{passive:true})</script>
</body>
</html>`;
}
const card = p => `<a class="post-card" href="/blog/${p.slug}/">${imgTag(p.image, p.imageAlt)}
      <div class="body"><span class="cat">${esc(p.tag)}</span><h3>${esc(p.title)}</h3><p>${esc(p.description)}</p><span class="date">${fmtDate(p.date)} · ${p.min} min</span></div></a>`;

/* ---------- construir ---------- */
fs.rmSync(DIST, { recursive: true, force: true });
copyDir(path.join(ROOT, "public"), DIST);
// El motor también se publica suelto: lo usan las funciones del servidor (avisos y reenvíos), que comprueban su huella SHA-256
fs.mkdirSync(path.join(DIST, "server"), { recursive: true });
fs.copyFileSync(path.join(ROOT, "src", "engine.js"), path.join(DIST, "server", "engine.js"));
{
  // Seguridad: las funciones del servidor solo aceptan el motor con esta huella. Si cambias src/engine.js,
  // actualiza ENGINE_SHA256 en supabase/functions/*/engine-loader.ts y vuelve a desplegar "inbound" y "daily".
  const crypto = await import("node:crypto");
  const sha = crypto.createHash("sha256").update(fs.readFileSync(path.join(ROOT, "src", "engine.js"))).digest("hex");
  for (const fn of ["inbound", "daily"]) {
    const loader = fs.readFileSync(path.join(ROOT, "supabase", "functions", fn, "engine-loader.ts"), "utf8");
    if (!loader.includes(sha)) throw new Error(`El motor ha cambiado (sha ${sha}) y la función "${fn}" no lo aceptará. Actualiza ENGINE_SHA256 y redespliega (ver README.md).`);
  }
}
write(path.join(DIST, "assets/site.css"), STYLES);
fs.copyFileSync(path.join(ROOT, "src", "calc-mini.js"), path.join(DIST, "assets", "calc-mini.js"));
fs.copyFileSync(path.join(ROOT, "src", "consent.js"), path.join(DIST, "assets", "consent.js"));

// 1) Portada + app
const faqCtx = vm.createContext({}); const FAQ = vm.runInContext(SRC("faq.js") + "\n;FAQ", faqCtx);
const HOME_TITLE = "HorahFlow · Controla tus suscripciones y gastos desde tu correo";
const HOME_DESC = "HorahFlow lee los recibos de tu correo y encuentra suscripciones olvidadas, subidas de precio y cobros duplicados. Descubre cuánto puedes ahorrar.";
const BUILD_ID = Date.now().toString(36);
const appConfig = { build: BUILD_ID, googleClientId: CFG.googleClientId, supabaseUrl: CFG.supabaseUrl, supabaseAnonKey: CFG.supabaseAnonKey, stripe: CFG.stripe, legal: CFG.legal, offer: CFG.offer || null };
const postsMeta = posts.slice(0, 6).map(p => ({ slug: p.slug, title: p.title, short: p.short, description: p.description, tag: p.tag, image: p.image, imageAlt: p.imageAlt, dateText: fmtDate(p.date), min: p.min }));
const homeLd = { "@context": "https://schema.org", "@graph": [
  { "@type": "Organization", "@id": SITE + "/#org", name: "HorahFlow", url: SITE + "/", logo: `${SITE}/assets/logo.png`, email: "hola@horahflow.com" },
  { "@type": "WebSite", "@id": SITE + "/#web", url: SITE + "/", name: "HorahFlow", inLanguage: "es", publisher: { "@id": SITE + "/#org" } },
  { "@type": "SoftwareApplication", name: "HorahFlow", url: SITE + "/", applicationCategory: "FinanceApplication", operatingSystem: "Web", inLanguage: "es",
    description: HOME_DESC,
    offers: [
      { "@type": "Offer", name: "Gratis", price: "0", priceCurrency: "EUR" },
      { "@type": "Offer", name: "Pro", price: "3.99", priceCurrency: "EUR" },
      { "@type": "Offer", name: "Empresas", price: "18.99", priceCurrency: "EUR" } ] },
  { "@type": "FAQPage", mainEntity: FAQ.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) } ] };
const home = `<!DOCTYPE html>
<html lang="es">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
${metaTags({ title: HOME_TITLE, description: HOME_DESC, canonical: SITE + "/", ogImage: `${SITE}/assets/og.png` })}
${HEAD_COMMON}
<style>
${STYLES}
</style>
<script type="application/ld+json">${jsonld(homeLd)}</script>
</head>
<body>
<div id="root"><noscript><div class="wrap" style="padding:60px 24px"><h1>HorahFlow</h1><p>${esc(HOME_DESC)}</p><p>Necesitas activar JavaScript para usar la aplicación.</p><p><a href="/blog/">Leer el blog</a></p></div></noscript></div>
<script>
window.HF_CONFIG = ${JSON.stringify(appConfig)};
window.HF_LOGO = "${dataUri("assets/logo.png")}";
window.HF_LOGO_FULL = "${dataUri("assets/logo-full.png")}";
window.HF_POSTS = ${JSON.stringify(postsMeta).replace(/</g, "\\u003c")};
</script>
<script>
${SRC("engine.js")}
</script>
<script>
${SRC("core.js")}
${SRC("faq.js")}
${SRC("site.js")}
${SRC("legal.js")}
${SRC("app.js")}
</script>
</body>
</html>
`;
write(path.join(DIST, "index.html"), home);
write(path.join(DIST, "version.json"), JSON.stringify({ build: BUILD_ID }));

// 2) Blog
write(path.join(DIST, "blog/index.html"), page({
  title: "Blog de ahorro y suscripciones | HorahFlow",
  description: "Ideas prácticas para ahorrar sin hojas de cálculo: suscripciones que no usas, subidas de precio, gasto hormiga, alternativas gratuitas y privacidad.",
  canonical: `${SITE}/blog/`,
  ld: { "@context": "https://schema.org", "@type": "Blog", name: "Blog de HorahFlow", url: `${SITE}/blog/`, inLanguage: "es",
    blogPost: posts.slice(0, 20).map(p => ({ "@type": "BlogPosting", headline: p.title, url: `${SITE}/blog/${p.slug}/`, datePublished: p.date })) },
  body: `<section class="wrap blog-top">
  <span class="kicker">Blog</span>
  <h1>Ideas para que tu dinero no se escape</h1>
  <p class="sub" style="margin-bottom:40px">Suscripciones, ahorro y privacidad, sin hojas de cálculo.</p>
  <div class="blog-grid">
      ${posts.map(card).join("\n      ")}
  </div>
</section>`,
}));
posts.forEach(p => {
  const url = `${SITE}/blog/${p.slug}/`;
  const og = SITE + p.image;
  const related = posts.filter(q => q !== p).sort((a, b) => (b.tag === p.tag) - (a.tag === p.tag)).slice(0, 3);
  write(path.join(DIST, `blog/${p.slug}/index.html`), page({
    title: pageTitle(p.seoTitle || p.title), description: p.description, canonical: url, ogType: "article", ogImage: og,
    extraHead: `<meta property="article:published_time" content="${p.date}">\n<meta property="article:section" content="${esc(p.tag)}">\n`,
    ld: { "@context": "https://schema.org", "@graph": [
      { "@type": "BlogPosting", headline: p.title, description: p.description, datePublished: p.date, dateModified: p.updated || p.date,
        inLanguage: "es", wordCount: p.words, articleSection: p.tag, image: og, mainEntityOfPage: url,
        author: { "@type": "Organization", name: "HorahFlow", url: SITE + "/" },
        publisher: { "@type": "Organization", name: "HorahFlow", logo: { "@type": "ImageObject", url: `${SITE}/assets/logo.png` } } },
      { "@type": "BreadcrumbList", itemListElement: [
        { "@type": "ListItem", position: 1, name: "Inicio", item: SITE + "/" },
        { "@type": "ListItem", position: 2, name: "Blog", item: `${SITE}/blog/` },
        { "@type": "ListItem", position: 3, name: p.title, item: url } ] } ] },
    body: `<article class="article">
  <nav class="crumbs" aria-label="Ruta"><a href="/">Inicio</a> / <a href="/blog/">Blog</a> / <span>${esc(p.tag)}</span></nav>
  <span class="kicker">${esc(p.tag)}</span>
  <h1>${esc(p.title)}</h1>
  <div class="meta"><time datetime="${p.date}">${fmtDate(p.date)}</time>${p.updated && p.updated !== p.date ? ` · Actualizado el <time datetime="${p.updated}">${fmtDate(p.updated)}</time>` : ""} · ${p.min} min de lectura</div>
  <figure class="post-hero">${imgTag(p.image, p.imageAlt, true)}${p.imageCaption ? `<figcaption>${esc(p.imageCaption)}</figcaption>` : ""}</figure>
  <div class="content">
${(p.html.includes(CALC_MARK) ? p.html : p.html + "\n" + CALC_MARK).replace(CALC_MARK, calcWidget(p.slug)).replaceAll('href="/#registro"', `href="/?${utm(p.slug, "cta")}#registro"`)}
  </div>
  <a class="hero-calc" href="/calculadora-suscripciones/" style="margin-top:40px"><span class="nav-free">Gratis</span> Calcula cuánto pagas al año en suscripciones, sin registro ${"→"}</a>
  <div class="cta-band" style="margin-top:48px;padding:36px"><div><h2 style="font-size:26px">¿Cuánto se te escapa a ti?</h2><p>Conecta tu correo y lo sabrás en un minuto. Gratis.</p></div><a class="btn btn-green" href="/?${utm(p.slug, "banda")}#registro">Empezar gratis</a></div>
</article>
<script src="/assets/calc-mini.js" defer></script>
${related.length ? `<section class="wrap related" style="max-width:1160px;margin-top:64px"><h2 style="font-size:24px;letter-spacing:-.02em;margin-bottom:20px">Sigue leyendo</h2><div class="blog-grid">${related.map(card).join("")}</div></section>` : ""}`,
  }));
});

// 3) Textos legales
const LEGAL_DESC = {
  privacidad: "Qué datos trata HorahFlow, para qué, con qué proveedores y cómo ejercer tus derechos según el RGPD.",
  cookies: "Qué cookies usa HorahFlow: las técnicas para que la web funcione y, solo si las aceptas, las de Meta para medir nuestros anuncios. Nunca dentro de tu cuenta.",
  terminos: "Condiciones de uso y contratación de HorahFlow: planes, precios con IVA, cancelación y devoluciones en 14 días.",
  "aviso-legal": "Datos del titular de horahflow.com y condiciones de uso del sitio web.",
};
const legalPages = [];
for (const key of Object.keys(LEGAL_SLUG)) {
  if (key === "aviso-legal" && !L.legalComplete()) continue;
  const slug = LEGAL_SLUG[key], url = `${SITE}/${slug}/`, doc = L.LEGAL[key];
  legalPages.push(url);
  write(path.join(DIST, slug, "index.html"), page({
    title: pageTitle(doc.title), description: LEGAL_DESC[key], canonical: url,
    ld: { "@context": "https://schema.org", "@type": "WebPage", name: doc.title, url, inLanguage: "es" },
    body: `<article class="article"><nav class="crumbs"><a href="/">Inicio</a> / <span>${esc(doc.title)}</span></nav>
  <h1>${esc(doc.title)}</h1><div class="meta">Última actualización: ${esc(L.LEGAL_UPDATED)}</div>
  <div class="content">${fixLegalLinks(doc.html())}</div></article>`,
  }));
}

// 3b) Página de seguridad (contenido en src/seguridad.html)
const SV = (d) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const SEC_ICONS = {
  key: SV('<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>'),
  lock: SV('<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>'),
  eu: SV('<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 4 10 15 15 0 0 1-4 10 15 15 0 0 1-4-10 15 15 0 0 1 4-10z"/>'),
  eye: SV('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  eyeoff: SV('<path d="M17.9 17.9A10 10 0 0 1 12 19c-6.5 0-10-7-10-7a18 18 0 0 1 5.1-5.9M9.9 5.2A9 9 0 0 1 12 5c6.5 0 10 7 10 7a18 18 0 0 1-2.2 3.2M1 1l22 22"/>'),
  users: SV('<path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8"/>'),
  filter: SV('<path d="M22 3H2l8 9.5V19l4 2v-8.5L22 3z"/>'),
  card: SV('<rect x="1" y="4" width="22" height="16" rx="2"/><path d="M1 10h22"/>'),
  toggle: SV('<rect x="1" y="5" width="22" height="14" rx="7"/><circle cx="16" cy="12" r="3"/>'),
  alert: SV('<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M12 8v4M12 16h.01"/>'),
  trash: SV('<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="m9 13 2 2 4-4"/>'),
};
const SEC_HTML = SRC("seguridad.html").replace(/\{\{(\w+)\}\}/g, (m, k) => SEC_ICONS[k] || m);
write(path.join(DIST, "seguridad", "index.html"), page({
  title: "Seguridad y privacidad: así protegemos tus datos | HorahFlow",
  description: "Sin contraseñas de tu banco ni de tu correo, cifrado AES-256 y servidores en la UE. Mira paso a paso qué pasa con tus recibos en HorahFlow.",
  canonical: `${SITE}/seguridad/`,
  ld: { "@context": "https://schema.org", "@type": "WebPage", name: "Seguridad y privacidad en HorahFlow", url: `${SITE}/seguridad/`, inLanguage: "es" },
  body: SEC_HTML,
}));

// 3c) Calculadora de suscripciones (contenido en src/calculadora.html)
write(path.join(DIST, "calculadora-suscripciones", "index.html"), page({
  title: "Calculadora de suscripciones: cuánto pagas al año (2026)",
  description: "Marca tus suscripciones (Netflix, Spotify, Disney+, HBO Max, iCloud…) y descubre cuánto pagas al mes, al año y en 10 años. Gratis, sin registro y con precios de España de 2026.",
  canonical: `${SITE}/calculadora-suscripciones/`,
  ld: { "@context": "https://schema.org", "@type": "WebApplication", name: "Calculadora de suscripciones de HorahFlow", url: `${SITE}/calculadora-suscripciones/`, applicationCategory: "FinanceApplication", operatingSystem: "Web", inLanguage: "es", offers: { "@type": "Offer", price: "0", priceCurrency: "EUR" } },
  body: SRC("calculadora.html"),
}));

// 4) Sitemap, robots, RSS, IndexNow
const urls = [{ loc: SITE + "/", lastmod: posts[0]?.date || TODAY }, { loc: `${SITE}/blog/`, lastmod: posts[0]?.date || TODAY },
  ...posts.map(p => ({ loc: `${SITE}/blog/${p.slug}/`, lastmod: p.updated || p.date })),
  ...legalPages.map(u => ({ loc: u, lastmod: "2026-11-13" })), { loc: `${SITE}/seguridad/`, lastmod: "2026-11-13" }, { loc: `${SITE}/calculadora-suscripciones/`, lastmod: "2026-11-14" }];
write(path.join(DIST, "sitemap.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map(u => `  <url><loc>${u.loc}</loc><lastmod>${u.lastmod}</lastmod></url>`).join("\n")}
</urlset>
`);
// Página 404 propia (Vercel la sirve para cualquier dirección que no exista)
write(path.join(DIST, "404.html"), page({
  title: "Página no encontrada | HorahFlow", description: "Esta página no existe. Vuelve al inicio de HorahFlow o lee nuestras guías.", canonical: `${SITE}/`,
  extraHead: '<meta name="robots" content="noindex">\n', ld: { "@context": "https://schema.org", "@type": "WebPage", name: "Página no encontrada" },
  body: `<section class="block"><div class="wrap" style="max-width:640px;text-align:center;padding:40px 0 20px">
  <span class="kicker">Error 404</span><h1 class="title" style="margin:10px 0 14px">Esta página se nos ha escapado</h1>
  <p class="sub" style="margin:0 auto 26px">Puede que el enlace esté mal escrito o que la página ya no exista. Lo que sí sigue aquí es todo lo demás:</p>
  <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap"><a class="btn btn-dark" href="/">Ir al inicio</a><a class="btn btn-ghost" href="/blog/">Leer las guías</a><a class="btn btn-ghost" href="/#demo">Ver la demo</a></div>
</div></section>`
}));
write(path.join(DIST, "robots.txt"), `User-agent: *\nAllow: /\nDisallow: /sb/\n\nSitemap: ${SITE}/sitemap.xml\n`);
write(path.join(DIST, "blog/feed.xml"), `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0"><channel>
<title>Blog de HorahFlow</title><link>${SITE}/blog/</link><description>Ideas para ahorrar: suscripciones, gasto hormiga y privacidad.</description><language>es</language>
${posts.slice(0, 30).map(p => `<item><title>${esc(p.title)}</title><link>${SITE}/blog/${p.slug}/</link><guid>${SITE}/blog/${p.slug}/</guid><pubDate>${new Date(p.date + "T08:00:00Z").toUTCString()}</pubDate><description>${esc(p.description)}</description></item>`).join("\n")}
</channel></rss>
`);
if (CFG.indexNowKey) {
  write(path.join(DIST, `${CFG.indexNowKey}.txt`), CFG.indexNowKey);
  if (process.env.VERCEL_ENV === "production") {
    const since = new Date(Date.now() - 3 * 864e5).toISOString().slice(0, 10);
    const fresh = urls.filter(u => u.lastmod >= since).map(u => u.loc);
    if (fresh.length) {
      try {
        const r = await fetch("https://api.indexnow.org/indexnow", { method: "POST", headers: { "Content-Type": "application/json; charset=utf-8" },
          body: JSON.stringify({ host: new URL(SITE).host, key: CFG.indexNowKey, keyLocation: `${SITE}/${CFG.indexNowKey}.txt`, urlList: fresh }) });
        console.log(`IndexNow: ${fresh.length} URL(s) enviadas → HTTP ${r.status}`);
      } catch (e) { console.log("IndexNow: no se pudo avisar (no pasa nada):", e.message); }
    }
  }
}

const pending = all.length - posts.length;
console.log(`✓ ${posts.length} artículos publicados${pending ? ` · ${pending} en borrador o programados` : ""} · ${legalPages.length} páginas legales → dist/`);
