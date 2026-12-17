// RC 35.6 — lógica: sessão, organizar seguro, falta real, cliques, vídeos.
const MT356 = require('../fonte/app-plus/999999-rc356-correcoes-aparelho.js');
let ok = 0, falhas = 0;
function t(nome, cond){ if(cond){ ok++; } else { falhas++; console.log('FALHOU:', nome); } }
const DIA = 86400000;
// quarta 2026-12-16 (semana seg 14 .. dom 20)
const qua = new Date(2026, 11, 16, 18, 30).getTime();
const ter = new Date(2026, 11, 15, 18, 0).getTime();
const seg = new Date(2026, 11, 14, 18, 0).getTime();

// sessão: estados e transições só explícitas
t('parado', MT356.sessaoEstado(null, null, '2026-12-16') === 'parado');
t('rodando', MT356.sessaoEstado({ inicio:1 }, null, 'x') === 'rodando');
t('pausado', MT356.sessaoEstado({ inicio:1, pausadoDesde:2 }, null, 'x') === 'pausado');
t('encerrado hoje', MT356.sessaoEstado(null, '2026-12-16', '2026-12-16') === 'encerrado');
t('encerrado ontem volta parado', MT356.sessaoEstado(null, '2026-12-15', '2026-12-16') === 'parado');
['render', 'trocar-aba', 'voltar-app', 'abrir-exercicio', 'minimizar'].forEach(a => {
  t('nao religa: ' + a, !MT356.sessaoTransicao('pausado', a).permitido &&
    MT356.sessaoTransicao('pausado', a).estado === 'pausado');
  t('nao comeca: ' + a, !MT356.sessaoTransicao('parado', a).permitido);
});
t('reiniciar pausado continua pausado',
  MT356.sessaoTransicao('pausado', 'reiniciar').estado === 'pausado');
t('reiniciar parado nao liga', !MT356.sessaoTransicao('parado', 'reiniciar').permitido);
t('encerrar pausado', MT356.sessaoTransicao('pausado', 'encerrar').estado === 'encerrado');
t('registrar nao religa encerrado',
  !MT356.sessaoTransicao('encerrado', 'registrar-primeiro').permitido);
t('comecar manual religa encerrado',
  MT356.sessaoTransicao('encerrado', 'comecar-manual').estado === 'rodando');
t('notificacao so rodando', MT356.sessaoNotifica('rodando') &&
  !MT356.sessaoNotifica('pausado') && !MT356.sessaoNotifica('encerrado'));

// organizar: treino feito ontem (terça) não vai para sexta nem vira falta
const antes = [
  { k:'A', name:'Treino A', dayIdx:1, dayName:'Segunda', exercises:[{ id:'supino' }] },
  { k:'B', name:'Treino B', dayIdx:2, dayName:'Terça', exercises:[{ id:'agachamento' }] },
  { k:'C', name:'Treino C', dayIdx:4, dayName:'Quinta', exercises:[{ id:'remada' }] },
  { k:'D', name:'Treino D', dayIdx:5, dayName:'Sexta', exercises:[{ id:'terra' }] }];
const hist = [{ id:'B', dayIdx:2, at:ter }]; // B feito ontem
const travados = MT356.diasTravados(antes, hist, qua);
t('passado travado', travados.includes('A') && travados.includes('B'));
t('futuro livre', !travados.includes('C') && !travados.includes('D'));
// proposta antiga (bug): permuta tudo, B vai para sexta
const propostaBug = [
  { k:'D', name:'Treino D', dayIdx:1, dayName:'Segunda', exercises:[{ id:'terra' }] },
  { k:'C', name:'Treino C', dayIdx:2, dayName:'Terça', exercises:[{ id:'remada2' }] },
  { k:'A', name:'Treino A', dayIdx:4, dayName:'Quinta', exercises:[{ id:'supino' }] },
  { k:'B', name:'Treino B', dayIdx:5, dayName:'Sexta', exercises:[{ id:'agachamento2' }] }];
