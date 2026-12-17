// RC 35.7 item 5 — Premium "plano que se ajusta": lógica + regressões.
// Só o pacote aprovado: ajuste semanal, Plano B, diagnóstico,
// modo meta/prova e relatório mensal. Básico/segurança não rebaixam.
const M = require('../fonte/app-plus/999999-rc357-d-premium.js');
let ok = 0, falhas = 0;
function t(nome, cond){ if(cond){ ok++; } else { falhas++; console.log('FALHOU:', nome); } }
const DIA = 86400000;

// ---------- gates: Premium novo bloqueia Básico; Básico/segurança livres ----------
for(const rec of ['ajusteSemanal', 'planoB', 'diagnosticoPremium', 'metaProva', 'relatorioMensal']){
  t('gate ' + rec + ' basico nao', M.podeUsar(false, rec) === false);
  t('gate ' + rec + ' premium sim', M.podeUsar(true, rec) === true);
  t('recurso ' + rec + ' tem nome/txt', !!(M.RECURSOS[rec].nome && M.RECURSOS[rec].txt));
}
for(const livre of ['treino', 'registro', 'video-do-treino', 'prontidao', 'aviso-dor',
                    'seguranca-dor', 'fechamento-semana', 'resumo-semana',
                    'mapa-muscular', 'comunidade', 'metas', 'provas'])
  t('livre no basico: ' + livre, M.podeUsar(false, livre) === true);

// ---------- tabela honesta ----------
const linhas = M.planosLinhas();
const linha = re => linhas.find(l => re.test(l[0]));
t('tabela prontidao basico', linha(/Prontidão/)[1] === true);
t('tabela fechamento basico', linha(/Fechamento/)[1] === true);
t('tabela mapa/comunidade basico', linha(/Mapa muscular/)[1] === true &&
  linha(/Comunidade/)[1] === true);
t('tabela ajuste premium', linha(/Ajuste semanal/)[1] === false && linha(/Ajuste semanal/)[2] === true);
t('tabela plano B premium', linha(/Plano B/)[1] === false && linha(/Plano B/)[2] === true);
t('tabela diagnostico premium', linha(/Diagnóstico/)[1] === false);
t('tabela meta/prova premium sem tirar metas do basico',
  linha(/Modo meta\/prova/)[1] === false && linha(/metas e provas/)[1] === true);
t('tabela relatorio mensal premium', linha(/Relatório mensal/)[1] === false);
t('tabela sem alimentacao removida', !linhas.some(l => /alimentar/i.test(l[0])));
t('tabela temas preservada', linha(/^Temas/)[1] === '4 + temporada' &&
  linha(/^Temas/)[2] === '9 + temporada');
t('tabela sem assistente fantasma', !linhas.some(l => /assistente/i.test(l[0])));

// ---------- ajuste semanal: uma mudança, prioridades, antes/depois ----------
const base = { gruposSemana:['Peito', 'Costas', 'Pernas', 'Ombro'],
  volumeGrupos:{ Peito:{ series:12, exercicios:4 }, Costas:{ series:12, exercicios:4 },
    Pernas:{ series:14, exercicios:4 }, Ombro:{ series:8, exercicios:3 },
    'Glúteos':{ series:6, exercicios:2 } },
  totalSeriesSemana:52, totalExerciciosSemana:17, prioridades:['Peito'] };
let r = M.ajusteSemanal({ ...base, lift:{ cumprimento:1, rpeMedio:7, exaustos:0 },
  falhas:{ dor:2 } });
t('dor vence avanco', r.decisao === 'proteger-dor' && r.proposta.acao.kind === 'deload');
t('dor nao paywalla fluxo gratis', /grátis/.test(r.proposta.motivo));
r = M.ajusteSemanal({ ...base, lift:{ cumprimento:1, rpeMedio:6, exaustos:0 }, deload:true });
t('deload nao avanca', r.decisao === 'manter' && r.proposta === null);
r = M.ajusteSemanal({ ...base, lift:{ cumprimento:1, rpeMedio:9, exaustos:1 },
  run:{ cumprimento:1, rpeMedio:8, exaustos:1, kmFeito:20, kmPlanejado:15 } });
