// Accords — boîte aux lettres (Cloudflare Worker + KV lié sous le nom BOX)
// Rémy DEVODDERE
// Déposer : POST /d/<boîte>            (le contenu est déjà chiffré par l'appli : la boîte ne peut pas le lire)
// Relever : GET /r/<clé>  ·  GET /r/<clé>/<id>  ·  DELETE /r/<clé>/<id>
// <boîte> = 32 premiers caractères du SHA-256 de « accords-box:<clé> » : qui dépose ne peut ni lire ni effacer.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '86400' };
const MAX = 20 * 1024 * 1024;     // 20 Mo par envoi
const TTL = 30 * 86400;           // un envoi jamais relevé s'efface au bout de 30 jours
const PER_BOX = 200;              // au plus 200 envois en attente par boîte
const res = (body, status = 200, h = {}) => new Response(body, { status, headers: { ...CORS, ...h } });
const json = (o, status = 200) => res(JSON.stringify(o), status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
const boxOf = async k => hex(await crypto.subtle.digest('SHA-256', new TextEncoder().encode('accords-box:' + k))).slice(0, 32);

export default {
  async fetch(req, env) {
    const p = new URL(req.url).pathname.split('/').filter(Boolean);
    if (req.method === 'OPTIONS') return res(null, 204);
    if (p[0] === 'hello') return json({ accords: 1, box: 1 });
    if (p[0] === 'd' && p.length === 2 && req.method === 'POST') {
      if (!/^[0-9a-f]{32}$/.test(p[1])) return json({ ok: false, err: 'boîte' }, 400);
      if ((+req.headers.get('content-length') || 0) > MAX) return json({ ok: false, err: 'trop gros' }, 413);
      const body = await req.arrayBuffer();
      if (!body.byteLength || body.byteLength > MAX) return json({ ok: false, err: 'vide ou trop gros' }, 400);
      const pre = 'm:' + p[1] + ':';
      const l = await env.BOX.list({ prefix: pre, limit: PER_BOX });
      if (l.keys.length >= PER_BOX) return json({ ok: false, err: 'boîte pleine' }, 429);
      const id = Date.now().toString(36) + '-' + hex(crypto.getRandomValues(new Uint8Array(6)));
      await env.BOX.put(pre + id, body, { expirationTtl: TTL, metadata: { n: body.byteLength } });
      return json({ ok: true, id });
    }
    if (p[0] === 'r' && (p.length === 2 || p.length === 3) && /^[A-Za-z0-9_-]{20,64}$/.test(p[1])) {
      const pre = 'm:' + (await boxOf(p[1])) + ':';
      if (p.length === 2 && req.method === 'GET') {
        const l = await env.BOX.list({ prefix: pre, limit: 100 });
        return json({ items: l.keys.map(k => ({ id: k.name.slice(pre.length), n: (k.metadata || {}).n || 0 })) });
      }
      if (!/^[a-z0-9]+-[0-9a-f]{12}$/.test(p[2] || '')) return json({ ok: false }, 400);
      if (req.method === 'GET') {
        const v = await env.BOX.get(pre + p[2], 'arrayBuffer');
        return v ? res(v, 200, { 'Content-Type': 'application/octet-stream', 'Cache-Control': 'no-store' }) : json({ ok: false }, 404);
      }
      if (req.method === 'DELETE') { await env.BOX.delete(pre + p[2]); return json({ ok: true }); }
    }
    return res('Accords — boîte aux lettres', 404, { 'Content-Type': 'text/plain; charset=utf-8' });
  }
};
