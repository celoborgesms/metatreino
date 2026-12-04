// MetaTreino RC 19 — teste das REGRAS REAIS dos cupons promocionais no emulador do Firebase.
// NÃO foi executado na preparação da RC 19 (o ambiente de preparação não consegue baixar o emulador).
//
// Como rodar (no seu computador, com Java 11+ e Node 18+):
//   npm i -D firebase-tools @firebase/rules-unit-testing firebase mocha
//   1. Monte um firestore.rules de teste: suas regras atuais + o bloco de firestore.rules.cupons-rc19
//      (com cpAdmin usando 'principal@exemplo.com' ou o seu e-mail real só no arquivo de teste).
//   2. npx firebase emulators:exec --only firestore "npx mocha testes/rc19-regras-cupons.emulador.test.js --timeout 20000"
const fs = require('fs');
const { initializeTestEnvironment, assertSucceeds, assertFails } = require('@firebase/rules-unit-testing');
const { doc, getDoc, getDocs, collection, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, runTransaction } = require('firebase/firestore');

const DIA = 86400000;
const PRINCIPAL = process.env.MT_ADMIN || 'principal@exemplo.com';
let env;
const aluno = (email = 'ana@exemplo.com', uid = 'ana', verificado = true) => env.authenticatedContext(uid, { email, email_verified: verificado }).firestore();
const admin = () => env.authenticatedContext('adm', { email: PRINCIPAL, email_verified: true }).firestore();

async function semeia(cupons, contas = {}){
  await env.withSecurityRulesDisabled(async c => {
    const db = c.firestore();
    for(const [k, v] of Object.entries(cupons)) await setDoc(doc(db, 'cuponsPromo', k), Object.assign({ codigo:k, dias:30, limite:null, usos:0, inicio:Date.now() - DIA, fim:null, status:'ativo', criadoEm:new Date() }, v));
    for(const [k, v] of Object.entries(contas)) await setDoc(doc(db, 'usuariosAutorizados', k), v);
  });
}
// uso correto (o mesmo que o app grava)
function usar(db, cod, email, uid, c, ate, existeConta = true){
  const b = writeBatch(db);
  b.update(doc(db, 'cuponsPromo', cod), { usos: c.usos + 1 });
  b.set(doc(db, 'cuponsPromo', cod, 'usos', email), { email, uid, codigo:cod, dias:c.dias, premiumAte:ate, em:serverTimestamp() });
  const dados = { plano:'premium', premiumAte:ate, cupomPromo:cod, cupomPromoEm:serverTimestamp() };
  if(existeConta) b.update(doc(db, 'usuariosAutorizados', email), dados); else b.set(doc(db, 'usuariosAutorizados', email), Object.assign({ name:'Ana' }, dados));
  return b.commit();
}

