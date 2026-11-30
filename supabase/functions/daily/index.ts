// HorahFlow · Avisos diarios por correo (planes Pro y Empresas)
// El día 1, informe del mes anterior (E.monthReport): total, % frente al mes previo, fijos vs puntuales y categorías.
// La llama pg_cron cada mañana. Para cada usuario de pago:
//  · aviso de los cobros que llegan en los próximos días (según «Avisar X días antes»)
//  · alerta de fugas nuevas: cobros duplicados, subidas de precio y pruebas que pasan a pago
//  · el día 1 de cada mes, resumen del mes
//  · latido del reenvío: recibo de prueba si una dirección lleva días sin recibir nada, y aviso si no vuelve
// Protegida con la clave CRON_KEY (private.config). Secretos: RESEND_API_KEY.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";
import { loadEngine } from "./engine-loader.ts";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const HISTORY: Record<string, number> = { free: 3, pro: 24, business: 36 };
const FROM = "HorahFlow <avisos@horahflow.com>";
const SITE = "https://horahflow.com";
const DAY = 86400000;
const json = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { "Content-Type": "application/json" } });

async function secret(name: string): Promise<string | undefined> {
  const v = Deno.env.get(name);
  if (v) return v;
  const { data } = await db.rpc("get_private_config", { k: name });
  return data ?? undefined;
}
const esc = (s: unknown) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]!));
const madrid = (d: Date) => new Date(d.toLocaleString("en-US", { timeZone: "Europe/Madrid" }));
const dayStart = (d: Date) => { const x = madrid(d); x.setHours(0, 0, 0, 0); return x; };
const fmtDay = (d: Date) => d.toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long", timeZone: "Europe/Madrid" });
function hash(s: string) { let h = 5381; for (let i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); }
function snippet(text: string) {
  text = String(text || "").replace(/\s+/g, " ");
  if (text.length <= 700) return text;
  const m = text.search(/(total|importe|amount|cargo|charged|pagad|paid)[^€$£]{0,40}(€|EUR|\$|£|\d)/i);
  const i = m > -1 ? m : Math.max(0, text.search(/\d+[.,]\d{2}\s?(€|EUR)|(€|\$|£)\s?\d/i));
  const hint = (text.match(/[^.]{0,80}(suscripci[oó]n|subscription|mensual|monthly|anual|annual|yearly|renovaci[oó]n|renewal|prueba gratuita|free trial)[^.]{0,80}/i) || [""])[0];
  return (hint + " … " + text.slice(Math.max(0, i - 200), i + 300)).trim();
}

function layout(title: string, intro: string, inner: string) {
  return `<!doctype html><html lang="es"><body style="margin:0;background:#F7F7FA;font-family:-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#16151F">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F7FA;padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#fff;border:1px solid #ECEBF1;border-radius:16px">
<tr><td style="padding:26px 28px 8px"><img src="${SITE}/assets/logo-full.png" alt="HorahFlow" height="26" style="height:26px;width:auto;display:block"></td></tr>
<tr><td style="padding:10px 28px 0"><h1 style="font-size:21px;line-height:1.3;margin:0 0 8px">${title}</h1><p style="margin:0 0 18px;color:#6B6880;font-size:15px;line-height:1.5">${intro}</p></td></tr>
<tr><td style="padding:0 28px">${inner}</td></tr>
<tr><td style="padding:22px 28px 26px"><a href="${SITE}/#app" style="display:inline-block;background:#16151F;color:#fff;text-decoration:none;font-weight:700;font-size:15px;padding:12px 20px;border-radius:999px">Abrir HorahFlow</a></td></tr>
</table>
<p style="max-width:560px;color:#9A97AB;font-size:12px;line-height:1.5;margin:14px auto 0">Recibes este correo porque tienes activados los avisos de HorahFlow. Puedes cambiarlos o desactivarlos en <a href="${SITE}/#app-ajustes" style="color:#6B6880">Ajustes</a>.</p>
</td></tr></table></body></html>`;
}
const row = (left: string, sub: string, right: string, color = "#16151F") =>
  `<tr><td style="padding:11px 0;border-top:1px solid #ECEBF1"><b style="font-size:15px">${left}</b><div style="color:#6B6880;font-size:13px;margin-top:2px">${sub}</div></td><td align="right" style="padding:11px 0;border-top:1px solid #ECEBF1;font-weight:800;font-size:15px;white-space:nowrap;color:${color}">${right}</td></tr>`;
