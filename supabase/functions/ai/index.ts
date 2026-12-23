// Proxy IA Holmos (déployé sous le nom « ia » : https://kqdcgylmmvbewwvztsaj.supabase.co/functions/v1/ia) : garde la clé Anthropic côté serveur, applique un quota par utilisateur et par jour.
// Secrets requis (supabase secrets set) : ANTHROPIC_API_KEY. SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement.
import { createClient } from 'npm:@supabase/supabase-js@2';
import { createLocalJWKSet, createRemoteJWKSet, jwtVerify } from 'npm:jose@5';

const URL_ = Deno.env.get('SUPABASE_URL')!;
// Clé serveur : nouvelle clé secrète (sb_secret_…) si le projet en a, sinon l'ancienne clé service_role.
const SECRET = (() => { try { return JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}').default; } catch { return undefined; } })() ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
// Vérification du jeton de l'utilisateur en local, avec les clés publiques du projet (ES256) : indépendant des anciennes clés.
const JWKS = (() => { try { const j = JSON.parse(Deno.env.get('SUPABASE_JWKS') ?? ''); return createLocalJWKSet(Array.isArray(j) ? { keys: j } : j); } catch { return createRemoteJWKSet(new URL(`${URL_}/auth/v1/.well-known/jwks.json`)); } })();
async function userId(token: string): Promise<{ id?: string; why?: string }> {
  if (!token || token.split('.').length !== 3) return { why: 'no_token' };
  try {
    const { payload } = await jwtVerify(token, JWKS, { issuer: `${URL_}/auth/v1` });
    if (payload.role !== 'authenticated' || (payload as any).is_anonymous) return { why: 'not_signed_in' };
    return { id: String(payload.sub) };
  } catch (e) {
    // Secours : ancien jeton HS256 (projet pas encore passé aux nouvelles clés) -> vérification par le serveur d'auth.
    const { data } = await createClient(URL_, SECRET).auth.getUser(token);
    return data.user ? { id: data.user.id } : { why: `invalid_token: ${String((e as Error)?.message ?? e).slice(0, 80)}` };
  }
}

const FAST = 'claude-haiku-5-5';
const VISION = 'claude-sonnet-5-5';
// Quotas par jour (modifiables ici sans toucher à l'app).
const LIMIT_TEXT = 60, LIMIT_PHOTO = 5, MAX_TOKENS = 1500;
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'content-type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const admin = createClient(URL_, SECRET);
  const token = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  const who = await userId(token);
  if (!who.id) return json({ error: 'Connecte-toi pour utiliser Olos.', why: who.why }, 401);

  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.messages)) return json({ error: 'Requête invalide.' }, 400);
  const hasImage = JSON.stringify(body.messages).includes('"type":"image"');
  const kind = hasImage ? 'photo' : 'text';

  const { data: ok, error: qe } = await admin.rpc('ai_use', { p_user: who.id, p_kind: kind, p_limit: hasImage ? LIMIT_PHOTO : LIMIT_TEXT });
  if (qe) return json({ error: 'Erreur de quota.', why: qe.message }, 500);
  if (!ok) return json({ error: hasImage ? `Limite de ${LIMIT_PHOTO} photos par jour atteinte, reviens demain.` : `Limite de ${LIMIT_TEXT} messages par jour atteinte, reviens demain.` }, 429);

  const system = typeof body.system === 'string' ? [{ type: 'text', text: body.system, cache_control: { type: 'ephemeral' } }] : undefined;
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': Deno.env.get('ANTHROPIC_API_KEY')!, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: hasImage ? VISION : FAST, max_tokens: Math.min(+body.max_tokens || 800, MAX_TOKENS), ...(system ? { system } : {}), messages: body.messages }),
  });
  // Clé Claude refusée par Anthropic : 502 (problème serveur), jamais 401, que l'app prendrait pour « connecte-toi ».
  if (r.status === 401 || r.status === 403) return json({ error: 'Olos est momentanément indisponible (clé du serveur refusée).', why: 'ai_key' }, 502);
  return new Response(await r.text(), { status: r.status, headers: { ...cors, 'content-type': 'application/json' } });
});