describe('cupons promocionais — regras', function(){
  before(async ()=>{ env = await initializeTestEnvironment({ projectId:'mt-rc19-cupons', firestore:{ rules: fs.readFileSync('firestore.rules', 'utf8') } }); });
  beforeEach(async ()=>{ await env.clearFirestore(); });
  after(async ()=>{ await env.cleanup(); });

  it('admin cria; aluno não cria nem lista', async ()=>{
    const novo = { codigo:'NATAL2026', dias:30, limite:2, usos:0, inicio:Date.now(), fim:null, status:'ativo', criadoEm:serverTimestamp() };
    await assertSucceeds(setDoc(doc(admin(), 'cuponsPromo', 'NATAL2026'), novo));
    await assertFails(setDoc(doc(aluno(), 'cuponsPromo', 'MEU100'), Object.assign({}, novo, { codigo:'MEU100' })));
    await assertFails(getDocs(collection(aluno(), 'cuponsPromo')));
    await assertSucceeds(getDoc(doc(aluno(), 'cuponsPromo', 'NATAL2026')));
  });
  it('uso correto é aceito (conta nova e conta existente); segundo uso do mesmo e-mail é recusado', async ()=>{
    await semeia({ NATAL2026:{} }, { 'bia@exemplo.com': { plano:'gratuito' } });
    const ate = Date.now() + 30*DIA;
    await assertSucceeds(usar(aluno(), 'NATAL2026', 'ana@exemplo.com', 'ana', { usos:0, dias:30 }, ate, false));
    await assertSucceeds(usar(aluno('bia@exemplo.com', 'bia'), 'NATAL2026', 'bia@exemplo.com', 'bia', { usos:1, dias:30 }, ate));
    await assertFails(usar(aluno(), 'NATAL2026', 'ana@exemplo.com', 'ana', { usos:2, dias:30 }, ate));
  });
  it('mais dias que o cupom, outra conta, contador sozinho, e-mail não verificado: recusados', async ()=>{
    await semeia({ NATAL2026:{} }, { 'ana@exemplo.com': { plano:'gratuito' } });
    await assertFails(usar(aluno(), 'NATAL2026', 'ana@exemplo.com', 'ana', { usos:0, dias:30 }, Date.now() + 400*DIA));
    await assertFails(usar(aluno(), 'NATAL2026', 'outra@exemplo.com', 'ana', { usos:0, dias:30 }, Date.now() + 30*DIA, false));
    await assertFails(updateDoc(doc(aluno(), 'cuponsPromo', 'NATAL2026'), { usos:1 }));
    await assertFails(usar(aluno('ana@exemplo.com', 'ana', false), 'NATAL2026', 'ana@exemplo.com', 'ana', { usos:0, dias:30 }, Date.now() + 30*DIA));
  });
  it('vencido, agendado, cancelado e limite atingido: recusados', async ()=>{
    await semeia({ VENC:{ fim:Date.now() - 1000 }, FUT:{ inicio:Date.now() + DIA }, CANC:{ status:'cancelado' }, LIM:{ limite:1, usos:1 } }, { 'ana@exemplo.com': { plano:'gratuito' } });
    for(const [c, u] of [['VENC',0],['FUT',0],['CANC',0],['LIM',1]]) await assertFails(usar(aluno(), c, 'ana@exemplo.com', 'ana', { usos:u, dias:30 }, Date.now() + 30*DIA));
  });
  it('Premium sem prazo, conta bloqueada e conta do treinador: recusados', async ()=>{
    await semeia({ C1:{} }, { 'ana@exemplo.com': { plano:'premium' }, 'bia@exemplo.com': { plano:'gratuito', bloqueado:true }, 'joao@aluno.metatreino.app': { plano:'gratuito' } });
    await assertFails(usar(aluno(), 'C1', 'ana@exemplo.com', 'ana', { usos:0, dias:30 }, Date.now() + 30*DIA));
    await assertFails(usar(aluno('bia@exemplo.com', 'bia'), 'C1', 'bia@exemplo.com', 'bia', { usos:0, dias:30 }, Date.now() + 30*DIA));
    await assertFails(usar(aluno('joao@aluno.metatreino.app', 'joao'), 'C1', 'joao@aluno.metatreino.app', 'joao', { usos:0, dias:30 }, Date.now() + 30*DIA));
  });
  it('registro de uso: aluno lê só o próprio; ninguém altera nem apaga; só admin lista', async ()=>{
    await semeia({ C1:{} }, { 'ana@exemplo.com': { plano:'gratuito' } });
    await usar(aluno(), 'C1', 'ana@exemplo.com', 'ana', { usos:0, dias:30 }, Date.now() + 30*DIA);
    await assertSucceeds(getDoc(doc(aluno(), 'cuponsPromo', 'C1', 'usos', 'ana@exemplo.com')));
    await assertFails(getDoc(doc(aluno('bia@exemplo.com', 'bia'), 'cuponsPromo', 'C1', 'usos', 'ana@exemplo.com')));
    await assertFails(getDocs(collection(aluno(), 'cuponsPromo', 'C1', 'usos')));
    await assertSucceeds(getDocs(collection(admin(), 'cuponsPromo', 'C1', 'usos')));
    await assertFails(deleteDoc(doc(aluno(), 'cuponsPromo', 'C1', 'usos', 'ana@exemplo.com')));
    await assertFails(deleteDoc(doc(admin(), 'cuponsPromo', 'C1', 'usos', 'ana@exemplo.com')));
    await assertFails(updateDoc(doc(admin(), 'cuponsPromo', 'C1', 'usos', 'ana@exemplo.com'), { dias:300 }));
  });
  it('admin: cancela/reativa/arquiva; não mexe em dias nem contador; não apaga cupom usado; arquivado não volta', async ()=>{
    await semeia({ C1:{ usos:1 }, C0:{} });
    const db = admin();
    await assertSucceeds(updateDoc(doc(db, 'cuponsPromo', 'C1'), { status:'cancelado', atualizadoEm:serverTimestamp() }));
    await assertSucceeds(updateDoc(doc(db, 'cuponsPromo', 'C1'), { status:'ativo' }));
    await assertFails(updateDoc(doc(db, 'cuponsPromo', 'C1'), { dias:365 }));
    await assertFails(updateDoc(doc(db, 'cuponsPromo', 'C1'), { usos:0 }));
    await assertFails(updateDoc(doc(db, 'cuponsPromo', 'C1'), { limite:0 }));
    await assertFails(deleteDoc(doc(db, 'cuponsPromo', 'C1')));
    await assertSucceeds(updateDoc(doc(db, 'cuponsPromo', 'C1'), { status:'arquivado', arquivadoEm:serverTimestamp() }));
    await assertFails(updateDoc(doc(db, 'cuponsPromo', 'C1'), { status:'ativo' }));
    await assertSucceeds(deleteDoc(doc(db, 'cuponsPromo', 'C0')));
  });
  it('concorrência: duas pessoas pelo último lugar — só uma consegue', async ()=>{
    await semeia({ L1:{ limite:1 } }, { 'ana@exemplo.com': { plano:'gratuito' }, 'bia@exemplo.com': { plano:'gratuito' } });
    const r = await Promise.allSettled([
      usar(aluno(), 'L1', 'ana@exemplo.com', 'ana', { usos:0, dias:30 }, Date.now() + 30*DIA),
      usar(aluno('bia@exemplo.com', 'bia'), 'L1', 'bia@exemplo.com', 'bia', { usos:0, dias:30 }, Date.now() + 30*DIA) ]);
    if(r.filter(x=>x.status === 'fulfilled').length !== 1) throw new Error('esperava exatamente 1 uso: ' + JSON.stringify(r.map(x=>x.status)));
  });
});
