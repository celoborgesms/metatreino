// Ferramentas dos testes: Firebase de mentira (chaves RSA geradas aqui), armazenamento em memória,
// provedores simulados e o namespace de Durable Objects em memória. Nenhuma chamada sai da máquina.
import { CofreAluno } from '../src/index.js';

export const PROJETO = 'metatreino-teste';
export const JWKS_URL = 'https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com';
const b64u = u => Buffer.from(u).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export async function criarFirebaseFalso(){
  const par = await crypto.subtle.generateKey({ name:'RSASSA-PKCS1-v1_5', modulusLength:2048, publicExponent:new Uint8Array([1, 0, 1]), hash:'SHA-256' }, true, ['sign', 'verify']);
  const outro = await crypto.subtle.generateKey({ name:'RSASSA-PKCS1-v1_5', modulusLength:2048, publicExponent:new Uint8Array([1, 0, 1]), hash:'SHA-256' }, true, ['sign', 'verify']);
  const pub = await crypto.subtle.exportKey('jwk', par.publicKey);
  const jwks = { keys: [{ kty:'RSA', kid:'k1', n: pub.n, e: pub.e, alg:'RS256', use:'sig' }] };
  async function token(uid, extra = {}, opc = {}){
    const agora = Math.floor(Date.now() / 1000);
    const cab = { alg: opc.alg || 'RS256', kid: opc.kid || 'k1', typ:'JWT' };
    const dados = Object.assign({ iss: 'https://securetoken.google.com/' + PROJETO, aud: PROJETO, sub: uid, iat: agora, exp: agora + 3600, auth_time: agora, email_verified: true }, extra);
    const parte = b64u(Buffer.from(JSON.stringify(cab))) + '.' + b64u(Buffer.from(JSON.stringify(dados)));
    const ass = await crypto.subtle.sign('RSASSA-PKCS1-v1_5', opc.chaveErrada ? outro.privateKey : par.privateKey, new TextEncoder().encode(parte));
    return parte + '.' + b64u(new Uint8Array(ass));
  }
  return { jwks, token };
}

export function memoria(){
  const m = new Map();
  return { m,
    async get(k){ return m.has(k) ? structuredClone(m.get(k)) : undefined; },
    async put(k, v){ m.set(k, structuredClone(v)); },
    async delete(k){ return m.delete(k); },
    async list(){ return new Map(m); },
    dump(){ return JSON.stringify([...m.entries()]); } };
}

export const MASTER = Buffer.alloc(32, 7).toString('base64');
export const MASTER2 = Buffer.alloc(32, 9).toString('base64');
export const CHAVES = { gemini:'AIzaSyFAKE-gemini-0123456789abcdefXYZ1', openai:'sk-proj-FAKEopenai0123456789abcdefWXY2',
  anthropic:'sk-ant-api03-FAKEanthropic0123456789abcdZ3', deepseek:'sk-FAKEdeepseek0123456789abcdefgh4' };

