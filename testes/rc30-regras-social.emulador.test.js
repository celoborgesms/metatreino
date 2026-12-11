// MetaTreino RC 30 — teste das REGRAS REAIS da comunidade (firestore.rules.social-rc30) no EMULADOR OFICIAL do Firebase.
// NÃO foi executado na preparação da RC 30: o ambiente de preparação não consegue baixar o emulador (o download vem
// de storage.googleapis.com, bloqueado lá). Os mesmos cenários rodaram só contra um MODELO em JavaScript das regras
// (testes/rc18-kit/regras-social.js) — isso NÃO valida as regras. Só este teste valida.
//
// Como rodar (no seu computador, com Java 11+ e Node 18+), na pasta do projeto:
//   npm i -D firebase-tools@13 @firebase/rules-unit-testing@3 firebase@10 mocha
//   npx firebase emulators:exec --only firestore --project mt-rc30-social "npx mocha testes/rc30-regras-social.emulador.test.js --timeout 30000"
// Para conferir também as SUAS regras atuais (copie-as do Console para um arquivo, ex.: regras-atuais.rules):
//   MT_REGRAS_ATUAIS=regras-atuais.rules npx firebase emulators:exec --only firestore --project mt-rc30-social "npx mocha testes/rc30-regras-social.emulador.test.js --timeout 30000"
//   → testa (a) as suas regras SEM o bloco: nenhuma coleção da comunidade pode abrir; (b) as suas regras COM o bloco.
const fs = require('fs');
const assert = require('assert');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, getDoc, getDocs, collection, query, where, limit, setDoc, updateDoc, deleteDoc, writeBatch, runTransaction, arrayUnion, arrayRemove, serverTimestamp, Timestamp } = require('firebase/firestore');

