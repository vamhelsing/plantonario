// Plantonário: guarda o calendário de cada pessoa e entrega para o celular que assinou o link.
import { getStore } from "@netlify/blobs";

const TOKEN = /^[A-Za-z0-9_-]{24,64}$/;
const MAX = 1024 * 1024; // 1 MB por calendário
const VAZIO = "BEGIN:VCALENDAR\r\nVERSION:2.0\r\nPRODID:-//Plantonario//PT-BR\r\nX-WR-CALNAME:Plantonário\r\nEND:VCALENDAR\r\n";

export default async (req) => {
  const url = new URL(req.url);
  if (url.pathname === "/api/cal-ping") return new Response("plantonario", { headers: { "cache-control": "no-store" } });

  const tok = url.pathname.replace(/^\/cal\//, "").replace(/\.ics$/, "");
  if (!TOKEN.test(tok)) return new Response("Link inválido", { status: 404 });
  const store = getStore("calendarios");

  if (req.method === "GET" || req.method === "HEAD") {
    const ics = (await store.get(tok)) ?? VAZIO;
    return new Response(req.method === "HEAD" ? null : ics, {
      headers: { "content-type": "text/calendar; charset=utf-8", "cache-control": "no-cache", "content-disposition": 'inline; filename="plantonario.ics"' },
    });
  }
  if (req.method === "PUT") {
    const body = await req.text();
    if (body.length > MAX || !body.startsWith("BEGIN:VCALENDAR")) return new Response("Calendário inválido", { status: 400 });
    await store.set(tok, body);
    return new Response("ok");
  }
  if (req.method === "DELETE") {
    await store.delete(tok);
    return new Response("ok");
  }
  return new Response("Método não permitido", { status: 405 });
};

export const config = { path: ["/cal/*", "/api/cal-ping"] };
