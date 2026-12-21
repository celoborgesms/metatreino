// =====================================================================
// MetaTreino · servidor de IA — conferência do login (Firebase Authentication)
// O app manda o "ID token" do Firebase no cabeçalho Authorization. Aqui ele é
// verificado sem biblioteca externa: assinatura RS256 com as chaves públicas do
// Google, emissor, público (projeto), validade e UID. O UID que sai daqui é o
// ÚNICO usado para achar o cofre do aluno — nunca um UID vindo do corpo da
// requisição. Assim o aluno A não alcança a chave nem a configuração do aluno B.
// App Check (opcional): mesmo esquema, com as chaves do App Check.
// =====================================================================
const JWKS_FIREBASE = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const JWKS_APPCHECK = 'https://firebaseappcheck.googleapis.com/v1/jwks';
const FOLGA = 300;   // segundos de tolerância de relógio

export class ErroAuth extends Error {
  constructor(codigo, msg){ super(msg || codigo); this.codigo = codigo; this.status = 401; }
}

const b64url = s => {
  s = String(s).replace(/-/g, '+').replace(/_/g, '/');
  while(s.length % 4) s += '=';
  const bin = atob(s); const out = new Uint8Array(bin.length);
  for(let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
};
const json = bytes => JSON.parse(new TextDecoder().decode(bytes));

// cache das chaves públicas por URL (respeita o max-age do Google)
const cacheChaves = new Map();
async function chavesPublicas(url, fetcher){
  const c = cacheChaves.get(url);
  if(c && c.ate > Date.now()) return c.chaves;
  const r = await fetcher(url);
  if(!r.ok) throw new ErroAuth('jwks_indisponivel', 'Não foi possível conferir o login agora.');
  const corpo = await r.json();
  const idade = /max-age=(\d+)/.exec(r.headers && r.headers.get ? (r.headers.get('cache-control') || '') : '');
  const chaves = new Map();
  for(const k of (corpo.keys || [])){
    if(k.kty !== 'RSA' || !k.kid) continue;
    chaves.set(k.kid, await crypto.subtle.importKey('jwk', { kty:'RSA', n:k.n, e:k.e, alg:'RS256', ext:true },
      { name:'RSASSA-PKCS1-v1_5', hash:'SHA-256' }, false, ['verify']));
  }
  cacheChaves.set(url, { chaves, ate: Date.now() + Math.min(6 * 3600, idade ? +idade[1] : 3600) * 1000 });
  return chaves;
}
export function _limparCacheChaves(){ cacheChaves.clear(); }

async function verificarJWT(token, url, fetcher){
  const partes = String(token || '').split('.');
  if(partes.length !== 3) throw new ErroAuth('token_malformado', 'Login inválido.');
  let cab, dados;
  try{ cab = json(b64url(partes[0])); dados = json(b64url(partes[1])); }catch(e){ throw new ErroAuth('token_malformado', 'Login inválido.'); }
  if(cab.alg !== 'RS256' || !cab.kid) throw new ErroAuth('token_algoritmo', 'Login inválido.');
  let chaves = await chavesPublicas(url, fetcher);
  let chave = chaves.get(cab.kid);
  if(!chave){ cacheChaves.delete(url); chaves = await chavesPublicas(url, fetcher); chave = chaves.get(cab.kid); }   // o Google troca as chaves de tempos em tempos
  if(!chave) throw new ErroAuth('token_chave_desconhecida', 'Login inválido.');
  const ok = await crypto.subtle.verify('RSASSA-PKCS1-v1_5', chave, b64url(partes[2]), new TextEncoder().encode(partes[0] + '.' + partes[1]));
  if(!ok) throw new ErroAuth('token_assinatura', 'Login inválido.');
  return dados;
}

// Devolve { uid, email_verified } ou lança ErroAuth.
export async function conferirLogin(request, env, fetcher = fetch){
  const projeto = String(env.FIREBASE_PROJECT_ID || '').trim();
  if(!projeto) throw new ErroAuth('servidor_sem_projeto', 'Servidor sem FIREBASE_PROJECT_ID configurado.');
  const h = request.headers.get('authorization') || '';
  const m = /^Bearer\s+(.+)$/i.exec(h);
  if(!m) throw new ErroAuth('sem_login', 'Entre na sua conta para usar a IA.');
  const d = await verificarJWT(m[1].trim(), JWKS_FIREBASE, fetcher);
  const agora = Math.floor(Date.now() / 1000);
  if(d.aud !== projeto || d.iss !== 'https://securetoken.google.com/' + projeto) throw new ErroAuth('token_projeto', 'Login de outro projeto.');
  if(!(d.exp > agora - FOLGA)) throw new ErroAuth('token_expirado', 'Login expirado. Abra o app de novo.');
  if(d.iat && d.iat > agora + FOLGA) throw new ErroAuth('token_futuro', 'Login inválido.');
  if(d.auth_time && d.auth_time > agora + FOLGA) throw new ErroAuth('token_futuro', 'Login inválido.');
  const uid = d.sub;
  if(typeof uid !== 'string' || !uid || uid.length > 128) throw new ErroAuth('token_sem_uid', 'Login inválido.');
  // App Check (opcional): liga com EXIGIR_APP_CHECK = "1" e FIREBASE_PROJECT_NUMBER
  if(String(env.EXIGIR_APP_CHECK || '') === '1'){
    const t = request.headers.get('x-firebase-appcheck');
    if(!t) throw new ErroAuth('sem_app_check', 'Requisição fora do app.');
    const a = await verificarJWT(t, JWKS_APPCHECK, fetcher);
    const num = String(env.FIREBASE_PROJECT_NUMBER || '');
    const aud = Array.isArray(a.aud) ? a.aud : [a.aud];
    if(!num || !aud.includes('projects/' + num) || a.iss !== 'https://firebaseappcheck.googleapis.com/' + num || !(a.exp > agora - FOLGA))
      throw new ErroAuth('app_check_invalido', 'Requisição fora do app.');
  }
  return { uid, emailVerificado: !!d.email_verified };
}