const table = (rows: string) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:6px">${rows}</table>`;
const h2 = (t: string) => `<p style="margin:18px 0 4px;font-size:12px;font-weight:800;letter-spacing:.08em;text-transform:uppercase;color:#2F8F5B">${t}</p>`;

async function send(apiKey: string, to: string, subject: string, html: string, text: string, idem: string) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": idem.slice(0, 256) },
    body: JSON.stringify({ from: FROM, to: [to], subject, html, text, headers: { "List-Unsubscribe": `<${SITE}/#app-ajustes>` } }),
  });
  if (!r.ok) throw new Error("Resend " + r.status + " " + (await r.text()).slice(0, 200));
}

// deno-lint-ignore no-explicit-any
async function processUser(E: any, apiKey: string, p: any, now: Date, opts: { dry: boolean; force?: boolean }) {
  const { data: ud } = await db.from("user_data").select("state,prefs").eq("user_id", p.id).maybeSingle();
  const prefs = Object.assign({ usage: {}, cancelled: {}, ignored: {}, alertDays: 3 }, ud?.state?.prefs || {}, ud?.prefs || {});
  if (prefs.emailAlerts === false && prefs.monthlyDigest === false) return { skipped: "avisos desactivados" };
  const stored = (ud?.state?.emails || []) as unknown[];
  const { data: pend } = await db.from("inbound_emails").select("resend_id,from_addr,subject,received_at,body").eq("user_id", p.id).limit(3000);
  const extra = (pend || []).map((x) => ({ id: x.resend_id, from: x.from_addr, subject: x.subject, date: x.received_at, body: snippet(x.body) }))
    .filter((m) => E.toCharge(m));
  const cutoff = new Date(now); cutoff.setMonth(cutoff.getMonth() - (HISTORY[p.plan] || 24));
  // deno-lint-ignore no-explicit-any
  const emails = [...stored, ...extra].filter((e: any) => new Date(e.date) >= cutoff);
  if (!emails.length && !(prefs.manual || []).length) return { skipped: "sin recibos" };
  const a = E.analyze(emails, prefs, now);
  const today = dayStart(now);
  const alertDays = Math.max(1, Math.min(14, Number(prefs.alertDays) || 3));

  // deno-lint-ignore no-explicit-any
  const items: { key: string; kind: string; name: string; html: string; text: string }[] = [];
  if (prefs.emailAlerts !== false) {
    for (const s of a.active) {
      const d = Math.round((dayStart(new Date(s.next)).getTime() - today.getTime()) / DAY);
      if (d < 0 || d > alertDays) continue;
      const when = d === 0 ? "hoy" : d === 1 ? "mañana" : `el ${fmtDay(new Date(s.next))}`;
      items.push({ key: `cobro|${s.key}|${new Date(s.next).toISOString().slice(0, 10)}`, kind: "cobro", name: s.merchant,
        html: row(esc(s.merchant), `Se cobra ${esc(when)}${s.variable ? " (importe aproximado)" : ""}${s.note ? " · " + esc(s.note) : ""}${s.left ? ` · ${s.left === 1 ? "último pago" : `quedan ${s.left} pagos`}` : ""}`, s.noAmount ? "" : esc(E.fmt(s.amount))),
        text: `· ${s.merchant}: ${s.noAmount ? "" : E.fmt(s.amount) + ", "}se cobra ${when}${s.note ? " (" + s.note + ")" : ""}` });
    }
    // deno-lint-ignore no-explicit-any
    for (const l of a.leaks.filter((l: any) => ["duplicado", "subida", "prueba"].includes(l.type)).slice(0, 6)) {
      items.push({ key: `fuga|${l.type}|${l.key}|${hash(l.detail)}`, kind: "fuga", name: l.merchant,
        html: row(esc(l.title), esc(l.detail), l.saving ? esc(E.fmt(l.saving)) + "/mes" : "", "#C2412D"),
        text: `· ${l.title}. ${l.detail}` });
    }
  }
  const ym = today.toISOString().slice(0, 7);
  const digestKey = `resumen|${ym}`;
  const wantDigest = prefs.monthlyDigest !== false && (madrid(now).getDate() === 1 || opts.force);

  const keys = [...items.map((i) => i.key), ...(wantDigest ? [digestKey] : [])];
  if (!keys.length) return { sent: 0 };
  const { data: done } = await db.from("alert_log").select("key").eq("user_id", p.id).in("key", keys);
  const doneSet = new Set((done || []).map((d) => d.key));
  const fresh = items.filter((i) => !doneSet.has(i.key));
  const digest = wantDigest && !doneSet.has(digestKey);
  const out: Record<string, unknown> = { cobros: fresh.filter((i) => i.kind === "cobro").length, fugas: fresh.filter((i) => i.kind === "fuga").length, digest };
  if (opts.dry) { const md = madrid(now), r = E.monthReport(a, md.getMonth() === 0 ? md.getFullYear() - 1 : md.getFullYear(), (md.getMonth() + 11) % 12, now); return { ...out, dry: true, items: fresh.map((i) => i.text), month: { label: r.label, total: r.total, delta: r.delta, subs: r.subs, one: r.one } }; }

  const name = esc((p.name || "").split(" ")[0] || "");
  if (fresh.length) {
    const cobros = fresh.filter((i) => i.kind === "cobro"), fugas = fresh.filter((i) => i.kind === "fuga");
    const total = a.active.filter((s: { next: string }) => cobros.some((c) => c.key.includes(`|${new Date(s.next).toISOString().slice(0, 10)}`)))
      .reduce((t: number, s: { amount: number }) => t + s.amount, 0);
    const subject = cobros.length
      ? (cobros.length === 1 ? `Aviso: ${cobros[0].name} te cobra pronto` : `Aviso: ${cobros.length} cobros en los próximos días`)
      : (fugas.length === 1 ? "HorahFlow ha encontrado una fuga nueva" : `HorahFlow ha encontrado ${fugas.length} fugas nuevas`);
    const inner = (cobros.length ? h2("Próximos cobros") + table(cobros.map((c) => c.html).join("")) : "") +
      (fugas.length ? h2("Fugas nuevas") + table(fugas.map((c) => c.html).join("")) : "");
    const intro = cobros.length
      ? `${name ? name + ", e" : "E"}stos cobros llegan en los próximos ${alertDays} días${cobros.length > 1 ? ` (${esc(E.fmt(total))} en total)` : ""}. Si no quieres alguno, aún estás a tiempo de cancelarlo.`
      : `${name ? name + ", h" : "H"}emos detectado algo en tus recibos que conviene revisar.`;
    await send(apiKey, p.email, subject, layout(cobros.length ? "Tienes cobros a la vista" : "Fugas nuevas en tus gastos", intro, inner),
      `${subject}\n\n${fresh.map((i) => i.text).join("\n")}\n\nAbre HorahFlow: ${SITE}/#app\nCambia tus avisos en Ajustes: ${SITE}/#app-ajustes`, `hf-${p.id}-${fresh.map((i) => i.key).join(",")}`);
    await db.from("alert_log").insert(fresh.map((i) => ({ user_id: p.id, key: i.key })));
    await new Promise((r) => setTimeout(r, 600));
  }
  if (digest) {
    const t = a.totals;
    // Informe del mes que acaba de terminar, comparado con el anterior
    const md = madrid(now), py = md.getMonth() === 0 ? md.getFullYear() - 1 : md.getFullYear(), pm = (md.getMonth() + 11) % 12;
    const r = E.monthReport(a, py, pm, now);
    const mes = r.label + " de " + r.year;
    const pill = (d: number | null, big = false) => d === null || d === undefined ? "" : d === 0
      ? `<span style="display:inline-block;background:#F1F0F5;color:#3D3A4F;border-radius:999px;padding:${big ? "5px 12px" : "2px 8px"};font-size:${big ? 14 : 12}px;font-weight:700">= igual</span>`
      : `<span style="display:inline-block;background:${d > 0 ? "#FCE9E6" : "#E7F5EC"};color:${d > 0 ? "#C2412D" : "#2F8F5B"};border-radius:999px;padding:${big ? "5px 12px" : "2px 8px"};font-size:${big ? 14 : 12}px;font-weight:700;white-space:nowrap">${d > 0 ? "▲" : "▼"} ${Math.abs(d)} %${big ? " vs " + esc(r.prevLabel) : ""}</span>`;
    const bar = (pct: number, color: string, h = 10) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-radius:99px;overflow:hidden;background:#F1F0F5"><tr>${pct > 0 ? `<td width="${Math.max(2, pct)}%" style="background:${color};height:${h}px;font-size:0;line-height:0">&nbsp;</td>` : ""}<td style="height:${h}px;font-size:0;line-height:0">&nbsp;</td></tr></table>`;
    const split = r.total > 0 ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="border-radius:99px;overflow:hidden;margin:6px 0 10px"><tr>${r.subsShare ? `<td width="${r.subsShare}%" style="background:#3D3A4F;height:14px;font-size:0">&nbsp;</td>` : ""}${r.oneShare ? `<td width="${r.oneShare}%" style="background:#8FD6A3;height:14px;font-size:0">&nbsp;</td>` : ""}</tr></table>` : "";
    const diffTxt = r.delta === null ? "Es tu primer mes completo con gastos registrados."
      : r.diff > 0 ? `Gastaste <b>${esc(E.fmt(r.diff))} más</b> que en ${esc(r.prevLabel)}.` : r.diff < 0 ? `Gastaste <b>${esc(E.fmt(-r.diff))} menos</b> que en ${esc(r.prevLabel)}. ¡Bien!` : `Gastaste lo mismo que en ${esc(r.prevLabel)}.`;
    const b = r.biggest;
    const why = b && Math.abs(b.diff) >= 1 && r.delta !== null ? ` El mayor cambio, en <b>${esc(b.label)}</b> (${b.diff > 0 ? "+" : "−"}${esc(E.fmt(Math.abs(b.diff)))}).` : "";
    const hero = `<p style="margin:0;color:#6B6880;font-size:13px;font-weight:700">Gastaste en ${esc(r.label)}</p>
<p style="margin:2px 0 8px;font-size:36px;font-weight:800;letter-spacing:-.02em">${esc(E.fmt(r.total))}</p>${pill(r.delta, true)}
<p style="margin:12px 0 4px;font-size:15px;line-height:1.5">${diffTxt}${why}</p>${split}
${table(row("Suscripciones y cobros fijos", `${r.subsShare} % del mes ${pill(r.deltaSubs)}`, esc(E.fmt(r.subs))) + row("Compras y pagos puntuales", `${r.oneShare} % del mes ${pill(r.deltaOne)}`, esc(E.fmt(r.one))))}`;
    const cats = r.cats.filter((c: { amount: number }) => c.amount > 0).slice(0, 6).map((c: { label: string; color: string; amount: number; share: number; delta: number | null }) =>
      `<tr><td style="padding:8px 0;border-top:1px solid #ECEBF1;font-size:14px;font-weight:600;width:38%"><span style="display:inline-block;width:9px;height:9px;border-radius:3px;background:${c.color};margin-right:6px"></span>${esc(c.label)}</td>
<td width="34%" style="padding:8px 10px;border-top:1px solid #ECEBF1;width:34%">${bar(c.share, c.color)}</td>
<td align="right" style="padding:8px 0;border-top:1px solid #ECEBF1;font-size:14px;font-weight:800;white-space:nowrap">${esc(E.fmt(c.amount))}<div style="color:#9A97AB;font-size:11px;font-weight:600">${c.share} % ${pill(c.delta)}</div></td></tr>`).join("");
    const top = r.top.slice(0, 3).map((x: { merchant: string; amount: number; rec: boolean; count: number }) => row(esc(x.merchant), (x.rec ? "Fijo" : "Puntual") + (x.count > 1 ? ` · ${x.count} cargos` : ""), esc(E.fmt(x.amount)))).join("");
    const inner = hero + (cats ? h2("Por categoría") + `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:6px">${cats}</table>` : "") +
      (top ? h2("En qué se fue más dinero") + table(top) : "") +
      (r.newSubs.length ? h2("Cobros fijos nuevos") + `<p style="margin:4px 0 0;font-size:14px;line-height:1.5">${r.newSubs.map(esc).join(", ")}. Revisa que los quieras.</p>` : "") +
      h2("Tus fijos ahora") + table(row("Pagas en recurrentes", `${a.active.length} activos · ${esc(E.fmt(t.yearlyRec))} al año`, esc(E.fmt(t.monthlyRec)) + "/mes") +
        (t.yearlyPotential > 0 ? row("Puedes ahorrar", `${a.leaks.length} fugas detectadas`, esc(E.fmt(t.yearlyPotential)) + "/año", "#2F8F5B") : ""));
    const subj = `Tu resumen de ${r.label}: ${E.fmt(r.total)}${r.delta !== null && r.delta !== 0 ? ` (${r.delta > 0 ? "+" : "−"}${Math.abs(r.delta)} % vs ${r.prevLabel})` : ""}`;
    await send(apiKey, p.email, subj, layout(`Tu resumen de ${esc(mes)}`, `${name ? name + ", a" : "A"}sí fue tu mes: lo que gastaste, en qué y cómo se compara con ${esc(r.prevLabel)}.`, inner),
      `Tu resumen de ${mes}\nGastaste: ${E.fmt(r.total)}${r.delta !== null ? ` (${r.delta > 0 ? "+" : ""}${r.delta} % vs ${r.prevLabel})` : ""}\nSuscripciones y fijos: ${E.fmt(r.subs)} (${r.subsShare} %)\nCompras puntuales: ${E.fmt(r.one)} (${r.oneShare} %)\n${r.cats.filter((c: { amount: number }) => c.amount > 0).slice(0, 6).map((c: { label: string; amount: number; share: number }) => `· ${c.label}: ${E.fmt(c.amount)} (${c.share} %)`).join("\n")}\n\n${SITE}/#app-mes`, `hf-${p.id}-${digestKey}`);
    await db.from("alert_log").insert({ user_id: p.id, key: digestKey });
  }
  return { ...out, sent: (fresh.length ? 1 : 0) + (digest ? 1 : 0) };
}