t('esforco alto semana leve', r.proposta.tipo === 'semana-leve' &&
  /52 séries/.test(r.proposta.antes) && /35 séries/.test(r.proposta.depois));
r = M.ajusteSemanal({ ...base, lift:{ cumprimento:1, rpeMedio:7.5, exaustos:0 },
  run:{ cumprimento:1, rpeMedio:7, exaustos:0, kmFeito:18, kmPlanejado:15 },
  corridaPernas:{ sessoesPernas:2, rpePernas:8.5 } });
t('corrida x pernas protege pernas', r.proposta.tipo === 'proteger-pernas' &&
  r.proposta.acao.delta === -1 && r.proposta.acao.grupos.includes('Pernas'));
t('antes/depois pernas concreto', /Pernas: 14/.test(r.proposta.antes) &&
  /Pernas: 10/.test(r.proposta.depois));
r = M.ajusteSemanal({ ...base, lift:{ cumprimento:0.6, rpeMedio:7, exaustos:0 },
  falhas:{ tempo:3 } });
t('tempo encurta nao prioritario', r.proposta.tipo === 'versao-curta-semana' &&
  !r.proposta.acao.grupos.includes('Peito'));
r = M.ajusteSemanal({ ...base, lift:{ cumprimento:0.4, rpeMedio:7, exaustos:0 },
  semanasBaixas:1 });
t('aderencia baixa repetida encolhe', r.proposta.tipo === 'volume-menos');
r = M.ajusteSemanal({ ...base, lift:{ cumprimento:0.4, rpeMedio:7, exaustos:0 },
  semanasBaixas:0 });
t('primeira semana baixa nao compensa', r.decisao === 'manter' && r.proposta === null);
r = M.ajusteSemanal({ ...base, lift:{ cumprimento:0.8, rpeMedio:7, exaustos:0 },
  falhas:{ equipamento:3 } });
t('equipamento repetido vira plano B', r.proposta.tipo === 'plano-b' &&
  r.proposta.acao.cenario === 'academia-fechada');
r = M.ajusteSemanal({ ...base, lift:{ cumprimento:0.8, rpeMedio:7, exaustos:0 },
  falhas:{ dupla:2 } });
t('dupla repetida vira plano B solo', r.proposta.acao.cenario === 'dupla-indisponivel');
r = M.ajusteSemanal({ ...base, lift:{ cumprimento:0.8, rpeMedio:7, exaustos:0 },
  equilibrio:{ razaoEmpurrarPuxar:1.5, razaoQuadPost:1.1 } });
t('equilibrio aponta troca existente', r.proposta.tipo === 'equilibrio' &&
  /gratuita/.test(r.proposta.motivo));
r = M.ajusteSemanal({ ...base, lift:{ cumprimento:1, rpeMedio:7, exaustos:0 },
  run:{ cumprimento:1, rpeMedio:7, exaustos:0, kmFeito:15, kmPlanejado:15 },
  estagnados:2 });
t('avanco um grupo prioritario', r.proposta.tipo === 'volume-mais' &&
  r.proposta.acao.grupos.length === 1 && r.proposta.acao.grupos[0] === 'Peito');
t('avanco antes/depois', /12 séries/.test(r.proposta.antes) && /16 séries/.test(r.proposta.depois));
r = M.ajusteSemanal({ ...base, lift:{ cumprimento:1, rpeMedio:7, exaustos:0 },
  ajusteAtual:{ Peito:2 } });
t('teto de volume nao inventa avanco', r.proposta === null || r.proposta.tipo !== 'volume-mais');
r = M.ajusteSemanal({ temMusculacao:false,
  run:{ cumprimento:1, rpeMedio:9, exaustos:2, kmFeito:25, kmPlanejado:15 } });
t('so corrida nao recebe deload de musculacao',
  r.proposta.tipo === 'semana-leve-corrida' && r.proposta.acao.kind === 'orientacao');
