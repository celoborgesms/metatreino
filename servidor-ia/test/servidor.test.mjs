// MetaTreino · servidor de IA — testes (Node 20+, sem dependências): node --test test/
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { conferirLogin, _limparCacheChaves } from '../src/auth.js';
import { cifrar, decifrar, finalDaChave, semSegredo } from '../src/cofre.js';
import { PROVEDORES } from '../src/provedores/index.js';
import { Aluno } from '../src/aluno.js';
import { separarPropostas, filtrarContexto } from '../src/prompt.js';
import { tratar } from '../src/index.js';
import { criarFirebaseFalso, memoria, MASTER, MASTER2, CHAVES, provedoresFalsos, fetchTudo, namespaceFalso, PROJETO } from './ajuda.mjs';

const FB = await criarFirebaseFalso();
const env0 = () => ({ FIREBASE_PROJECT_ID: PROJETO, MASTER_KEY: MASTER, ORIGENS_PERMITIDAS: 'https://metatreino.app' });
const req = (metodo, caminho, token, corpo, origem = 'https://metatreino.app') => new Request('https://ia.exemplo' + caminho, {
  method: metodo, headers: Object.assign({ 'content-type': 'application/json' }, token ? { authorization: 'Bearer ' + token } : {}, origem ? { origin: origem } : {}),
  body: corpo === undefined ? undefined : JSON.stringify(corpo) });
const CTX = { perfil: { nivel:'intermediario', objetivo:'hipertrofia', email:'aluno@exemplo.com', nomeCompleto:'Fulano de Tal' },
  hoje: { plano:'descanso', recuperacao: 90 }, assuntos: { musculacao: { semanas: 4, cargasProntas: 3 }, corrida: { kmSemana: 12 }, recuperacao: { nota: 90 }, alimentacao: { kcal: 2400 } } };

// ---------------- login ----------------
test('login válido devolve o UID do token', async () => {
  _limparCacheChaves();
  const r = await conferirLogin(req('GET', '/ia/estado', await FB.token('alunoA')), env0(), fetchTudo(FB.jwks));
  assert.equal(r.uid, 'alunoA');
});
test('login: sem token, outro projeto, expirado, assinatura falsa e alg trocado são recusados', async () => {
  const f = fetchTudo(FB.jwks), e = env0();
  const casos = [
    [null, 'sem_login'],
    [await FB.token('a', { aud:'outro-projeto', iss:'https://securetoken.google.com/outro-projeto' }), 'token_projeto'],
    [await FB.token('a', { exp: Math.floor(Date.now() / 1000) - 3600 }), 'token_expirado'],
    [await FB.token('a', {}, { chaveErrada:true }), 'token_assinatura'],
    [await FB.token('a', {}, { alg:'HS256' }), 'token_algoritmo'],
    [await FB.token('a', {}, { kid:'desconhecida' }), 'token_chave_desconhecida'],
    ['nao.e.um.token', 'token_malformado'],
    [await FB.token(''), 'token_sem_uid']
  ];
  for(const [t, codigo] of casos){
    await assert.rejects(() => conferirLogin(req('GET', '/ia/estado', t), e, f), err => err.codigo === codigo, codigo);
  }
});

