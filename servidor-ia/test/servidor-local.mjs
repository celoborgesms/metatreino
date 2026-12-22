// Servidor de teste: o código REAL do Worker (src/index.js + Durable Object por aluno) rodando em Node,
// com Firebase e provedores SIMULADOS (nenhuma chamada sai da máquina). Usado nos testes de tela.
//   node test/servidor-local.mjs 8790 http://localhost:8765
//   GET  /teste/token?uid=X      → login de teste assinado (só existe aqui)
//   POST /teste/cenario {…}      → { fora:'gemini' } | { revogada:'openai' } | { semCredito:'x' } | { offline:true } | {}
//   GET  /teste/registro          → chamadas feitas aos provedores simulados (para conferir o que foi enviado)
import http from 'node:http';
import { tratar } from '../src/index.js';
import { criarFirebaseFalso, fetchTudo, namespaceFalso, MASTER, PROJETO } from './ajuda.mjs';

const porta = +(process.argv[2] || 8790);
const origem = process.argv[3] || 'http://localhost:8765';
const FB = await criarFirebaseFalso();
const cenario = {}; const registro = [];
const env = { FIREBASE_PROJECT_ID: PROJETO, MASTER_KEY: MASTER, ORIGENS_PERMITIDAS: origem };
const f = fetchTudo(FB.jwks, cenario, registro);
env.ALUNOS = namespaceFalso(env, f);

http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost:' + porta);
  const cors = { 'access-control-allow-origin': origem, 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'GET, POST' };
  const corpo = await new Promise(r => { let b = ''; req.on('data', c => b += c); req.on('end', () => r(b)); });
  if(url.pathname.startsWith('/teste/')){
    if(req.method === 'OPTIONS'){ res.writeHead(204, cors); return res.end(); }
    if(url.pathname === '/teste/token'){ res.writeHead(200, Object.assign({ 'content-type': 'text/plain' }, cors)); return res.end(await FB.token(url.searchParams.get('uid') || 'aluno')); }
    if(url.pathname === '/teste/cenario'){ Object.keys(cenario).forEach(k => delete cenario[k]); Object.assign(cenario, JSON.parse(corpo || '{}')); res.writeHead(200, cors); return res.end('{}'); }
    if(url.pathname === '/teste/registro'){ res.writeHead(200, Object.assign({ 'content-type': 'application/json' }, cors)); return res.end(JSON.stringify(registro)); }
    if(url.pathname === '/teste/armazenamento'){ const o = {}; for(const [k, v] of env.ALUNOS.objs) o[k] = v.st.dump(); res.writeHead(200, Object.assign({ 'content-type': 'application/json' }, cors)); return res.end(JSON.stringify(o)); }
  }
  const r = await tratar(new Request('http://localhost:' + porta + req.url, { method: req.method, headers: req.headers, body: ['GET', 'HEAD', 'OPTIONS'].includes(req.method) ? undefined : corpo }), env, f);
  const h = {}; r.headers.forEach((v, k) => { h[k] = v; });
  res.writeHead(r.status, h); res.end(await r.text());
}).listen(porta, () => console.log('servidor de teste em', porta));
