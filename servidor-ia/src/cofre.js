// =====================================================================
// MetaTreino · servidor de IA — cofre da chave do aluno
// AES-256-GCM (WebCrypto). Uma chave-mestra (segredo do Worker, MASTER_KEY,
// 32 bytes em base64) cifra a chave de API de cada aluno. O UID e o provedor
// entram como "dados associados": uma cifra copiada para outro aluno ou outro
// provedor não abre. IV novo a cada gravação. A chave em claro só existe na
// memória durante a chamada ao provedor e nunca é devolvida ao app.
// Troca da chave-mestra: MASTER_KEY nova + MASTER_KEY_ANTERIOR com a antiga;
// cada cofre é regravado com a nova na próxima abertura.
// =====================================================================
const enc = new TextEncoder(), dec = new TextDecoder();
const b64 = { de(s){ const b = atob(s); const u = new Uint8Array(b.length); for(let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return u; },
  para(u){ let s = ''; for(const x of u) s += String.fromCharCode(x); return btoa(s); } };

export class ErroCofre extends Error { constructor(codigo, msg){ super(msg || codigo); this.codigo = codigo; this.status = 500; } }

async function chaveMestra(texto){
  let bytes;
  try{ bytes = b64.de(String(texto || '').trim()); }catch(e){ bytes = null; }
  if(!bytes || bytes.length !== 32) throw new ErroCofre('servidor_sem_chave_mestra', 'Servidor sem MASTER_KEY válida (32 bytes em base64).');
  return crypto.subtle.importKey('raw', bytes, { name:'AES-GCM' }, false, ['encrypt', 'decrypt']);
}
const aad = (uid, provedor) => enc.encode('metatreino:v1:' + uid + ':' + provedor);

export async function cifrar(env, uid, provedor, segredo){
  const k = await chaveMestra(env.MASTER_KEY);
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const c = await crypto.subtle.encrypt({ name:'AES-GCM', iv, additionalData: aad(uid, provedor) }, k, enc.encode(segredo));
  return { v:1, iv: b64.para(iv), c: b64.para(new Uint8Array(c)) };
}
// devolve { segredo, precisaRegravar }
export async function decifrar(env, uid, provedor, caixa){
  if(!caixa || caixa.v !== 1) throw new ErroCofre('cofre_vazio', 'Nenhuma chave salva.');
  const tentativas = [env.MASTER_KEY, env.MASTER_KEY_ANTERIOR].filter(Boolean);
  for(let i = 0; i < tentativas.length; i++){
    try{
      const k = await chaveMestra(tentativas[i]);
      const p = await crypto.subtle.decrypt({ name:'AES-GCM', iv: b64.de(caixa.iv), additionalData: aad(uid, provedor) }, k, b64.de(caixa.c));
      return { segredo: dec.decode(p), precisaRegravar: i > 0 };
    }catch(e){ if(e instanceof ErroCofre && i === 0) throw e; }
  }
  throw new ErroCofre('cofre_ilegivel', 'Não foi possível abrir a chave salva. Conecte de novo.');
}
// só o final, para o aluno reconhecer a chave ("… k3Qz"); nunca mais que 4 caracteres
export function finalDaChave(segredo){ const s = String(segredo || '').trim(); return s.length >= 12 ? s.slice(-4) : ''; }
// esconde a chave (e pedaços longos dela) de qualquer texto que possa ir para log ou resposta
export function semSegredo(texto, segredo){
  let t = String(texto == null ? '' : texto);
  const s = String(segredo || '');
  if(s.length >= 8) t = t.split(s).join('[chave]');
  // formatos conhecidos de chave (de qualquer aluno), antes dos pedaços da chave atual
  t = t.replace(/(sk-ant-[A-Za-z0-9_-]{8,}|sk-[A-Za-z0-9_-]{8,}|AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z_.-]{20,})/g, '[chave]');
  if(s.length >= 12) for(let i = 0; i + 12 <= s.length; i += 6) t = t.split(s.slice(i, i + 12)).join('[chave]');
  return t;
}