// ---------------- cofre ----------------
test('cofre: cifra e decifra; outro aluno ou outro provedor não abre', async () => {
  const e = env0();
  const caixa = await cifrar(e, 'alunoA', 'gemini', CHAVES.gemini);
  assert.ok(!JSON.stringify(caixa).includes(CHAVES.gemini));
  assert.equal((await decifrar(e, 'alunoA', 'gemini', caixa)).segredo, CHAVES.gemini);
  await assert.rejects(() => decifrar(e, 'alunoB', 'gemini', caixa));
  await assert.rejects(() => decifrar(e, 'alunoA', 'openai', caixa));
  const c2 = await cifrar(e, 'alunoA', 'gemini', CHAVES.gemini);
  assert.notEqual(c2.iv, caixa.iv, 'IV novo a cada gravação');
});
test('cofre: troca da chave-mestra abre com a anterior e pede para regravar', async () => {
  const velho = await cifrar({ MASTER_KEY: MASTER }, 'a', 'gemini', CHAVES.gemini);
  const r = await decifrar({ MASTER_KEY: MASTER2, MASTER_KEY_ANTERIOR: MASTER }, 'a', 'gemini', velho);
  assert.equal(r.segredo, CHAVES.gemini); assert.equal(r.precisaRegravar, true);
});
test('cofre: servidor sem chave-mestra válida não grava nada', async () => {
  await assert.rejects(() => cifrar({ MASTER_KEY: 'curta' }, 'a', 'gemini', CHAVES.gemini), e => e.codigo === 'servidor_sem_chave_mestra');
});
test('máscara: só os 4 últimos caracteres; texto com a chave é limpo', () => {
  assert.equal(finalDaChave(CHAVES.openai), CHAVES.openai.slice(-4));
  const t = semSegredo('erro com ' + CHAVES.openai + ' e AIzaSyOUTRAchave0123456789abcdefg', CHAVES.openai);
  assert.ok(!t.includes(CHAVES.openai) && !t.includes('AIzaSyOUTRA'), t);
});

// ---------------- adaptadores (simulados) ----------------
for(const id of Object.keys(PROVEDORES)){
  test(`provedor ${id}: lista só modelos de texto, conversa e mede tokens`, async () => {
    const reg = [];
    const f = provedoresFalsos({}, reg);
    const p = PROVEDORES[id];
    const ms = await p.listarModelos(CHAVES[id], f);
    assert.ok(ms.length >= 2, 'modelos');
    assert.ok(ms.every(m => !/embed|whisper|dall-e|tts|imagen/.test(m.id)), JSON.stringify(ms));
    assert.ok(ms.every(m => ['rapido', 'equilibrado', 'caprichado'].includes(m.perfil)));
    const r = await p.conversar({ chave: CHAVES[id], modelo: ms[0].id, sistema: 'regras', mensagens: [{ papel:'aluno', texto:'oi' }, { papel:'ia', texto:'olá' }, { papel:'aluno', texto:'e agora?' }], maxTokens: 100 }, f);
    assert.ok(r.texto && r.uso.entrada > 0 && r.uso.saida > 0);
    assert.ok(reg.every(x => !x.url.includes(CHAVES[id])), 'a chave nunca vai na URL');
  });
  test(`provedor ${id}: chave inválida, sem crédito, limite, fora do ar, sem internet e modelo inexistente`, async () => {
    const p = PROVEDORES[id];
    const conv = (cen, modelo) => p.conversar({ chave: CHAVES[id], modelo: modelo || 'm', sistema:'s', mensagens:[{ papel:'aluno', texto:'x' }], maxTokens: 10 }, provedoresFalsos(cen));
    await assert.rejects(() => p.listarModelos('chave-errada-0123456789-abcdefgh', provedoresFalsos()), e => e.codigo === 'chave_invalida');
    await assert.rejects(() => p.listarModelos(CHAVES[id], provedoresFalsos({ revogada: id })), e => e.codigo === 'chave_invalida');
    await assert.rejects(() => conv({ semCredito: id }), e => e.codigo === 'sem_credito');
    await assert.rejects(() => conv({ limite: id }), e => e.codigo === 'limite_provedor');
    await assert.rejects(() => conv({ fora: id }), e => e.codigo === 'provedor_indisponivel');
    await assert.rejects(() => conv({ offline: true }), e => e.codigo === 'provedor_indisponivel');
    await assert.rejects(() => conv({}, 'modelo-inexistente'), e => e.codigo === 'modelo_inexistente');
  });
}

// ---------------- aluno ----------------
const novoAluno = (cen = {}, reg = [], uid = 'alunoA', extra = {}) => { const st = memoria(); return { st, a: new Aluno({ storage: st, env: Object.assign(env0(), extra), uid, fetcher: provedoresFalsos(cen, reg) }) }; };