const seguro = MT356.organizarSeguro(antes, propostaBug, travados);
const porK = {}; seguro.forEach(w => { porK[w.k] = w; });
t('B continua terça', porK.B.dayIdx === 2);
t('B exercicios intactos', porK.B.exercises[0].id === 'agachamento');
t('A continua segunda', porK.A.dayIdx === 1);
t('futuro pode reorganizar', [4, 5].includes(porK.C.dayIdx) && [4, 5].includes(porK.D.dayIdx) &&
  porK.C.dayIdx !== porK.D.dayIdx);
const mud = MT356.mudancasOrganizar(antes, seguro);
t('previa sem mover passado', !mud.some(m => m.k === 'A' || m.k === 'B'));

// falta real: B feito ontem não é falta; A sem registro é falta
let faltas = MT356.faltasReais(antes, hist, qua, seg - 30 * DIA, []);
t('feito ontem nao falta', !faltas.some(w => w.k === 'B'));
t('sem registro falta', faltas.some(w => w.k === 'A'));
// estado já deslocado: B agora na sexta, mas histórico diz feito terça
const deslocado = antes.map(w => w.k === 'B' ? { ...w, dayIdx:5, dayName:'Sexta' }
  : w.k === 'D' ? { ...w, dayIdx:2, dayName:'Terça' } : w);
faltas = MT356.faltasReais(deslocado, hist, qua, seg - 30 * DIA, []);
t('deslocado nao inventa falta do dia treinado', !faltas.some(w => w.dayIdx === 2));
t('deslocado B nao falta', !faltas.some(w => w.k === 'B'));
// treinou outro treino no dia: não falta
faltas = MT356.faltasReais(antes, [{ id:'X', at:seg }], qua, seg - 30 * DIA, []);
t('treinou no dia nao falta', !faltas.some(w => w.k === 'A'));

// cliques
t('cargas destino cargas', MT356.cliqueDestino('cargas') === 'cargas');
t('nenhum destino avisos', ['cargas', 'recuperacao', 'retomada', 'corrida_analise',
  'consistencia', 'analise_semana'].every(k => MT356.cliqueDestino(k) !== 'avisos'));

// vídeos: classificação separada
const casos = [
  [{ reason:'quotaExceeded', status:403 }, 'cota-diaria'],
  [{ reason:'dailyLimitExceeded', status:403 }, 'cota-diaria'],
  [{ reason:'rateLimitExceeded', status:403 }, 'limite-temporario'],
  [{ reason:'userRateLimitExceeded', status:429 }, 'limite-temporario'],
  [{ reason:'API_KEY_HTTP_REFERRER_BLOCKED', status:403 }, 'restricao'],
  [{ reason:'API_KEY_SERVICE_BLOCKED', status:403 }, 'restricao'],
  [{ reason:'SERVICE_DISABLED' }, 'api-nao-ativada'],
  [{ reason:'keyInvalid', status:400 }, 'chave-recusada'],
  [{ status:403 }, 'desconhecido'],
  [{ status:400 }, 'desconhecido'],
  [{ code:'sem-chave' }, 'sem-chave'],
  [{ code:'limite-aparelho' }, 'limite-aparelho'],
  [{ code:'ok' }, 'funcionando']];
casos.forEach(([entrada, esperado]) => {
  const st = MT356.videoStatus(entrada);
  t('video ' + esperado, st.id === esperado && !!st.proximo && !/AIza|key=/.test(st.titulo + st.proximo));
});
t('cota explica reset pacifico', /Pacífico/.test(MT356.videoStatus({ reason:'quotaExceeded' }).proximo));
t('rate nao e cota diaria', !/cota diária do projeto/.test(
  MT356.videoStatus({ reason:'rateLimitExceeded' }).titulo));

console.log(`RC35.6 lógica: ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
