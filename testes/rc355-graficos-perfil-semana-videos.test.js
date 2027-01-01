// RC 35.5 — lógica: gráficos, Perfil, fechamento semanal, vídeos.
const MT355 = require('../fonte/app-plus/999999-rc355-graficos-perfil-semana-videos.js');
let ok = 0, falhas = 0;
function t(nome, cond){ if(cond){ ok++; } else { falhas++; console.log('FALHOU:', nome); } }
const DIA = 86400000;

// comparação parcial × mesmo trecho, % só com base suficiente
let c = MT355.comparacao({ atual:120, anteriorTrecho:100, parcial:true, baseMinima:10 });
t('comparacao rel 20%', Math.abs(c.rel - 0.2) < 1e-9 && c.mostrarPct && c.parcial);
c = MT355.comparacao({ atual:13, anteriorTrecho:5, baseMinima:10 });
t('base pequena sem % enganoso', c.mostrarPct === false && c.dif === 8);
c = MT355.comparacao({ atual:0, anteriorTrecho:0 });
t('sem base nao inventa %', c.rel === null && c.mostrarPct === false);

// ritmo: menor é mais rápido, mediana das pontas ignora outlier
let p = MT355.tendenciaPace([
  { t:1, v:6.0 }, { t:2, v:6.1 }, { t:3, v:5.9 },
  { t:4, v:9.5 }, { t:5, v:5.5 }, { t:6, v:5.4 }, { t:7, v:5.6 }]);
t('pace mais rapido', p.leitura === 'mais-rapido' && p.difSeg > 0);
p = MT355.tendenciaPace([{ t:1, v:5.5 }]);
t('pace poucos dados', p.suficiente === false);

// volume: fonte única injetada, resumo só sem entrada real no dia
const calc = entradas => ({ kg: entradas[0].sets.reduce((s, x) => s + x.peso * x.reps, 0), kgExtra:0 });
const vol = MT355.volumeEntre(
  { supino:[{ date:1000, sets:[{ peso:50, reps:10 }] }] },
  { supino:[{ d:1000, v:9999 }, { d:2000, v:300 }] },
  0, 3000, calc);
t('volume sem dobrar resumo', vol === 800);

// semana seg-dom e fechamento com h.at (regressão do bug 35.4)
const seg = new Date(2026, 11, 14).getTime(); // segunda
const jan = MT355.janelaSemana(seg + 2 * DIA, 0);
t('janela comeca segunda', jan.ini === seg && jan.fim === seg + 7 * DIA);
const lift = MT355.fecharModalidade({ tipo:'lift', janela:jan,
  workouts:[{ k:'A', name:'Treino A' }, { k:'B', name:'Treino B' }],
  history:[
    { id:'A', at:seg + DIA, duration:50, rpe:7 },
    { id:'B', at:seg + 3 * DIA, duration:55, rpe:9, feel:'exausto' },
    { id:'A', at:seg + 4 * DIA, adicional:true, duration:20 },
    { id:'A', at:seg - DIA, duration:50 }] });
t('fechamento lift feitos/extras', lift.feitos === 2 && lift.extras === 1 && lift.cumprimento === 1);
t('rpe medio real', lift.rpeMedio === 8 && lift.exaustos === 1);
const run = MT355.fecharModalidade({ tipo:'run', janela:jan,
  workouts:[{ k:'r1', name:'Leve', targetKm:5 }, { k:'r2', name:'Longo', targetKm:10 }],
  history:[
    { id:'r1', at:seg + DIA, distance:5, duration:30, rpe:6 },
    { id:'r2', at:seg + 5 * DIA, duration:60 },
    { id:'livre', at:seg + 2 * DIA, activity:'caminhada', distance:3 }] });
t('corrida sem km conta feito sem inventar km', run.feitos === 2 && run.kmFeito === 5 && run.kmPlanejado === 15);
t('caminhada nao fecha corrida', run.cross === 1);
t('sem plano = null', MT355.fecharModalidade({ workouts:[], history:[] }) === null);