test('conectar testa antes de salvar; chave errada não grava nada', async () => {
  const { st, a } = novoAluno();
  await assert.rejects(() => a.conectar({ provedor:'gemini', chave:'AIzaErrada0123456789abcdefghijkl' }), e => e.codigo === 'chave_invalida');
  assert.equal(st.m.size, 0);
  await assert.rejects(() => a.conectar({ provedor:'gemini', chave:'curta' }), e => e.codigo === 'chave_formato');
  await assert.rejects(() => a.conectar({ provedor:'xai', chave: CHAVES.gemini }), e => e.codigo === 'provedor_desconhecido');
});
test('conectar válido: guarda só cifrado, mostra só o final, escolhe um modelo rápido', async () => {
  const { st, a } = novoAluno();
  const r = await a.conectar({ provedor:'gemini', chave: CHAVES.gemini });
  assert.equal(r.conectado, true); assert.equal(r.final, CHAVES.gemini.slice(-4));
  assert.equal(r.modelo, 'gemini-rapido-flash-lite');
  assert.ok(!st.dump().includes(CHAVES.gemini), 'a chave em claro não está no armazenamento');
  assert.ok(!JSON.stringify(r).includes(CHAVES.gemini), 'nem no estado devolvido');
});
test('modelo inexistente é recusado; modelo da lista é aceito', async () => {
  const { a } = novoAluno();
  await a.conectar({ provedor:'anthropic', chave: CHAVES.anthropic });
  await assert.rejects(() => a.escolherModelo({ modelo:'claude-que-nao-existe' }), e => e.codigo === 'modelo_inexistente');
  assert.equal((await a.escolherModelo({ modelo:'claude-modelo-sonnet' })).modelo, 'claude-modelo-sonnet');
});
test('sem chave: estado desconectado e conversar recusa', async () => {
  const { a } = novoAluno();
  assert.equal((await a.estado()).conectado, false);
  await assert.rejects(() => a.conversar({ mensagens:[{ papel:'aluno', texto:'oi' }] }), e => e.codigo === 'sem_chave');
});
test('conversar envia só os assuntos autorizados e nunca e-mail ou nome completo', async () => {
  const reg = [];
  const { a } = novoAluno({}, reg);
  await a.conectar({ provedor:'openai', chave: CHAVES.openai });
  await a.permissoes({ assuntos:['musculacao', 'recuperacao', 'alimentacao'] });
  const r = await a.conversar({ mensagens:[{ papel:'aluno', texto:'Posso subir a carga?' }], contexto: CTX, persona:'tecnico' });
  assert.ok(r.texto); assert.deepEqual(r.assuntos.sort(), ['musculacao', 'recuperacao']);
  const enviado = JSON.parse(reg.filter(x => x.metodo === 'POST').pop().corpo).messages.map(m => m.content).join('\n');
  assert.ok(enviado.includes('cargasProntas') && enviado.includes('"nota":90'));
  assert.ok(!enviado.includes('kmSemana'), 'corrida não autorizada');
  assert.ok(!enviado.includes('kcal'), 'alimentação nunca');
  assert.ok(!enviado.includes('aluno@exemplo.com') && !enviado.includes('Fulano'), 'dados pessoais nunca');
});
test('o servidor não guarda conversa: nem pergunta nem resposta ficam no armazenamento', async () => {
  const { st, a } = novoAluno({ texto:'RESPOSTA-UNICA-123' });
  await a.conectar({ provedor:'gemini', chave: CHAVES.gemini });
  await a.conversar({ mensagens:[{ papel:'aluno', texto:'PERGUNTA-UNICA-456' }], contexto: CTX });
  const d = st.dump();
  assert.ok(!d.includes('PERGUNTA-UNICA-456') && !d.includes('RESPOSTA-UNICA-123') && !d.includes('cargasProntas'), d.slice(0, 300));
});
test('limites: por minuto e por dia; repetição não cobra de novo', async () => {
  let t = Date.UTC(2026, 11, 20, 12);
  const reg = [];
  const st = memoria();
  const a = new Aluno({ storage: st, env: env0(), uid:'a', fetcher: provedoresFalsos({}, reg), agora: () => t });
  await a.conectar({ provedor:'deepseek', chave: CHAVES.deepseek });
  await a.limites({ porMinuto: 2, porDia: 3 });
  const p = n => a.conversar({ mensagens:[{ papel:'aluno', texto:'pergunta ' + n }] });
  await p(1); const antes = reg.length;
  const rep = await p(1);
  assert.equal(rep.repetida, true); assert.equal(reg.length, antes, 'repetida não chama o provedor');
  await p(2);
  await assert.rejects(() => p(3), e => e.codigo === 'limite_minuto');
  t += 61000; await p(4);
  t += 61000; await assert.rejects(() => p(5), e => e.codigo === 'limite_dia');
  t += 86400000; await p(6);
  assert.equal((await a.estado()).consumo.req >= 4, true);
});
test('pedidos ao mesmo tempo: o segundo espera (sem chamada dupla)', async () => {
  const reg = [];
  const { a } = novoAluno({}, reg);
  await a.conectar({ provedor:'gemini', chave: CHAVES.gemini });
  const r = await Promise.allSettled([a.conversar({ mensagens:[{ papel:'aluno', texto:'um' }] }), a.conversar({ mensagens:[{ papel:'aluno', texto:'dois' }] })]);
  assert.equal(r.filter(x => x.status === 'fulfilled').length, 1);
  assert.equal(r.find(x => x.status === 'rejected').reason.codigo, 'aguarde');
});
test('orçamento: com preço configurado, para ao atingir; sem preço, avisa que não há estimativa', async () => {
  const precos = JSON.stringify({ openai:[{ prefixo:'gpt-x-mini', entrada: 1000, saida: 1000, conferidoEm:'2026-12-20' }] });
  const { a } = novoAluno({}, [], 'a', { PRECOS_JSON: precos });
  await a.conectar({ provedor:'openai', chave: CHAVES.openai });
  await a.limites({ orcamentoUSD: 1 });
  const r = await a.conversar({ mensagens:[{ papel:'aluno', texto:'oi' }] });
  assert.ok(r.custoEstimado > 1);
  await assert.rejects(() => a.conversar({ mensagens:[{ papel:'aluno', texto:'de novo' }] }), e => e.codigo === 'limite_orcamento');
  const { a: b } = novoAluno();
  await b.conectar({ provedor:'openai', chave: CHAVES.openai });
  assert.equal((await b.estado()).semPreco, true);
});
test('desconectar pausa o envio; excluir apaga a chave e os metadados', async () => {
  const { st, a } = novoAluno();
  await a.conectar({ provedor:'gemini', chave: CHAVES.gemini });
  await a.conversar({ mensagens:[{ papel:'aluno', texto:'oi' }] });
  await a.ativar({ ativo:false });
  await assert.rejects(() => a.conversar({ mensagens:[{ papel:'aluno', texto:'oi de novo' }] }), e => e.codigo === 'desconectado');
  await a.excluir();
  assert.equal(st.m.size, 0, 'nada sobra');
  assert.equal((await a.estado()).conectado, false);
});
test('chave revogada depois de salva: erro claro, sem vazar a chave', async () => {
  const st = memoria();
  const ok = new Aluno({ storage: st, env: env0(), uid:'a', fetcher: provedoresFalsos() });
  await ok.conectar({ provedor:'openai', chave: CHAVES.openai });
  const rev = new Aluno({ storage: st, env: env0(), uid:'a', fetcher: provedoresFalsos({ revogada:'openai' }) });
  await assert.rejects(() => rev.conversar({ mensagens:[{ papel:'aluno', texto:'oi' }] }), e => e.codigo === 'chave_invalida' && !e.message.includes(CHAVES.openai));
  assert.equal((await rev.estado()).consumo.erros, 1);
});
test('propostas: o bloco vira lista conferida; formato errado é ignorado', () => {
  const t = 'Troque o supino.\n```metatreino\n{"propostas":[{"tipo":"trocar_exercicio","de":"Supino reto","para":"Supino com halteres","motivo":"ombro"},{"tipo":"apagar_tudo"},{"tipo":"descanso","motivo":"x"}]}\n```';
  const r = separarPropostas(t);
  assert.equal(r.texto, 'Troque o supino.');
  assert.equal(r.propostas.length, 1); assert.equal(r.propostas[0].para, 'Supino com halteres');
  assert.deepEqual(separarPropostas('```metatreino\nnão é json```').propostas, []);
});
test('resumo grande é cortado no limite', () => {
  const r = filtrarContexto({ assuntos:{ musculacao:{ x:'a'.repeat(30000) } } }, ['musculacao']);
  assert.ok(r.texto.length <= 12020);
});