// ---------- Latido del reenvío ----------
// Si una dirección lleva días sin recibir nada, mandamos un «recibo de prueba» al correo de origen.
// Si al día siguiente no ha vuelto (inbound marca test_ok_at), avisamos al usuario de que su reenvío no funciona.
async function sendTest(apiKey: string, addr: { id: string; source_email: string }) {
  const nonce = [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(36).padStart(2, "0")).join("").slice(0, 14);
  await db.from("inbound_addresses").update({ test_nonce: nonce, test_sent_at: new Date().toISOString() }).eq("id", addr.id);
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": `fwdtest-${addr.id}-${nonce}` },
    body: JSON.stringify({ from: FROM, to: [addr.source_email], subject: `Recibo de prueba de HorahFlow [HF-TEST:${nonce}]`,
      html: `<div style="font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;max-width:520px;color:#16151F;line-height:1.5"><p><b>Recibo de prueba de HorahFlow</b></p><p>Es una comprobación automática de que tu correo reenvía bien tus recibos a HorahFlow. No tienes que hacer nada y puedes borrar este correo.</p></div>`,
      text: "Recibo de prueba de HorahFlow. Es una comprobación automática de que tu correo reenvía bien tus recibos. No tienes que hacer nada." }),
  });
  if (!r.ok) throw new Error("Resend " + r.status);
}
// deno-lint-ignore no-explicit-any
async function heartbeat(apiKey: string, now: Date, dry: boolean, only?: string, forceTest = false) {
  let q = db.from("inbound_addresses").select("id,user_id,token,source_email,last_seen_at,confirmed_at,test_sent_at,test_ok_at,test_alerted_at").not("source_email", "is", null).not("confirmed_at", "is", null);
  if (only) q = q.eq("user_id", only);
  const { data: addrs } = await q.limit(5000);
  const out: Record<string, string> = {};
  for (const a of addrs || []) {
    try {
      const t = now.getTime(), sent = a.test_sent_at ? new Date(a.test_sent_at).getTime() : 0;
      const pending = sent && (!a.test_ok_at || new Date(a.test_ok_at).getTime() < sent);
      const seen = new Date(a.last_seen_at || a.confirmed_at).getTime();
      if (pending && t - sent > 3 * 3600000) {
        if (a.test_alerted_at) { out[a.id] = "roto (ya avisado)"; continue; }
        out[a.id] = "roto: aviso";
        if (dry) continue;
        const { data: p } = await db.from("profiles").select("email,name").eq("id", a.user_id).maybeSingle();
        if (!p?.email) continue;
        const nm = esc((p.name || "").split(" ")[0] || "");
        const inner = `<p style="margin:0 0 12px;font-size:15px;line-height:1.5">Ayer mandamos un <b>recibo de prueba</b> a <b>${esc(a.source_email)}</b> y no nos ha llegado de vuelta. Eso significa que tus recibos nuevos tampoco están llegando, y HorahFlow no puede ver tus gastos al día.</p>
<p style="margin:0 0 6px;font-size:15px;font-weight:700">Cómo arreglarlo en Gmail (2 minutos):</p>
<ol style="margin:0 0 12px;padding-left:20px;font-size:15px;line-height:1.6"><li>Abre Gmail en el ordenador › <b>Ajustes</b> › <b>Ver todos los ajustes</b>.</li><li>En <b>Reenvío y correo POP/IMAP</b>, comprueba que la dirección <b>${esc(a.token)}@recibos.horahflow.com</b> sigue ahí.</li><li>En <b>Filtros y direcciones bloqueadas</b>, comprueba que hay un filtro que reenvía a esa dirección. Si no está, créalo de nuevo desde HorahFlow › Correos.</li></ol>
<p style="margin:0;font-size:15px;line-height:1.5">Mientras tanto, puedes reenviar a mano cualquier recibo a <b>${esc(a.token)}@recibos.horahflow.com</b>.</p>`;
        await send(apiKey, p.email, "Tus recibos no nos están llegando", layout("Tu reenvío de recibos no funciona", `${nm ? nm + ", t" : "T"}e escribimos porque es importante: sin el reenvío, tus gastos no se actualizan.`, inner),
          `Tu reenvío de recibos no funciona.\nAyer mandamos un recibo de prueba a ${a.source_email} y no ha vuelto. Revisa en Gmail › Ajustes › Reenvío y Filtros que siga el reenvío a ${a.token}@recibos.horahflow.com.\n${SITE}/#app-correos`, `hf-fwdbroken-${a.id}-${sent}`);
        await db.from("inbound_addresses").update({ test_alerted_at: now.toISOString() }).eq("id", a.id);
      } else if ((forceTest && only && !dry) || (!pending && t - seen >= 5 * DAY && t - sent >= 5 * DAY)) {
        out[a.id] = "sin actividad: prueba";
        if (!dry) await sendTest(apiKey, a);
      } else out[a.id] = pending ? "prueba en curso" : "ok";
    } catch (e) { console.error("latido", a.id, e); out[a.id] = "error"; }
  }
  return out;
}