r = M.ajusteSemanal({});
t('sem dados honesto', r.decisao === 'sem-dados' && r.proposta === null);
r = M.ajusteSemanal({ ...base, lift:{ cumprimento:1, rpeMedio:7, exaustos:0 },
  prontidaoNivel:'leve' });
t('prontidao leve trava avanco', !r.proposta || r.proposta.tipo !== 'volume-mais');
// matriz: no máximo uma proposta, sempre com motivo/antes/depois quando existe
let matrizOk = true;
for(const cump of [0, 0.4, 0.8, 1])
 for(const rpe of [null, 6, 9])
  for(const dor of [0, 2])
   for(const km of [0, 25]){
     const d = M.ajusteSemanal({ ...base,
       lift:{ cumprimento:cump, rpeMedio:rpe, exaustos:rpe === 9 ? 2 : 0 },
       run:{ cumprimento:cump, rpeMedio:rpe, exaustos:0, kmFeito:km, kmPlanejado:15 },
       falhas:{ dor, tempo:2, equipamento:2 }, semanasBaixas:1,
       equilibrio:{ razaoEmpurrarPuxar:1.6, razaoQuadPost:1.9 } });
     if(d.proposta && !(d.proposta.motivo && d.proposta.antes && d.proposta.depois &&
        d.proposta.acao && d.proposta.acao.kind)) matrizOk = false;
     if(dor >= 2 && d.proposta && d.proposta.tipo !== 'proteger-dor') matrizOk = false;
   }
t('matriz ajuste: uma proposta completa, dor primeiro', matrizOk);

// ---------- Plano B ----------
const banco = [
  { name:'Peito', items:[
    { name:'Supino Reto com Barra', sub:'Peito (força)', equip:['academia'] },
    { name:'Supino Reto com Halteres', sub:'Peito', equip:['academia', 'halteres'] },
    { name:'Flexão de Braço', sub:'Peito / Tríceps', equip:['academia', 'halteres', 'casa'] },
    { name:'Flexão com Mãos Elevadas', sub:'Peito Inferior', equip:['casa'] } ] },
  { name:'Costas', items:[
    { name:'Puxada Frontal no Pulley', sub:'Dorsais', equip:['academia'] },
    { name:'Barra Fixa', sub:'Dorsais / Bíceps', equip:['academia', 'casa'] },
    { name:'Remada Invertida (mesa/barra baixa)', sub:'Costas', equip:['casa', 'academia'] },
    { name:'Remada com Toalha na Porta', sub:'Costas', equip:['casa'], improv:true },
    { name:'Superman', sub:'Lombar', equip:['casa'] } ] },
  { name:'Ombro', items:[
    { name:'Desenvolvimento com Barra', sub:'Ombro (força)', equip:['academia'] },
    { name:'Pike Push-up', sub:'Ombro', equip:['casa', 'academia'] },
    { name:'Elevação Lateral com Garrafas', sub:'Ombro Lateral', equip:['casa'], improv:true } ] },
  { name:'Pernas', items:[
    { name:'Agachamento com Barra', sub:'Quadríceps', equip:['academia'] },
    { name:'Leg Press', sub:'Quadríceps', equip:['academia'] },
    { name:'Agachamento Livre (Peso Corporal)', sub:'Quadríceps', equip:['casa'] },
    { name:'Afundo Alternado', sub:'Quadríceps', equip:['casa'] } ] },
  { name:'Tríceps', items:[
    { name:'Tríceps na Polia com Barra', sub:'Tríceps', equip:['academia'] },
    { name:'Mergulho no Banco', sub:'Tríceps', equip:['casa'] },
    { name:'Flexão Diamante', sub:'Tríceps', equip:['casa'] } ] },
  { name:'Core', items:[
    { name:'Prancha', sub:'Core', equip:['casa'], iso:true },
    { name:'Abdominal', sub:'Reto abdominal', equip:['casa'] } ] },
  { name:'Glúteos', items:[
    { name:'Ponte de Glúteo', sub:'Glúteos', equip:['casa'] } ] }
];
const dia = [
  { id:'supino-reto-com-barra', name:'Supino Reto com Barra', part:'Peito', sets:4, reps:'8-12', equip:['academia'] },
  { id:'puxada-frontal-no-pulley', name:'Puxada Frontal no Pulley', part:'Costas', sets:3, reps:'10-12', equip:['academia'] },
  { id:'desenvolvimento-com-barra', name:'Desenvolvimento com Barra', part:'Ombro', sets:3, reps:'8-10', equip:['academia'] },
  { id:'agachamento-com-barra', name:'Agachamento com Barra', part:'Pernas', sets:4, reps:'8-10', equip:['academia'] },
  { id:'triceps-na-polia-com-barra', name:'Tríceps na Polia com Barra', part:'Tríceps', sets:3, reps:'12-15', equip:['academia'] },
  { id:'prancha', name:'Prancha', part:'Core', sets:3, reps:'30s', unit:'tempo', equip:['casa'] }
];
const diaAntes = JSON.stringify(dia);
let b = M.planoB({ cenario:'academia-fechada', exercicios:dia, banco, casa:{} });
t('plano B casa sem pressupor aparelho', b.itens.length >= 5 &&
  !b.itens.some(i => /barra fixa|mergulho no banco|remada invertida/i.test(i.paraNome)));