// ---------------- Worker completo: isolamento entre alunos e vazamento ----------------
test('Worker: aluno A não alcança a chave nem a configuração do aluno B', async () => {
  const reg = [], logs = [];
  const log0 = console.log; console.log = (...x) => logs.push(x.join(' '));
  try{
    const env = env0(); const f = fetchTudo(FB.jwks, {}, reg);
    env.ALUNOS = namespaceFalso(env, f);
    const tA = await FB.token('alunoA'), tB = await FB.token('alunoB');
    const respostas = [];
    const ir = async (...a) => { const r = await tratar(req(...a), env, f); const j = await r.json(); respostas.push(JSON.stringify(j)); return { s: r.status, j, h: r.headers }; };
    let r = await ir('POST', '/ia/conectar', tA, { provedor:'gemini', chave: CHAVES.gemini });
    assert.equal(r.s, 200); assert.equal(r.j.conectado, true);
    r = await ir('GET', '/ia/estado', tB); assert.equal(r.j.conectado, false, 'B não vê a conexão de A');
    r = await ir('POST', '/ia/conversar', tB, { mensagens:[{ papel:'aluno', texto:'oi' }], uid:'alunoA' });
    assert.equal(r.s, 404); assert.equal(r.j.codigo, 'sem_chave', 'UID no corpo é ignorado');
    r = await ir('POST', '/ia/modelo', tB, { modelo:'gemini-grande-pro', uid:'alunoA' }); assert.equal(r.j.codigo, 'sem_chave');
    r = await ir('POST', '/ia/conversar', tA, { mensagens:[{ papel:'aluno', texto:'como foi minha semana?' }], contexto: CTX });
    assert.equal(r.s, 200); assert.ok(r.j.texto);
    r = await ir('GET', '/ia/estado'); assert.equal(r.s, 401, 'sem login');
    r = await ir('POST', '/ia/conversar', await FB.token('alunoA', {}, { chaveErrada:true }), { mensagens:[{ papel:'aluno', texto:'x' }] }); assert.equal(r.s, 401);
    r = await ir('GET', '/ia/provedores'); assert.equal(r.s, 200); assert.equal(r.j.provedores.length, 4);
    r = await ir('DELETE', '/ia/chave', tA); assert.equal(r.j.conectado, false);
    r = await ir('GET', '/ia/estado', tA); assert.equal(r.j.conectado, false);
    // a chave nunca aparece em resposta, log ou armazenamento
    assert.ok(respostas.every(x => !x.includes(CHAVES.gemini)), 'respostas');
    assert.ok(logs.every(x => !x.includes(CHAVES.gemini)), 'logs');
    for(const [, o] of env.ALUNOS.objs) assert.ok(!o.st.dump().includes(CHAVES.gemini), 'armazenamento');
  } finally { console.log = log0; }
});
test('Worker: origem de outro site é barrada; CORS só para o MetaTreino', async () => {
  const env = env0(); const f = fetchTudo(FB.jwks); env.ALUNOS = namespaceFalso(env, f);
  const r = await tratar(req('GET', '/ia/estado', await FB.token('a'), undefined, 'https://site-malicioso.exemplo'), env, f);
  assert.equal(r.status, 403);
  const ok = await tratar(req('OPTIONS', '/ia/estado', null, undefined, 'https://metatreino.app'), env, f);
  assert.equal(ok.headers.get('access-control-allow-origin'), 'https://metatreino.app');
});
test('Worker: rota inexistente e corpo inválido', async () => {
  const env = env0(); const f = fetchTudo(FB.jwks); env.ALUNOS = namespaceFalso(env, f);
  assert.equal((await tratar(req('GET', '/ia/segredos', await FB.token('a')), env, f)).status, 404);
  const ruim = new Request('https://ia.exemplo/ia/conectar', { method:'POST', headers:{ authorization:'Bearer ' + await FB.token('a'), origin:'https://metatreino.app' }, body:'{nao json' });
  assert.equal((await tratar(ruim, env, f)).status, 400);
});