const BLOCO = fs.readFileSync('firestore.rules.social-rc30', 'utf8');
const SO_BLOCO = `rules_version = '2';\nservice cloud.firestore {\n  match /databases/{database}/documents {\n${BLOCO}\n  }\n}\n`;
const ATUAIS = process.env.MT_REGRAS_ATUAIS ? fs.readFileSync(process.env.MT_REGRAS_ATUAIS, 'utf8') : null;
// junta o bloco dentro do "match /databases/{database}/documents {" das regras atuais
const COM_BLOCO = ATUAIS ? ATUAIS.replace(/(match\s*\/databases\/\{database\}\/documents\s*\{)/, `$1\n${BLOCO}\n`) : null;

const U = { ana:'ana@exemplo.com', bia:'bia@exemplo.com', caio:'caio@exemplo.com', intruso:'intruso@exemplo.com' };
const perfil = (nome, usuario, privado) => ({ nome, usuario, usuarioMin: usuario, privado, nivel: 3, titulo: 'Novato', criadoEm: Date.now(), atualizadoEm: Date.now() });
const post = (autor, extra) => Object.assign({ autor, nome: 'Ana', usuario: 'ana_a', tipo: 'musculacao', titulo: 'Treino A', resumo: { min: 50, series: 18, exercicios: 6, nomes: ['Supino'] },
  legenda: '', em: Date.now(), criadoEm: Date.now(), leitores: [], publico: false, curtidas: [] }, extra || {});
async function semeia(env){
  await env.withSecurityRulesDisabled(async c => {
    const db = c.firestore();
    for(const e of [U.ana, U.bia, U.caio]) await setDoc(doc(db, 'usuariosAutorizados', e), { plano: 'basico' });
    await setDoc(doc(db, 'nomesUsuario', 'ana_a'), { uid: 'ana' }); await setDoc(doc(db, 'perfis', 'ana'), perfil('Ana', 'ana_a', true));
    await setDoc(doc(db, 'nomesUsuario', 'bia_b'), { uid: 'bia' }); await setDoc(doc(db, 'perfis', 'bia'), perfil('Bia', 'bia_b', false));
    await setDoc(doc(db, 'nomesUsuario', 'caio_c'), { uid: 'caio' }); await setDoc(doc(db, 'perfis', 'caio'), perfil('Caio', 'caio_c', true));
    await setDoc(doc(db, 'posts', 'p1'), post('ana', { leitores: ['bia'] }));
    await setDoc(doc(db, 'posts', 'p2'), post('bia', { nome: 'Bia', usuario: 'bia_b', publico: true }));
    await setDoc(doc(db, 'perfis', 'bia', 'vitrine', 'ids'), { ids: ['p2'], em: Date.now() });
    await setDoc(doc(db, 'perfis', 'ana', 'seguidores', 'bia'), { fid: 'bia', status: 'aceito', em: Date.now(), nome: 'Bia', usuario: 'bia_b' });
  });
}
function suite(nome, regras){
  describe(nome, function(){
    let env; const como = uid => env.authenticatedContext(uid, { email: U[uid], email_verified: true }).firestore();
    // publicar = lote com o limite (horário do servidor) + a publicação, como o app faz
    const publicar = (db, id, dados, uid) => { const b = writeBatch(db); b.set(doc(db, 'limites', uid), { post: serverTimestamp() }, { merge: true }); b.set(doc(db, 'posts', id), dados); return b.commit(); };
    const comentar = (db, pid, id, dados, uid) => { const b = writeBatch(db); b.set(doc(db, 'limites', uid), { com: serverTimestamp() }, { merge: true }); b.set(doc(db, 'posts', pid, 'comentarios', id), dados); return b.commit(); };
    before(async () => { env = await initializeTestEnvironment({ projectId: 'mt-rc30-social', firestore: { rules: regras } }); });
    beforeEach(async () => { await env.clearFirestore(); await semeia(env); });
    after(async () => { await env.cleanup(); });

    it('conta logada mas não autorizada não lê nem grava', async () => {
      const db = como('intruso');
      await assertFails(getDoc(doc(db, 'perfis', 'bia')));
      await assertFails(getDoc(doc(db, 'posts', 'p2')));
      await assertFails(setDoc(doc(db, 'nomesUsuario', 'intruso'), { uid: 'intruso' }));
    });
    it('BLOQUEIO vale nas consultas diretas: bloqueado não abre, não lista, não lê a vitrine nem comentários', async () => {
      await assertSucceeds(setDoc(doc(como('bia'), 'perfis', 'bia', 'bloqueados', 'caio'), { em: Date.now() }));
      const c = como('caio');
      await assertFails(getDoc(doc(c, 'posts', 'p2')));
      await assertFails(getDocs(query(collection(c, 'posts'), where('autor', '==', 'bia'), where('publico', '==', true), limit(20))));
      await assertFails(getDocs(query(collection(c, 'posts'), where('publico', '==', true), limit(20))));
      await assertFails(getDoc(doc(c, 'perfis', 'bia', 'vitrine', 'ids')));
      await assertFails(getDoc(doc(c, 'perfis', 'bia')));
      await assertFails(getDocs(query(collection(c, 'posts', 'p2', 'comentarios'), limit(10))));
      await assertFails(updateDoc(doc(c, 'posts', 'p2'), { curtidas: arrayUnion('caio') }));
      // quem não foi bloqueado continua vendo a publicação pública pela vitrine
      await assertSucceeds(getDoc(doc(como('ana'), 'perfis', 'bia', 'vitrine', 'ids')));
      await assertSucceeds(getDoc(doc(como('ana'), 'posts', 'p2')));
    });
    it('ninguém LISTA publicações públicas de outra pessoa (só abre pelo id)', async () => {
      await assertFails(getDocs(query(collection(como('caio'), 'posts'), where('autor', '==', 'bia'), where('publico', '==', true), limit(20))));
      await assertSucceeds(getDocs(query(collection(como('bia'), 'posts'), where('leitores', 'array-contains', 'bia'), limit(20))));
      await assertSucceeds(getDocs(query(collection(como('ana'), 'posts'), where('autor', '==', 'ana'), limit(30))));
      await assertFails(getDocs(query(collection(como('ana'), 'posts'), where('autor', '==', 'ana'), limit(31))));   // tamanho máximo
    });
    it('perfis não são listáveis; busca só pelo @ exato', async () => {
      await assertFails(getDocs(query(collection(como('bia'), 'perfis'), where('usuarioMin', '>=', 'an'), limit(10))));
      await assertSucceeds(getDoc(doc(como('bia'), 'nomesUsuario', 'ana_a')));
      await assertFails(getDocs(collection(como('bia'), 'nomesUsuario')));
    });
    it('@ único, reservado e mal formado', async () => {
      const db = como('caio');
      await assertFails(setDoc(doc(db, 'nomesUsuario', 'ana_a'), { uid: 'caio' }));
      for(const n of ['admin', 'metatreino_br', 'suporte1', '.caio', 'caio.', 'ca..io']) await assertFails(setDoc(doc(db, 'nomesUsuario', n), { uid: 'caio' }));
      await assertSucceeds(runTransaction(db, async tx => { tx.set(doc(db, 'nomesUsuario', 'caio2'), { uid: 'caio' }); tx.set(doc(db, 'perfis', 'caio'), perfil('Caio', 'caio2', true)); }));
    });
    it('seguir: pedido próprio, status certo, ninguém se aprova sozinho, bloqueado não pede', async () => {
      const c = como('caio'); const s = { fid: 'caio', em: Date.now(), nome: 'Caio', usuario: 'caio_c' };
      await assertFails(setDoc(doc(c, 'perfis', 'ana', 'seguidores', 'caio'), Object.assign({ status: 'aceito' }, s)));
      await assertSucceeds(setDoc(doc(c, 'perfis', 'ana', 'seguidores', 'caio'), Object.assign({ status: 'pendente' }, s)));
      await assertFails(updateDoc(doc(c, 'perfis', 'ana', 'seguidores', 'caio'), { status: 'aceito' }));
      await assertSucceeds(setDoc(doc(como('ana'), 'perfis', 'ana', 'bloqueados', 'caio'), { em: Date.now() }));
      await assertFails(setDoc(doc(c, 'perfis', 'ana', 'seguidores', 'caio'), Object.assign({ status: 'pendente' }, s)));
    });
    it('LIMITE NO SERVIDOR: 2 publicações seguidas e 2 comentários seguidos são recusados', async () => {
      const a = como('ana');
      await assertSucceeds(publicar(a, 'n1', post('ana'), 'ana'));
      await assertFails(publicar(a, 'n2', post('ana'), 'ana'));                                   // menos de 60 s
      await assertFails(setDoc(doc(a, 'posts', 'n3'), post('ana')));                               // sem o limite no lote
      await assertFails(setDoc(doc(a, 'limites', 'ana'), { post: Timestamp.fromMillis(0) }));      // forjar o horário
      const b = como('bia'); const c1 = { autor: 'bia', nome: 'Bia', usuario: 'bia_b', texto: 'Boa!', em: Date.now() };
      await assertSucceeds(comentar(b, 'p1', 'c1', c1, 'bia'));
      await assertFails(comentar(b, 'p1', 'c2', c1, 'bia'));                                       // menos de 5 s
    });
    it('criar publicação: só a própria, só os campos do resumo, privacidade igual à do perfil', async () => {
      const a = como('ana');
      await assertFails(publicar(a, 'x1', post('bia'), 'ana'));
      await assertFails(publicar(a, 'x2', post('ana', { peso: 80 }), 'ana'));
      await assertFails(publicar(a, 'x3', post('ana', { resumo: { min: 50, carga: 100 } }), 'ana'));
      await assertFails(publicar(a, 'x4', post('ana', { publico: true }), 'ana'));
      await assertFails(publicar(a, 'x5', post('ana', { curtidas: ['bia'] }), 'ana'));
      await assertSucceeds(publicar(a, 'x6', post('ana', { tipo: 'corrida', resumo: { km: 5, min: 30, ritmo: '6:00', rota: [0, 0, 500, 300, 1000, 1000] } }), 'ana'));
    });
    it('curtir: só a própria, uma vez; ninguém altera o conteúdo de outro', async () => {
      const b = como('bia');
      await assertSucceeds(updateDoc(doc(b, 'posts', 'p1'), { curtidas: arrayUnion('bia') }));
      await assertSucceeds(updateDoc(doc(b, 'posts', 'p1'), { curtidas: arrayUnion('bia') }));
      assert.deepStrictEqual((await getDoc(doc(b, 'posts', 'p1'))).data().curtidas, ['bia']);
      await assertFails(updateDoc(doc(b, 'posts', 'p1'), { curtidas: ['bia', 'caio'] }));
      await assertFails(updateDoc(doc(b, 'posts', 'p1'), { titulo: 'x' }));
      await assertFails(deleteDoc(doc(b, 'posts', 'p1')));
    });
    it('comentários: só quem lê; até 300 caracteres; não edita; apaga o autor dele ou da publicação', async () => {
      const c = { autor: 'bia', nome: 'Bia', usuario: 'bia_b', texto: 'x'.repeat(301), em: Date.now() };
      await assertFails(comentar(como('bia'), 'p1', 'c1', c, 'bia'));
      await assertFails(comentar(como('caio'), 'p1', 'c2', Object.assign({}, c, { autor: 'caio', texto: 'oi' }), 'caio'));
      await env.withSecurityRulesDisabled(async x => setDoc(doc(x.firestore(), 'posts', 'p1', 'comentarios', 'c9'), { autor: 'bia', nome: 'Bia', usuario: 'bia_b', texto: 'ok', em: 1 }));
      await assertFails(updateDoc(doc(como('bia'), 'posts', 'p1', 'comentarios', 'c9'), { texto: 'editado' }));
      await assertSucceeds(deleteDoc(doc(como('ana'), 'posts', 'p1', 'comentarios', 'c9')));
    });
    it('o documento privado do aluno continua fechado', async () => {
      await env.withSecurityRulesDisabled(async c => setDoc(doc(c.firestore(), 'usuarios', 'ana'), { peso: 80 }));
      await assertFails(getDoc(doc(como('bia'), 'usuarios', 'ana')));
    });
  });
}
suite('comunidade — bloco sozinho', SO_BLOCO);
if(COM_BLOCO) suite('comunidade — suas regras atuais + bloco', COM_BLOCO);
if(ATUAIS) describe('suas regras atuais SEM o bloco: a comunidade não pode abrir', function(){
  let env; const como = uid => env.authenticatedContext(uid, { email: U[uid], email_verified: true }).firestore();
  before(async () => { env = await initializeTestEnvironment({ projectId: 'mt-rc30-sem-bloco', firestore: { rules: ATUAIS } }); });
  beforeEach(async () => { await env.clearFirestore(); await semeia(env); });
  after(async () => { await env.cleanup(); });
  it('nenhuma coleção nova abre para leitura ou gravação', async () => {
    const b = como('bia');
    await assertFails(getDoc(doc(b, 'perfis', 'ana')));
    await assertFails(getDoc(doc(b, 'posts', 'p1')));
    await assertFails(getDocs(query(collection(b, 'posts'), limit(5))));
    await assertFails(getDoc(doc(b, 'nomesUsuario', 'ana_a')));
    await assertFails(setDoc(doc(b, 'posts', 'z'), post('bia')));
    await assertFails(setDoc(doc(b, 'limites', 'bia'), { post: serverTimestamp() }));
  });
});