// decisão: uma proposta, prioridades e trava cross-modal
let d = MT355.decisaoSemana({ lift, run, dorRepetida:2, progressaoPronta:true });
t('dor vence avanco', d.decisao === 'cuidar-dor' && d.proposta.tipo === 'dor');
d = MT355.decisaoSemana({ lift, run, deload:true, progressaoPronta:true });
t('deload nao avanca', d.decisao === 'manter-deload' && d.proposta === null);
d = MT355.decisaoSemana({ lift:{ ...lift, rpeMedio:9, rpeN:2 }, run });
t('esforco alto recua', d.decisao === 'recuar' && d.proposta.tipo === 'semana-leve');
d = MT355.decisaoSemana({ lift:{ ...lift, cumprimento:0.4 }, run:null, semanasBaixas:0 });
t('uma semana baixa nao compensa', d.decisao === 'manter-sem-compensar');
d = MT355.decisaoSemana({ lift:{ ...lift, cumprimento:0.4 }, run:null, semanasBaixas:1 });
t('duas semanas baixas recua', d.decisao === 'recuar');
d = MT355.decisaoSemana({ lift, run:{ ...run, kmFeito:20, kmPlanejado:15 }, volumePronto:true });
t('km pico trava +volume', d.decisao === 'recuar');
d = MT355.decisaoSemana({ lift, run, equilibrioFora:true, progressaoPronta:true });
t('equilibrio antes de progressao, uma proposta', d.proposta.tipo === 'equilibrio');
d = MT355.decisaoSemana({});
t('sem dados honesto', d.decisao === 'sem-dados' && d.proposta === null);

// matriz de cenários: decisão única, proposta no máximo uma
let matriz = 0, matrizOk = 0;
for(const cump of [0, 0.5, 1])
 for(const rpe of [null, 6, 9])
  for(const dor of [0, 2])
   for(const km of [0, 20]){
     matriz++;
     const dd = MT355.decisaoSemana({
       lift:{ feitos:2, planejados:2, faltaram:[], extras:0, cumprimento:cump,
         rpeMedio:rpe, rpeN:rpe ? 2 : 0, exaustos:0, kmFeito:0, kmPlanejado:0 },
       run:{ feitos:2, planejados:2, faltaram:[], extras:0, cumprimento:1,
         rpeMedio:6, rpeN:2, exaustos:0, kmFeito:km, kmPlanejado:15 },
       dorRepetida:dor, progressaoPronta:true, volumePronto:true });
     if(dd && dd.decisao && dd.texto && (!dd.proposta || dd.proposta.tipo)) matrizOk++;
   }
t('matriz cenarios ' + matriz, matrizOk === matriz && matriz >= 36);

// vídeos: classificação sanitizada, sem chave na saída
const casos = [
  [{ code:'sem-chave' }, 'sem-chave'],
  [{ reason:'API_KEY_INVALID', status:400 }, 'chave-recusada'],
  [{ reason:'API_KEY_HTTP_REFERRER_BLOCKED' }, 'restricao'],
  [{ reason:'SERVICE_DISABLED' }, 'api-nao-ativada'],
  [{ reason:'quotaExceeded', status:403 }, 'cota'],
  [{ code:'permission-denied' }, 'firestore-negado'],
  [{ code:'sem-video' }, 'sem-video-bom'],
  [{ code:'limite-aparelho' }, 'limite-aparelho'],
  [{ code:'network' }, 'rede'],
  [{ code:'ok' }, 'funcionando']];
casos.forEach(([entrada, esperado]) => {
  const st = MT355.videoStatus(entrada);
  t('video ' + esperado, st.id === esperado && !!st.proximo &&
    !/AIza|key=/.test(st.titulo + st.proximo));
});

// Perfil: atalhos essenciais, admin só para admin
t('perfil sem admin', !MT355.perfilAtalhos(false).includes('admin') &&
  MT355.perfilAtalhos(false).includes('sair'));
t('perfil com admin', MT355.perfilAtalhos(true).includes('admin'));

console.log(`RC35.5 lógica: ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