t('plano B mantem series do principal', b.itens[0].sets === 4 && b.itens[0].trocou);
t('plano B nao destroi principal (entrada intacta)', JSON.stringify(dia) === diaAntes);
t('plano B nota so hoje', /só para hoje/.test(b.nota));
b = M.planoB({ cenario:'academia-fechada', exercicios:dia, banco,
  casa:{ barra:true, banco:true, paralelas:false, halteres:true } });
t('plano B com equipamento marcado usa halteres/banco',
  b.itens.some(i => /halteres/i.test(i.paraNome)) &&
  b.avisos.some(a => /barra fixa/.test(a)));
b = M.planoB({ cenario:'viagem', exercicios:dia, banco, casa:{} });
t('viagem sem equipamento', b.itens.length >= 5 &&
  !b.itens.some(i => /halteres|barra fixa/i.test(i.paraNome)));
b = M.planoB({ cenario:'tempo20', exercicios:dia, banco });
t('tempo20 cabe', b.itens.length <= 4 &&
  b.itens.reduce((s, i) => s + i.sets, 0) <= 7 && b.omitir.length >= 2 &&
  b.estimadoMin <= 22);
t('tempo20 mantem principal', b.itens.some(i => i.deId === 'supino-reto-com-barra'));
b = M.planoB({ cenario:'tempo30', exercicios:dia, banco });
t('tempo30 cabe', b.itens.reduce((s, i) => s + i.sets, 0) <= 11 && b.estimadoMin <= 32);
b = M.planoB({ cenario:'dor-leve', exercicios:dia, banco, regiaoDor:'Ombro' });
t('dor leve ombro protege', b.esforcoMax === 6 &&
  !b.itens.some(i => M.dorAfeta({ name:i.paraNome, part:i.paraPart }, 'Ombro')));
b = M.planoB({ cenario:'dor-leve', exercicios:dia, banco, regiaoDor:'Peito' });
t('dor peito seguranca sem plano', b.seguranca === true && b.itens.length === 0 &&
  /192/.test(b.avisos.join(' ')));
b = M.planoB({ cenario:'dor-leve', exercicios:dia, banco,
  regiaoDor:'Joelho', intensidadeDor:'forte' });
t('dor forte seguranca sem plano', b.seguranca === true && b.itens.length === 0);
b = M.planoB({ cenario:'dupla-indisponivel', exercicios:dia, banco });
t('dupla indisponivel solo seguro', b.esforcoMax === 8 &&
  !b.itens.some(i => /supino reto com barra|agachamento com barra/i.test(i.paraNome)) &&
  b.itens.some(i => i.paraNome === 'Puxada Frontal no Pulley'));
