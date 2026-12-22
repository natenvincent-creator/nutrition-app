// Proxy IA Holmos : garde la clé Anthropic côté serveur, applique un quota par utilisateur et par jour.
// Secrets requis (supabase secrets set) : ANTHROPIC_API_KEY. SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY sont fournis automatiquement.
import { createClient } from 'npm:@supabase/supabase-js@2';

const FAST = 'claude-haiku-5-5';
const VISION = 'claude-sonnet-5-5';
// Quotas par jour (modifiables ici sans toucher à l'app).
const LIMIT_TEXT = 60, LIMIT_PHOTO = 5, MAX_TOKENS = 1500;
const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'authorization, x-client-info, apikey, content-type' };
const json = (b: unknown, status = 200) => new Response(JSON.stringify(b), { status, headers: { ...cors, 'content-type': 'application/json' } });

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);
  const token = (req.headers.get('authorization') ?? '').replace('Bearer ', '');
  const { data: u } = await admin.auth.getUser(token);
  if (!u.user) return json({ error: 'Connecte-toi pour utiliser Olos.' }, 401);

  const body = await req.json().catch(() => null);
  if (!body || !Array.isArray(body.messages)) return json({ error: 'Requête invalide.' }, 400);
  const hasImage = JSON.stringify(body.messages).includes('"type":"image"');
  const kind = hasImage ? 'photo' : 'text';

  const { data: ok, error: qe } = await admin.rpc('ai_use', { p_user: u.user.id, p_kind: kind, p_limit: hasImage ? LIMIT_PHOTO : LIMIT_TEXT });
  if (qe) return json({ error: 'Erreur de quota.' }, 500);
  if (!ok) return json({ error: hasImage ? `Limite de ${LIMIT_PHOTO} photos par jour atteinte, reviens demain.` : `Limite de ${LIMIT_TEXT} messages par jour atteinte, reviens demain.` }, 429);

  const system = typeof body.system === 'string' ? [{ type: 'text', text: body.system, cache_control: { type: 'ephemeral' } }] : undefined;
  // Si un nom de modèle est refusé (404), on essaie le suivant au lieu de casser l'IA.
  const models = hasImage ? [VISION, 'claude-sonnet-4-5'] : [FAST, 'claude-haiku-4-5'];
  let r!: Response, txt = '';
  for (const model of models) {
    r = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-api-key': Deno.env.get('ANTHROPIC_API_KEY') ?? '', 'anthropic-version': '2023-06-01' },
      body: JSON.stringify({ model, max_tokens: Math.min(+body.max_tokens || 800, MAX_TOKENS), ...(system ? { system } : {}), messages: body.messages }),
    });
    txt = await r.text();
    if (r.status !== 404) break;
    console.error('Anthropic 404', model, txt.slice(0, 300));
  }
  if (!r.ok) console.error('Anthropic', r.status, txt.slice(0, 300));
  return new Response(txt, { status: r.status, headers: { ...cors, 'content-type': 'application/json' } });
});
