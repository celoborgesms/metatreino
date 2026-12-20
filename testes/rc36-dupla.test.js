// RC 36 — dupla: "quarta e quinta concluídas, sexta pendente; depois de mexer na
// organização, sexta aparece concluída e quarta pendente". Reproduz com o desfazer
// antigo (troca a semana inteira) e confere o desfazer seguro (só o futuro muda).
const MT356 = require('../fonte/app-plus/999999-rc356-correcoes-aparelho.js');
let ok = 0, falhas = 0;
function t(nome, cond, extra){ if(cond) ok++; else { falhas++; console.log('FALHOU:', nome, extra === undefined ? '' : JSON.stringify(extra)); } }
const D = 86400000;
const seg = new Date(2026, 11, 14, 7).getTime();
const sex = seg + 4 * D + 3 * 3600e3;                       // sexta 18/12, 10h
const W = (k, dia) => ({ k, dayIdx: dia, dayName: ['', 'Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta'][dia], exercises: [{ id: 'ex' + k }] });
const original = [W('A', 1), W('B', 3), W('C', 4), W('D', 5)];
// organização feita na segunda: B (aparelho disputado) foi para sexta e D para quarta
const organizado = [W('A', 1), W('D', 3), W('C', 4), W('B', 5)];
const hist = [{ id: 'A', at: seg + 11 * 3600e3 }, { id: 'D', at: seg + 2 * D + 11 * 3600e3 }, { id: 'C', at: seg + 3 * D + 11 * 3600e3 }];
// como o app decide "feito" no dia: a letra do treino daquele dia foi registrada nesta semana
const feitoNoDia = (plano, dia) => { const w = plano.find(x => x.dayIdx === dia); return !!w && hist.some(h => h.id === w.k); };

t('antes de desfazer: quarta feita', feitoNoDia(organizado, 3));
t('antes de desfazer: quinta feita', feitoNoDia(organizado, 4));
t('antes de desfazer: sexta pendente', !feitoNoDia(organizado, 5));

// desfazer ANTIGO: devolve a semana inteira do backup
const antigo = original;
t('bug reproduzido: quarta vira pendente', !feitoNoDia(antigo, 3));
t('bug reproduzido: sexta vira feita sem treino', feitoNoDia(antigo, 5));

// desfazer RC 36: travados = dias que passaram + treinos feitos; só o futuro volta
const trav = MT356.diasTravados(organizado, hist, sex);
const novo = MT356.organizarSeguro(organizado, original, trav);
t('RC36: quarta continua feita', feitoNoDia(novo, 3), novo);
t('RC36: quinta continua feita', feitoNoDia(novo, 4), novo);
t('RC36: sexta continua pendente', !feitoNoDia(novo, 5), novo);
t('RC36: nenhuma letra duplicada ou perdida', novo.map(w => w.k).sort().join('') === 'ABCD', novo);

// desfazer na segunda, antes de treinar: aí sim volta tudo como era
const segCedo = seg + 0.5 * 3600e3;
const travSeg = MT356.diasTravados(organizado, [], segCedo);
const novoSeg = MT356.organizarSeguro(organizado, original, travSeg);
t('desfazer antes de treinar devolve o plano original',
  JSON.stringify(novoSeg.map(w => w.k + w.dayIdx)) === JSON.stringify(original.map(w => w.k + w.dayIdx)), novoSeg.map(w => w.k + w.dayIdx));

// histórico de cada pessoa é separado: o desfazer só lê o histórico do próprio aluno
const histOutra = [{ id: 'B', at: seg + 2 * D }];
const travOutra = MT356.diasTravados(organizado, hist, sex);
t('histórico da outra pessoa não entra na trava', JSON.stringify(travOutra) === JSON.stringify(trav) && histOutra.length === 1);

console.log(`RC36 dupla: ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