b = M.planoB({ cenario:'academia-fechada', exercicios:[], banco, casa:{} });
t('plano B sem treino nao inventa', b.itens.length === 0 && b.avisos.length > 0);
t('requisito casa barra/banco/paralelas',
  M.requisitoCasa({ name:'Barra Fixa' }).barra === true &&
  M.requisitoCasa({ name:'Mergulho no Banco' }).banco === true &&
  M.casaOk({ name:'Barra Fixa' }, {}) === false &&
  M.casaOk({ name:'Barra Fixa' }, { barra:true }) === true);

// ---------- diagnóstico / estagnação ----------
const agora = new Date(2026, 11, 16, 12).getTime();
const progress = {
  supino:[0, 7, 14, 21, 35].map((d, i) => ({ date:agora - (35 - d) * DIA,
    sets:[{ peso:i === 0 ? 60 : 58, reps:8 }] })),
  remada:[0, 7, 14, 21, 35].map(d => ({ date:agora - (35 - d) * DIA,
    sets:[{ peso:40 + d / 7 * 2, reps:10 }] })),
  rosca:[0, 3, 6].map(d => ({ date:agora - d * DIA, sets:[{ peso:10, reps:10 }] }))
};
let est = M.estagnacao(progress, { supino:'Supino', remada:'Remada' }, agora);
t('estagnacao detecta parado', est.length === 1 && est[0].nome === 'Supino');
t('estagnacao nao marca quem sobe', !est.some(e => e.nome === 'Remada'));
let dg = M.diagnostico({
  volume:{ peito:18, deltoide:12, triceps:10, dorsal:8, costas:4, biceps:6,
    quadriceps:18, posteriores:6, gluteos:8, abdomen:4 },
  deltoide:{ anterior:9, lateral:3, posterior:1 },
  empurrar:40, puxar:18, razaoEmpurrarPuxar:2.2,
  quadriceps:18, posteriores:6, razaoQuadPost:3,
  zerados:['obliquos'], estagnados:est,
  corrida:{ kmFeito:20, kmPlanejado:15, sessoesPernas:2, rpePernas:8 } });
t('diagnostico achados principais', dg.achados.length >= 5 && !!dg.proximoAjuste);
t('diagnostico empurrar/puxar', dg.achados.some(a => /Empurra/.test(a.titulo)));
t('diagnostico quad/post', dg.achados.some(a => /Quadríceps/.test(a.titulo)));
t('diagnostico deltoide posterior', dg.achados.some(a => /Deltoide posterior/.test(a.titulo)));
t('diagnostico corrida x pernas', dg.achados.some(a => /Corrida/.test(a.titulo)));
t('diagnostico sem regua universal', /sem régua universal/.test(dg.texto) &&
  !dg.achados.some(a => /ideal é|deveria ser \d/.test(a.texto)));
dg = M.diagnostico({});
t('diagnostico sem dados honesto', dg.achados.length === 0 && /Nada foi inventado/.test(dg.texto));

// ---------- modo meta/prova ----------
let meta = M.metaModo({ atual:70, alvo:80, inicio:60, prazo:agora + 70 * DIA,
  agora, ritmoSemanal:1.2, unidade:' kg' });
t('meta marcos', meta.ok && meta.pct === 50 && meta.marcos[1].atingido &&
  !meta.marcos[2].atingido);
t('meta ritmo sem promessa', /não uma promessa/.test(meta.leitura));
meta = M.metaModo({ atual:62, alvo:80, inicio:60, prazo:agora + 28 * DIA,
  agora, ritmoSemanal:0.5, unidade:' kg' });
t('meta apertada honesta', /faltaria|estender/.test(meta.leitura));
meta = M.metaModo({ atual:28, alvo:25, inicio:32, prazo:agora + 5 * DIA,
  agora, ritmoSemanal:0.8, unidade:' min' });
t('meta corrida direcao inversa + reta final', meta.ok && meta.pct === 57 &&
  meta.fases.some(f => /Reta final/.test(f.nome)));
meta = M.metaModo({ atual:null, alvo:80, inicio:60 });
t('meta sem registro nao inventa', meta.ok === false);
let prova = M.provaModo({ data:agora + 40 * DIA, km:21, maiorLonga:16,
  ritmoRecente:6, agora });
