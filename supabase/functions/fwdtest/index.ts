// HorahFlow · Prueba del reenvío de recibos
// La app la llama con la sesión del usuario: le mandamos a su propio correo un «recibo de prueba».
// Si su filtro de reenvío funciona, vuelve a <token>@recibos.horahflow.com y la función «inbound» marca test_ok_at.
// Secretos: RESEND_API_KEY. SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY los pone Supabase.
import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const db = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!, { auth: { persistSession: false } });
const ALLOWED = ["https://horahflow.com", "https://www.horahflow.com"];
function cors(req: Request) {
  const o = req.headers.get("origin") ?? "";
  const allow = ALLOWED.includes(o) || /\.vercel\.app$/.test(o) ? o : ALLOWED[0];
  return { "Access-Control-Allow-Origin": allow, "Access-Control-Allow-Headers": "authorization, apikey, content-type, x-client-info", "Access-Control-Allow-Methods": "POST, OPTIONS", "Vary": "Origin" };
}
const json = (req: Request, body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors(req), "Content-Type": "application/json" } });

async function secret(name: string): Promise<string | undefined> {
  const v = Deno.env.get(name);
  if (v) return v;
  const { data } = await db.rpc("get_private_config", { k: name });
  return data ?? undefined;
}

// kind «pedido»: el asunto solo contiene «Pedido», para comprobar que el filtro de Gmail ya incluye esa palabra
export async function sendTest(apiKey: string, addr: { id: string; source_email: string }, kind = "") {
  const nonce = [...crypto.getRandomValues(new Uint8Array(9))].map((b) => b.toString(36).padStart(2, "0")).join("").slice(0, 14);
  await db.from("inbound_addresses").update({ test_nonce: nonce, test_sent_at: new Date().toISOString() }).eq("id", addr.id);
  const html = `<div style="font-family:-apple-system,'Segoe UI',Roboto,Arial,sans-serif;max-width:520px;color:#16151F;line-height:1.5">
<p><b>Recibo de prueba de HorahFlow</b></p>
<p>Es una comprobación automática de que tu correo reenvía bien tus recibos a HorahFlow. No tienes que hacer nada y puedes borrar este correo.</p>
<p style="color:#6B6880;font-size:13px">Si te llega a menudo y no quieres recibirlo, escríbenos a hola@horahflow.com.</p></div>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${apiKey}`, "Content-Type": "application/json", "Idempotency-Key": `fwdtest-${addr.id}-${nonce}` },
    body: JSON.stringify({ from: "HorahFlow <avisos@horahflow.com>", to: [addr.source_email], subject: `${kind === "pedido" ? "Pedido" : "Recibo"} de prueba de HorahFlow [HF-TEST:${nonce}]`, html,
      text: "Recibo de prueba de HorahFlow. Es una comprobación automática de que tu correo reenvía bien tus recibos. No tienes que hacer nada." }),
  });
  if (!r.ok) throw new Error("Resend " + r.status);
  return nonce;
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors(req) });
  if (req.method !== "POST") return json(req, { error: "método" }, 405);
  const jwt = (req.headers.get("authorization") || "").replace(/^Bearer\s+/i, "");
  const { data: u } = await db.auth.getUser(jwt);
  if (!u?.user) return json(req, { error: "Inicia sesión de nuevo." }, 401);
  const { address_id, kind } = await req.json().catch(() => ({}));
  const { data: addr } = await db.from("inbound_addresses").select("id,user_id,source_email,test_sent_at").eq("id", String(address_id || "")).maybeSingle();
  if (!addr || addr.user_id !== u.user.id) return json(req, { error: "Dirección no encontrada." }, 404);
  if (!addr.source_email) return json(req, { error: "Aún no sabemos desde qué correo reenvías. Conecta primero el reenvío." }, 400);
  if (addr.test_sent_at && Date.now() - new Date(addr.test_sent_at).getTime() < 2 * 60000) return json(req, { error: "Ya te mandamos una prueba hace un momento. Espera unos minutos." }, 429);
  const apiKey = await secret("RESEND_API_KEY");
  if (!apiKey) return json(req, { error: "no configurado" }, 503);
  try { await sendTest(apiKey, addr, kind === "pedido" ? "pedido" : ""); } catch (e) { console.error(e); return json(req, { error: "No hemos podido mandar la prueba. Inténtalo en un rato." }, 502); }
  return json(req, { ok: true, to: addr.source_email });
});
