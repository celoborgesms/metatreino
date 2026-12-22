// =====================================================================
// MetaTreino · servidor de IA (Cloudflare Worker + Durable Object por aluno)
//
// Rotas (todas com "Authorization: Bearer <ID token do Firebase>", menos a 1ª):
//   GET    /ia/provedores        catálogo e tutoriais (público, sem dados de ninguém)
//   GET    /ia/estado            conexão, modelo, permissões, limites e consumo (sem a chave)
//   POST   /ia/conectar          { provedor, chave }  testa e, se der certo, guarda cifrada
//   POST   /ia/modelos           atualiza a lista de modelos com o provedor
//   POST   /ia/modelo            { modelo }
//   POST   /ia/permissoes        { assuntos: [...] }
//   POST   /ia/ativar            { ativo: true|false }   (Desconectar / Reconectar)
//   POST   /ia/limites           { porMinuto, porDia, orcamentoUSD }
//   POST   /ia/conversar         { mensagens, contexto, persona }
//   DELETE /ia/chave             apaga a chave e todos os metadados
//
// Isolamento: o UID vem SÓ do token verificado; o Durable Object do aluno é
// achado por esse UID. Não existe rota que receba UID de fora.
// Logs: só código de erro e rota; nunca corpo, chave, contexto ou resposta.
// =====================================================================
import { conferirLogin, ErroAuth } from './auth.js';
import { Aluno, ErroAluno } from './aluno.js';
import { catalogo } from './provedores/index.js';

const MAX_CORPO = 64 * 1024;

function origemPermitida(env, origem){
  const lista = String(env.ORIGENS_PERMITIDAS || 'https://metatreino.app').split(',').map(s => s.trim()).filter(Boolean);
  return origem && lista.includes(origem) ? origem : null;
}
function cors(env, request){
  const o = origemPermitida(env, request.headers.get('origin'));
  const h = { 'vary': 'Origin' };
  if(o) Object.assign(h, { 'access-control-allow-origin': o, 'access-control-allow-methods': 'GET, POST, DELETE, OPTIONS',
    'access-control-allow-headers': 'authorization, content-type, x-firebase-appcheck', 'access-control-max-age': '600' });
  return h;
}
function resposta(env, request, status, corpo){
  return new Response(JSON.stringify(corpo), { status, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8',
    'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }, cors(env, request)) });
}
function falha(env, request, e, rota){
  const status = e && e.status ? e.status : 500;
  const codigo = (e && e.codigo) || 'erro_interno';
  try{ console.log(JSON.stringify({ rota, status, codigo })); }catch(x){}
  return resposta(env, request, status, { ok:false, codigo, mensagem: status >= 500 && !(e && e.codigo) ? 'Algo deu errado no servidor da IA.' : (e && e.message) || codigo });
}
async function lerCorpo(request){
  if(request.method === 'GET' || request.method === 'DELETE') return {};
  const t = await request.text();
  if(t.length > MAX_CORPO) throw new ErroAluno('corpo_grande', 'Pedido grande demais.', 413);
  if(!t) return {};
  try{ const j = JSON.parse(t); return j && typeof j === 'object' ? j : {}; }catch(e){ throw new ErroAluno('corpo_invalido', 'Pedido inválido.', 400); }
}

const ROTAS = {
  'GET /ia/estado': a => a.estado(),
  'POST /ia/conectar': (a, b) => a.conectar(b),
  'POST /ia/modelos': a => a.atualizarModelos(),
  'POST /ia/modelo': (a, b) => a.escolherModelo(b),
  'POST /ia/permissoes': (a, b) => a.permissoes(b),
  'POST /ia/ativar': (a, b) => a.ativar(b),
  'POST /ia/limites': (a, b) => a.limites(b),
  'POST /ia/conversar': (a, b) => a.conversar(b),
  'DELETE /ia/chave': a => a.excluir()
};

// Worker: CORS, login e encaminhamento ao Durable Object do aluno
export async function tratar(request, env, fetcher = fetch){
  const url = new URL(request.url);
  const rota = request.method + ' ' + url.pathname.replace(/\/+$/, '');
  if(request.method === 'OPTIONS') return new Response(null, { status: origemPermitida(env, request.headers.get('origin')) ? 204 : 403, headers: cors(env, request) });
  if(request.headers.get('origin') && !origemPermitida(env, request.headers.get('origin'))) return resposta(env, request, 403, { ok:false, codigo:'origem', mensagem:'Origem não permitida.' });
  try{
    if(rota === 'GET /ia/provedores') return resposta(env, request, 200, { ok:true, provedores: catalogo() });
    if(!ROTAS[rota]) return resposta(env, request, 404, { ok:false, codigo:'rota', mensagem:'Rota inexistente.' });
    const { uid } = await conferirLogin(request, env, fetcher);
    const corpo = await lerCorpo(request);
    const stub = env.ALUNOS.get(env.ALUNOS.idFromName(uid));
    // o DO recebe o UID por um cabeçalho interno; ele não é alcançável de fora do Worker
    const r = await stub.fetch('https://aluno.interno' + url.pathname, { method: request.method,
      headers: { 'content-type': 'application/json', 'x-mt-uid': uid }, body: request.method === 'GET' ? undefined : JSON.stringify(corpo) });
    const txt = await r.text();
    return new Response(txt, { status: r.status, headers: Object.assign({ 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' }, cors(env, request)) });
  }catch(e){
    return falha(env, request, e, rota);
  }
}

// Durable Object: um por aluno (nome = UID). Processa um pedido por vez.
export class CofreAluno {
  constructor(state, env){ this.state = state; this.env = env; this.aluno = null; }
  async fetch(request){
    const uid = request.headers.get('x-mt-uid');
    const url = new URL(request.url);
    const rota = request.method + ' ' + url.pathname.replace(/\/+$/, '');
    const fazer = ROTAS[rota];
    const json = (s, c) => new Response(JSON.stringify(c), { status: s, headers: { 'content-type': 'application/json' } });
    if(!uid || !fazer) return json(404, { ok:false, codigo:'rota' });
    if(!this.aluno) this.aluno = new Aluno({ storage: this.state.storage, env: this.env, uid });
    if(this.aluno.uid !== uid) return json(403, { ok:false, codigo:'uid' });   // nunca acontece: o nome do DO é o próprio UID
    try{
      const corpo = request.method === 'GET' ? {} : await request.json().catch(() => ({}));
      const r = await fazer(this.aluno, corpo);
      return json(200, Object.assign({ ok:true }, r));
    }catch(e){
      const status = e && e.status ? e.status : 500;
      try{ console.log(JSON.stringify({ rota, status, codigo: (e && e.codigo) || 'erro_interno' })); }catch(x){}
      return json(status, { ok:false, codigo: (e && e.codigo) || 'erro_interno', mensagem: e && e.codigo ? e.message : 'Algo deu errado no servidor da IA.' });
    }
  }
}

export default { fetch: (request, env) => tratar(request, env) };
export { ErroAuth };
