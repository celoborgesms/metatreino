// RC35.2 — prontidão contextual, assistente local, P5/P6/P8 (núcleo puro).
// Uso: node testes/rc352-prontidao-assistente-treino.test.js
'use strict';
const M = require('../fonte/app-plus/999999-rc352-prontidao-assistente-treino.js');
let ok = 0, falhas = 0;
function conf(nome, cond, extra) {
  if (cond) { ok++; console.log('  ok  ', nome); }
  else { falhas++; console.log('  FALHA', nome, extra ? '— ' + JSON.stringify(extra) : ''); }
}

console.log('[Prontidão: dedupe e atalhos]');
const P = { nivel:'manter', titulo:'Manter cargas — semana leve', txt:'Faça o treino normal.',
  motivos:['semana leve do ciclo (deload)', 'esforço: as 2 últimas musculações foram 9 e 9/10'] };
const id1 = M.prontidaoId(P, new Date('2026-12-16T12:47:00-04:00'), 'Pernas');
const id2 = M.prontidaoId(P, new Date('2026-12-16T18:00:00-04:00'), 'Pernas');
const id3 = M.prontidaoId({ ...P, nivel:'boa' }, new Date('2026-12-16T12:47:00-04:00'), 'Pernas');
conf('mesmo dia/nível/motivos gera mesmo ctxId', id1 === id2, { id1, id2 });
conf('nível diferente gera outro ctxId', id1 !== id3);
conf('atalhos contextuais completos', M.atalhosProntidao(P).map(a => a.id).join(',') ===
  'porque,subir,adaptar,cansado_dor,carga_semana');

console.log('[Assistente: follow-ups, lacunas e não roubar pendências]');
const ctx = { topico:'prontidao', em:Date.now() };
const casos = [
  ['e se eu subir só no último?', 'subir_ultimo'],
  ['e amanhã?', 'amanha'],
  ['troca esse aí', 'trocar_contexto'],
  ['quero outro', 'trocar_contexto'],
  ['posso subir?', 'subir_contexto'],
  ['e quantas repetições?', 'series_reps'],
  ['por quê?', 'explicar'],
  ['explica a decisão', 'explicar'],
  ['desfazer', 'desfazer'],
  ['quero treinar hoje', 'treino_hoje'],
  ['o que eu faço hoje?', 'treino_hoje'],
  ['abre o treino', 'treino_hoje'],
  ['pula hoje', 'pular_hoje'],
  ['adiar pra amanhã', 'remarcar_amanha'],
  ['resumo do treinador', 'resumo_treinador'],
  ['como está meu deltoide posterior?', 'deltoide'],
  ['não tenho barra fixa', 'equipamentos'],
  ['progressão em casa', 'progressao_casa']
];
casos.forEach(([txt, tipo]) => {
  const c = M.classificar(txt, ctx);
  conf(`"${txt}" -> ${tipo}`, c && c.tipo === tipo, c);
});
conf('sim nu não é roubado', M.classificar('sim', ctx) === null);
conf('não nu não é roubado', M.classificar('não', ctx) === null);
conf('dor no peito não é interceptada', M.classificar('estou com dor no peito', ctx) === null);
conf('sem contexto, "e amanhã?" não finge memória',
  M.classificar('e amanhã?', { topico:'prontidao', em:Date.now() - 4 * 3600000 }) === null);
conf('"não estou cansado" resolve fato, não renova',
  (M.classificar('não estou cansado', ctx) || {}).fato === 'cansaco');
conf('"sem dor hoje" resolve fato de dor',
  (M.classificar('sem dor hoje', ctx) || {}).fato === 'dor');
conf('"dor no joelho ontem, hoje passou" resolve dor',
  (M.classificar('dor no joelho ontem, hoje passou', ctx) || {}).fato === 'dor');
conf('"tá doendo meu joelho" identifica região',
  (M.classificar('tá doendo meu joelho', ctx) || {}).regiao === 'joelho');
conf('"meu joelho dói" identifica região',
  (M.classificar('meu joelho dói', ctx) || {}).regiao === 'joelho');