t('prova fases com taper', prova.ok && prova.fases.some(f => /taper/.test(f.nome)) &&
  prova.fases.some(f => /semana leve/.test(f.nome)));
t('prova ritmo referencia sem promessa', /não promessa/.test(prova.ritmo));
prova = M.provaModo({ data:agora + 10 * DIA, km:21, maiorLonga:8, agora });
t('prova longa curta sugere intercalar', /Intercalar/.test(prova.leitura));
prova = M.provaModo({ agora });
t('prova sem data nao inventa', prova.ok === false);

// ---------- relatório mensal ----------
const rel = M.relatorioMensal({ agora,
  liftHist:[
    { at:new Date(2026, 11, 2).getTime(), rpe:7 }, { at:new Date(2026, 11, 9).getTime(), rpe:8 },
    { at:new Date(2026, 10, 3).getTime(), rpe:7 }, { at:new Date(2026, 10, 20).getTime(), rpe:7 } ],
  runHist:[
    { at:new Date(2026, 11, 5).getTime(), distance:10, duration:60, rpe:7 },
    { at:new Date(2026, 10, 5).getTime(), distance:8, duration:50, rpe:7 },
    { at:new Date(2026, 11, 6).getTime(), distance:3, activity:'caminhada' } ],
  progress:{ supino:[{ date:new Date(2026, 11, 2).getTime(),
    sets:[{ peso:60, reps:8 }, { peso:60, reps:7 }] }] },
  nomes:{ supino:'Supino' },
  weights:[{ date:new Date(2026, 11, 1).getTime(), weight:80 },
           { date:new Date(2026, 11, 15).getTime(), weight:79.2 }],
  falhas:[{ at:new Date(2026, 11, 3).getTime(), motivo:'tempo' },
          { at:new Date(2026, 11, 4).getTime(), motivo:'dor' }],
  decisoes:[{ em:new Date(2026, 11, 10).getTime(), tipo:'volume-mais', acao:'aceitou' }],
  diasPlanoLift:4 });
t('relatorio mes parcial mesmo trecho', rel.parcial === true &&
  rel.lift.sessoes === 2 && rel.lift.sessoesAnt === 1);
t('relatorio km sem caminhada', rel.run.km === 10 && rel.run.kmAnt === 8);
t('relatorio volume real', rel.volumeKg === 900 && rel.series === 2);
t('relatorio recordes/falhas/peso/decisoes', rel.recordes[0].nome === 'Supino' &&
  rel.falhas.tempo === 1 && rel.falhas.dor === 1 &&
  rel.peso.delta === -0.8 && rel.decisoes.length === 1);
const texto = M.relatorioTexto(rel, 'Aluno');
t('relatorio texto compartilhavel', /relatório mensal/.test(texto) &&
  /Musculação: 2/.test(texto) && /Sem promessa/.test(texto));
const relVazio = M.relatorioMensal({ agora, liftHist:[], runHist:[], progress:{} });
t('relatorio vazio honesto', relVazio.temDados === false &&
  /Nada foi inventado/.test(M.relatorioTexto(relVazio)));

// ---------- regressões: Básico continua igual ----------
const MT355 = require('../fonte/app-plus/999999-rc355-graficos-perfil-semana-videos.js');
const MT353 = require('../fonte/app-plus/999999-rc353-treinador-silencioso.js');
const fech = MT355.decisaoSemana({
  lift:{ cumprimento:1, rpeMedio:7, rpeN:2, exaustos:0 },
  run:{ cumprimento:1, rpeMedio:7, rpeN:2, exaustos:0, kmFeito:15, kmPlanejado:15 },
  progressaoPronta:true });
t('regressao fechamento basico intacto', fech.decisao === 'avancar');
t('regressao dor basico seguranca', MT353.dorDecisao('Peito', 'forte').adaptar === false);
t('regressao tempo basico intacto',
  MT353.propostaTempo(20, dia, 60).omitir.length > 0);

console.log('rc357-d-premium: ' + ok + ' ok, ' + falhas + ' falhas');
process.exit(falhas ? 1 : 0);