// provedor simulado: aceita só as CHAVES acima; o comportamento muda pelo objeto "cenario"
export function provedoresFalsos(cenario = {}, registro = []){
  const resp = (status, corpo) => ({ ok: status < 400, status, json: async () => corpo, headers: new Map() });
  return async function(url, op = {}){
    const h = op.headers || {};
    registro.push({ url: String(url), metodo: op.method || 'GET', headers: h, corpo: op.body ? String(op.body) : '' });
    if(cenario.offline) throw new TypeError('fetch failed');
    const u = String(url);
    const chaveUsada = h['authorization'] ? h['authorization'].replace(/^Bearer /, '') : h['x-goog-api-key'] || h['x-api-key'] || '';
    const prov = u.includes('generativelanguage') ? 'gemini' : u.includes('api.openai.com') ? 'openai' : u.includes('api.anthropic.com') ? 'anthropic' : u.includes('api.deepseek.com') ? 'deepseek' : null;
    if(!prov) return resp(404, {});
    if(cenario.fora === prov) return resp(503, { error: { message:'overloaded' } });
    if(chaveUsada !== CHAVES[prov] || cenario.revogada === prov){
      return prov === 'gemini' ? resp(400, { error: { status:'INVALID_ARGUMENT', message:'API key not valid. Please pass a valid API key.', details:[{ reason:'API_KEY_INVALID' }] } })
        : resp(401, { error: { message: 'Incorrect API key provided: ' + chaveUsada.slice(0, 6) + '***' } });
    }
    if(cenario.semCredito === prov) return resp(429, { error: { code:'insufficient_quota', message:'You exceeded your current quota, please check your plan and billing details.' } });
    if(cenario.limite === prov) return resp(429, { error: { status:'RESOURCE_EXHAUSTED' } });
    const ehLista = (op.method || 'GET') === 'GET';
    if(ehLista){
      if(prov === 'gemini') return resp(200, { models: [
        { name:'models/gemini-rapido-flash-lite', displayName:'Gemini Flash-Lite', supportedGenerationMethods:['generateContent'] },
        { name:'models/gemini-medio-flash', displayName:'Gemini Flash', supportedGenerationMethods:['generateContent', 'countTokens'] },
        { name:'models/gemini-grande-pro', displayName:'Gemini Pro', supportedGenerationMethods:['generateContent'] },
        { name:'models/text-embedding-x', supportedGenerationMethods:['embedContent'] },
        { name:'models/imagen-y', supportedGenerationMethods:['predict'] }] });
      if(prov === 'anthropic') return resp(200, { data: [{ id:'claude-modelo-haiku', display_name:'Claude Haiku' }, { id:'claude-modelo-sonnet', display_name:'Claude Sonnet' }] });
      if(prov === 'openai') return resp(200, { data: [{ id:'gpt-x-mini' }, { id:'gpt-x' }, { id:'text-embedding-3-small' }, { id:'whisper-1' }, { id:'dall-e-3' }, { id:'tts-1' }] });
      return resp(200, { data: [{ id:'deepseek-chat' }, { id:'deepseek-reasoner' }] });
    }
    const corpo = JSON.parse(op.body || '{}');
    const modelo = prov === 'gemini' ? decodeURIComponent(u.split('/models/')[1].split(':')[0]) : corpo.model;
    if(cenario.modeloSumiu || /inexistente/.test(modelo)) return resp(404, { error: { message:'model not found' } });
    const texto = cenario.texto || 'Resposta simulada sobre o treino.';
    if(prov === 'gemini') return resp(200, { candidates: [{ content: { parts: [{ text: texto }] }, finishReason:'STOP' }], usageMetadata: { promptTokenCount: 1200, candidatesTokenCount: 150 } });
    if(prov === 'anthropic') return resp(200, { content: [{ type:'text', text: texto }], stop_reason:'end_turn', usage: { input_tokens: 1100, output_tokens: 140 } });
    return resp(200, { choices: [{ message: { role:'assistant', content: texto }, finish_reason:'stop' }], usage: { prompt_tokens: 1000, completion_tokens: 130 } });
  };
}

// fetch completo dos testes do Worker: JWKS do Firebase + provedores simulados
export function fetchTudo(jwks, cenario, registro){
  const prov = provedoresFalsos(cenario, registro);
  return async (url, op) => String(url) === JWKS_URL
    ? { ok:true, status:200, json: async () => jwks, headers: new Map([['cache-control', 'public, max-age=3600']]) }
    : prov(url, op);
}

// namespace de Durable Objects em memória: um objeto por nome (UID), como no Cloudflare
export function namespaceFalso(env, fetcher){
  const objs = new Map();
  return { objs,
    idFromName: n => ({ nome: n }),
    get: id => {
      if(!objs.has(id.nome)){
        const st = memoria();
        const d = new CofreAluno({ storage: st }, env);
        objs.set(id.nome, { d, st });
      }
      const { d } = objs.get(id.nome);
      return { fetch: async (url, op) => {
        // dentro do DO, o aluno usa o fetch simulado (nada sai da máquina)
        if(!d.aluno){ const { Aluno } = await import('../src/aluno.js'); const uid = op.headers['x-mt-uid']; d.aluno = new Aluno({ storage: objs.get(id.nome).st, env, uid, fetcher }); }
        return d.fetch(new Request(url, op));
      } };
    } };
}