conf('"tô morto" vira cansaço', (M.classificar('tô morto', ctx) || {}).tipo === 'cansado_slang');
conf('proposta expirada é recusada', M.propostaExpirada({ id:'x', expiraEm:Date.now() - 1 }));
conf('proposta válida não expira', !M.propostaExpirada({ id:'x', expiraEm:Date.now() + 1000 }));

console.log('[P5 equipamentos reais]');
const semNada = { equip:'casa', level:'iniciante', casaEquip:{ barra:false, banco:false, paralelas:false } };
const comTudo = { equip:'casa', level:'intermediario', casaEquip:{ barra:true, banco:true, paralelas:true } };
const antigo = { equip:'casa', level:'iniciante' };
conf('barra fixa exige barra', !M.permitidoSetup({ name:'Barra Fixa' }, semNada) &&
  M.permitidoSetup({ name:'Barra Fixa' }, comTudo));
conf('chin-up exige barra', !M.permitidoSetup({ name:'Chin-up (barra pegada supinada)' }, semNada));
conf('paralelas exige paralelas', !M.permitidoSetup({ name:'Mergulho nas Paralelas' }, semNada));
conf('mergulho no banco exige banco/mesa', !M.permitidoSetup({ name:'Mergulho no Banco' }, semNada));
conf('remada invertida aceita banco OU barra',
  !M.permitidoSetup({ name:'Remada Invertida (mesa/barra baixa)' }, semNada) &&
  M.permitidoSetup({ name:'Remada Invertida (mesa/barra baixa)' },
    { equip:'casa', casaEquip:{ barra:true, banco:false, paralelas:false } }));
conf('supino com halteres exige banco no modo halteres',
  !M.permitidoSetup({ name:'Supino Reto com Halteres' },
    { equip:'halteres', casaEquip:{ barra:false, banco:false, paralelas:false } }));
conf('remada unilateral não exige banco',
  M.permitidoSetup({ name:'Remada Unilateral com Haltere' },
    { equip:'halteres', casaEquip:{ barra:false, banco:false, paralelas:false } }));
conf('plano antigo sem casaEquip fica inalterado',
  M.permitidoSetup({ name:'Barra Fixa' }, antigo));
conf('custom sem barrafixa não recebe barra fixa apesar da tag casa',
  !M.permitidoSetup({ name:'Barra Fixa', equip:['academia','casa'] },
    { equip:'custom', equipList:['halteres','banco'] }));
conf('custom com barrafixa recebe barra fixa',
  M.permitidoSetup({ name:'Barra Fixa', equip:['academia','casa'] },
    { equip:'custom', equipList:['barrafixa'] }));

const banco = [
  { name:'Costas', items:[
    { name:'Barra Fixa', sub:'Dorsais', equip:['academia','casa'] },
    { name:'Remada com Toalha na Porta', sub:'Costas', equip:['casa'], improv:true },
    { name:'Superman', sub:'Lombar', equip:['casa','halteres','academia'] }
  ]},
  { name:'Peito', items:[
    { name:'Flexão Inclinada (pés elevados)', sub:'Peito Superior', equip:['casa','halteres','academia'] },
    { name:'Flexão de Braço', sub:'Peito', equip:['casa','halteres','academia'] }
  ]}
];
const dia = [
  { id:'barra-fixa', name:'Barra Fixa', part:'Costas', sets:4, reps:'5-8', rest:'90s' },
  { id:'flexao-inclinada-pes-elevados', name:'Flexão Inclinada (pés elevados)', part:'Peito', sets:3, reps:'8-12', rest:'60s' }
];
const filtrado = M.filtrarDia(JSON.parse(JSON.stringify(dia)), banco, semNada, {});
conf('filtro troca proibidos por alternativas do grupo',
  filtrado.length === 2 && filtrado.every(e => M.permitidoSetup(e, semNada)), filtrado);
conf('filtro preserva séries/reps/descanso',
  filtrado[0].sets === 4 && filtrado[0].reps === '5-8' && filtrado[0].rest === '90s' &&
  filtrado[1].sets === 3 && filtrado[1].reps === '8-12');
