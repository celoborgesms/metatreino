// MetaTreino RC 31 — teste das REGRAS REAIS (firestore-regras-completas-rc31.rules) no EMULADOR OFICIAL.
// NÃO foi executado na preparação da RC 31 (sem Java/emulador no ambiente). Os mesmos cenários rodaram
// contra o MODELO em JavaScript das regras (testes/rc18-kit/regras-social.js) via testes/rc31.py —
// isso NÃO valida as regras. Só este teste valida.
//
// Como rodar (Java 11+ e Node 18+), na pasta do projeto:
//   npm i -D firebase-tools@13 @firebase/rules-unit-testing@3 firebase@10 mocha
//   npx firebase emulators:exec --only firestore --project mt-rc31-social "npx mocha testes/rc31-regras-social.emulador.test.js --timeout 30000"
const fs = require('fs');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, getDoc, setDoc, updateDoc, deleteDoc, serverTimestamp, arrayUnion } = require('firebase/firestore');

const REGRAS = fs.readFileSync('firestore-regras-completas-rc31.rules', 'utf8');
const perfil = (nome, usuario, privado) => ({ nome, usuario, usuarioMin: usuario, privado, nivel: 3, titulo: 'Novato', criadoEm: Date.now(), atualizadoEm: Date.now() });
const post = (autor, extra) => Object.assign({ autor, nome: 'Ana', usuario: 'ana_a', tipo: 'livre', titulo: '', resumo: {},
  legenda: 'oi', em: Date.now(), criadoEm: Date.now(), expiraEm: Date.now() + 172800000, leitores: ['bia'], publico: false, curtidas: [] }, extra || {});

describe('RC31 regras sociais', function(){
  let env, ana, bia, caio;
  before(async () => {
    env = await initializeTestEnvironment({ projectId: 'mt-rc31-social', firestore: { rules: REGRAS } });
    await env.withSecurityRulesDisabled(async c => {
      const db = c.firestore();
      for(const e of ['ana@exemplo.com','bia@exemplo.com','caio@exemplo.com']) await setDoc(doc(db, 'usuariosAutorizados', e), { plano: 'basico' });
      await setDoc(doc(db, 'nomesUsuario', 'ana_a'), { uid: 'ana' }); await setDoc(doc(db, 'perfis', 'ana'), perfil('Ana', 'ana_a', true));
      await setDoc(doc(db, 'nomesUsuario', 'bia_b'), { uid: 'bia' }); await setDoc(doc(db, 'perfis', 'bia'), perfil('Bia', 'bia_b', false));
      await setDoc(doc(db, 'nomesUsuario', 'caio_c'), { uid: 'caio' }); await setDoc(doc(db, 'perfis', 'caio'), perfil('Caio', 'caio_c', true));
      await setDoc(doc(db, 'posts', 'p1'), post('ana'));
      const velho = Date.now() - 49 * 3600e3;
      await setDoc(doc(db, 'posts', 'pVelho'), post('ana', { criadoEm: velho, em: velho, expiraEm: velho + 172800000 }));
      await setDoc(doc(db, 'posts', 'p1', 'comentarios', 'c1'),
        { autor: 'bia', nome: 'Bia', usuario: 'bia_b', texto: 'parabéns', em: Date.now(), curtidas: [] });
    });
    ana = env.authenticatedContext('ana', { email: 'ana@exemplo.com', email_verified: true }).firestore();
    bia = env.authenticatedContext('bia', { email: 'bia@exemplo.com', email_verified: true }).firestore();
    caio = env.authenticatedContext('caio', { email: 'caio@exemplo.com', email_verified: true }).firestore();
  });
  after(async () => { await env.cleanup(); });

  it('publicação vencida (48 h) não pode ser lida nem por leitora', async () => {
    await assertFails(getDoc(doc(bia, 'posts', 'pVelho')));
  });
  it('publicação vencida pode ser apagada por outra conta (limpeza)', async () => {
    await assertSucceeds(deleteDoc(doc(bia, 'posts', 'pVelho')));
  });
  it('quem não é leitor não lê publicação privada viva', async () => {
    await assertFails(getDoc(doc(caio, 'posts', 'p1')));
  });
  it('resposta a comentário (parentId) é aceita para leitora', async () => {
    await assertSucceeds(setDoc(doc(ana, 'posts', 'p1', 'comentarios', 'c2'),
      { autor: 'ana', nome: 'Ana', usuario: 'ana_a', texto: 'obrigada', em: Date.now(), parentId: 'c1', curtidas: [] }));
  });
  it('curtir comentário só com o próprio uid', async () => {
    await assertSucceeds(updateDoc(doc(bia, 'posts', 'p1', 'comentarios', 'c1'), { curtidas: arrayUnion('bia') }));
    await assertFails(updateDoc(doc(bia, 'posts', 'p1', 'comentarios', 'c1'), { curtidas: arrayUnion('caio') }));
  });
  it('notificação: criar na caixa do outro sim, na própria não, forjar remetente não', async () => {
    const n = { tipo: 'curtida', de: 'bia', deNome: 'Bia', deUsuario: 'bia_b', post: 'p1', com: '', trecho: '', em: serverTimestamp(), lida: false };
    await assertSucceeds(setDoc(doc(bia, 'perfis', 'ana', 'notificacoes', 'cur_p1_bia'), n));
    await assertFails(setDoc(doc(bia, 'perfis', 'bia', 'notificacoes', 'cur_p1_bia'), n));
    await assertFails(setDoc(doc(caio, 'perfis', 'ana', 'notificacoes', 'cur_p1_caio'), Object.assign({}, n, { de: 'bia' })));
  });
  it('notificação: só o dono lê e marca lida', async () => {
    await assertFails(getDoc(doc(bia, 'perfis', 'ana', 'notificacoes', 'cur_p1_bia')));
    await assertSucceeds(updateDoc(doc(ana, 'perfis', 'ana', 'notificacoes', 'cur_p1_bia'), { lida: true }));
  });
});