Deno.serve(async (req) => {
  const key = await secret("CRON_KEY");
  if (!key || req.headers.get("x-cron-key") !== key) return json({ error: "no autorizado" }, 401);
  const opts = await req.json().catch(() => ({}));
  const apiKey = (await secret("RESEND_API_KEY")) || "";
  if (!apiKey && !opts.dry) return json({ error: "Falta RESEND_API_KEY" }, 503);
  const E = await loadEngine();
  const now = opts.now ? new Date(opts.now) : new Date();

  let q = db.from("profiles").select("id,email,name,plan").not("email", "is", null);
  q = opts.user ? q.eq("id", opts.user) : q.in("plan", ["pro", "business"]);
  const { data: users, error } = await q.limit(5000);
  if (error) return json({ error: error.message }, 500);

  const report: Record<string, unknown> = {};
  for (const p of users || []) {
    try { report[p.id] = await processUser(E, apiKey, p, now, { dry: !!opts.dry, force: !!opts.force }); }
    catch (e) { console.error(p.id, e); report[p.id] = { error: String((e as Error).message || e) }; }
  }
  const fwd = await heartbeat(apiKey, now, !!opts.dry, opts.user, !!opts.forceTest);
  // Limpieza: recibos sin importar de más de 60 días y registros de avisos de más de 400 días
  if (!opts.user) {
    await db.from("inbound_emails").delete().lt("created_at", new Date(Date.now() - 60 * DAY).toISOString());
    await db.from("alert_log").delete().lt("sent_at", new Date(Date.now() - 400 * DAY).toISOString());
  }
  return json({ ok: true, users: (users || []).length, report, fwd });
});