conf('plano antigo sem casaEquip não é filtrado',
  JSON.stringify(M.filtrarDia(JSON.parse(JSON.stringify(dia)), banco, antigo, {})) === JSON.stringify(dia));
const semAlt = M.filtrarDia([
  { id:'superman', name:'Superman', part:'Costas', sets:3, reps:'12-15', rest:'45s' },
  { id:'barra-fixa', name:'Barra Fixa', part:'Costas', sets:4, reps:'5-8', rest:'90s' }
], [{ name:'Costas', items:[{ name:'Barra Fixa', sub:'Dorsais', equip:['casa'] },
  { name:'Superman', sub:'Lombar', equip:['casa'] }] }], semNada, {});
conf('sem alternativa, remove e soma série ao mesmo grupo',
  semAlt.length === 1 && semAlt[0].name === 'Superman' && semAlt[0].sets === 4, semAlt);

console.log('[P6 deltoide derivado]');
conf('elevação lateral é lateral principal', M.deltoidePartes({ name:'Elevação Lateral com Halteres' }).lateral === 'prim');
conf('face pull é posterior principal', M.deltoidePartes({ name:'Face Pull no Cabo' }).posterior === 'prim');
conf('elevação Y é só apoio posterior', M.deltoidePartes({ name:'Elevação Y (halteres leves)' }).posterior === 'sec');
conf('desenvolvimento é anterior principal/lateral secundário',
  M.deltoidePartes({ name:'Desenvolvimento com Halteres' }).anterior === 'prim' &&
  M.deltoidePartes({ name:'Desenvolvimento com Halteres' }).lateral === 'sec');
const vol = M.deltoideVolume([{ exercises:[
  { name:'Desenvolvimento com Halteres', sets:4 },
  { name:'Elevação Lateral com Halteres', sets:3 },
  { name:'Face Pull no Cabo', sets:2 }
]}]);
conf('volume ponderado das três partes', vol.anterior === 4 && vol.lateral === 5 && vol.posterior === 2, vol);

console.log('[P8 progressão nomeada]');
conf('flexão sem banco progride para diamante',
  M.proximaVariacao('flexao-de-braco', semNada).para === 'flexao-diamante');
conf('flexão com banco progride para pés elevados',
  M.proximaVariacao('flexao-de-braco', comTudo).para === 'flexao-inclinada-pes-elevados');
conf('pike sem banco não inventa degrau', M.proximaVariacao('pike-push-up', semNada) === null);
conf('remada toalha sem mesa/barra não inventa degrau',
  M.proximaVariacao('remada-com-toalha-na-porta', semNada) === null);
conf('remada invertida com barra progride para barra fixa',
  M.proximaVariacao('remada-invertida-mesa-barra-baixa', comTudo).para === 'barra-fixa');
const agora = Date.now();
const topo = [
  { date:agora - 86400000, sets:[{ reps:12 }, { reps:12 }, { reps:13 }] },
  { date:agora - 4 * 86400000, sets:[{ reps:12 }, { reps:12 }, { reps:12 }] }
];
conf('domínio exige 2 sessões no topo', M.dominio(topo, '8-12', 3, agora));
conf('uma sessão só não domina', !M.dominio(topo.slice(0, 1), '8-12', 3, agora));
conf('série de ajuste não conta como domínio',
  !M.dominio([{ date:agora, qual:'ajuste', sets:[{ reps:12 }] }, topo[1]], '8-12', 1, agora));
conf('regressão detecta abaixo do piso em 2 sessões',
  M.regressao([
    { date:agora - 86400000, sets:[{ reps:5 }, { reps:8 }] },
    { date:agora - 4 * 86400000, sets:[{ reps:6 }, { reps:8 }] }
  ], '8-12', agora));
conf('variação anterior é nomeada', M.anteriorVariacao('flexao-arqueiro').para === 'flexao-inclinada-pes-elevados');

console.log(`\nRC35.2 lógica: ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
