// 2027.2 — pedidos do assistente entendidos no aparelho e o que protege o plano
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../fonte/app-plus/9999999-rc3614-a-planejador.js'), 'utf8');
const lift = { n:3, dias:[1, 3, 5] }, run = { n:3, dias:[2, 4, 7] };
global.state = { modules:{ lift:{ plan:{ workouts: lift.dias.map(d => ({ dayIdx:d })) } }, run:{ plan:{ workouts: run.dias.map(d => ({ dayIdx:d })) } } } };
const i = src.indexOf('const MTPlan = ('), f = src.indexOf('})();', i) + 5, P = new Function(src.slice(i, f) + '; return MTPlan;')();
let ok = 0, mal = 0; const t = (n, c, x) => { if(c) ok++; else { mal++; console.log('FALHA: ' + n, JSON.stringify(x === undefined ? '' : x)); } };
const L = (texto, o) => P.local(Object.assign({ texto, lift, run, nivel:'iniciante' }, o)), d = (q, k) => q && q[k] && q[k].dias.join();
let q = L('passa a corrida de domingo para sexta e a musculação de sexta para sábado', { }); t('duas trocas numa frase', d(q, 'musculacao') === 'segunda,quarta,sábado', q);
q = L('tenho só 30 minutos por treino'); t('tempo vale para os dois planos', q && q.musculacao.tempo === 30 && q.corrida.tempo === 30, q);
q = L('quero caminhar por 4 semanas e depois correr', { run:null }); t('caminhar e depois correr', q && q.caminhada.semanas === 4 && !q.corrida, q);
q = L('monte musculação e caminhada', { lift:null, run:null }); t('musculação com caminhada', q && q.musculacao && q.caminhada && !q.corrida && !q.caminhada.dias.some(x => q.musculacao.dias.includes(x)), q);
q = L('refaça meu treino, já faço caminhada'); t('"já faço caminhada" não cria plano de caminhada', q && q.musculacao && !q.caminhada, q);
for(const x of ['pode fazer', 'Gostei, pode fazer', 'sim, confirmo', 'pode aplicar', 'ok, pode']) t('aprova: ' + x, P.aprovou(x));
for(const x of ['não pode fazer', 'pode fazer mais leve?', 'gostei, mas muda a terça', 'posso fazer hoje?', 'sim, mas sem corrida']) t('não aprova: ' + x, !P.aprovou(x));
q = P.protege({ tipo:'plano_semanal', musculacao:{ dias:['segunda', 'terça'] }, corrida:{ remover:true } }, 'muda a musculação para dois dias'); t('não encerra plano que o aluno não pediu para encerrar', q && q.musculacao && !q.corrida, q);
q = P.protege({ tipo:'plano_semanal', corrida:{ dias:['terça', 'sexta'] } }, 'mantém a corrida como está'); t('mantém o que foi pedido para manter', q === null, q);
// prints de 01/01/2027: texto dizia 3 corridas e o cartão tinha 2; semana sem descanso; pedido não entendido sem IA
const N52 = { musculacao:5, corrida:2 }, PED = 'Poderia colocar 5 dias de musculação e corrida o dia que achar melhor para adaptação e melhoria';
t('texto segue o cartão', P.acertaQtd('Plano com 5 dias de musculação e 3 dias de corrida para iniciantes.', N52) === 'Plano com 5 dias de musculação e 2 dias de corrida para iniciantes.');
for(const x of ['Hoje você tem 3 dias de corrida.', 'Há 3 dias você não faz corrida.', 'Corra por 3 min e caminhe 2.', 'Passa de 4 para 5 dias de musculação.']) t('não mexe: ' + x, P.acertaQtd(x, N52) === x, P.acertaQtd(x, N52));
t('lembrança só com o que o aluno disse', !P.lembraDito('Quer correr 3 dias na semana', [PED]) && P.lembraDito('Quer musculação 5 dias', [PED]));
t('dias livres ou escolhidos', !P.escolheuDias([PED]) && P.escolheuDias(['corrida quarta e domingo']));
q = L(PED, { lift:null, run:null }); t('pedido com "colocar" vira plano de 5 dias', P.pedePlano(PED, []) && q && q.musculacao.dias.length === 5 && q.corrida.dias.length === 2 && q.livre === true, q);
q = L('monta um treino de musculação 4 dias', { lift:null, run:null }); t('"um treino" não é quantidade', q && q.musculacao.dias.length === 4, q);
// 2027.2.6 — pedidos que ajustam a semana que já existe (print de 01/01/2027: "tira a corrida de quinta e coloca na sexta" virou "corrida quinta e sexta")
{ const aj = x => P.ajuste(x), R = (x, k) => { const a = aj(x); return a && a.ds ? (a.ds[k] || []).join('') : a; };
const M = [ // musculação 1,3,5 · corrida 2,4,7
  ['Tira a corrida de quinta e coloca na sexta', { corrida:'257' }], ['tira corrida quinta e poe sexta', { corrida:'257' }], ['quero tirar a corrida da quinta e colocar na sexta-feira', { corrida:'257' }],
  ['Tira a corrida de quinta, coloca no sábado', { corrida:'267' }], ['tira a quinta e coloca sábado', { corrida:'267' }], ['corrida na sexta em vez de quinta', { corrida:'257' }], ['em vez de quinta, corrida na sexta', { corrida:'257' }],
  ['corrida na sexta no lugar da quinta', { corrida:'257' }], ['não posso correr quinta, coloca na sexta', { corrida:'257' }], ['não quero correr na quinta, quero na sexta', { corrida:'257' }],
  ['muda a corrida de quinta pra sexta', { corrida:'257' }], ['passa a corrida de quinta para sexta', { corrida:'257' }], ['corrida de quinta para sexta', { corrida:'257' }], ['troca quinta por sábado na corrida', { corrida:'267' }],
  ['muda a corrida de quinta e coloca na sexta', { corrida:'257' }], ['tira a corrida de terça e quinta e coloca quarta e sábado', { corrida:'367' }], ['passa a corrida de terça e quinta para quarta e sexta', { corrida:'357' }],
  ['tira a corrida de quinta', { corrida:'27' }], ['remove a musculação de sexta e coloca no sábado', { musculacao:'136' }], ['tira a musculação da sexta e bota no sábado', { musculacao:'136' }],
  ['coloca mais uma corrida no sábado', { corrida:'2467' }], ['adiciona musculação no sábado', { musculacao:'1356' }], ['coloca corrida no sábado também', { corrida:'2467' }], ['coloca corrida na sexta', { corrida:'2457' }],
  ['troca a corrida de quinta pela musculação de sexta', { corrida:'257', musculacao:'134' }], ['tira a corrida de quinta e coloca musculação', { corrida:'27', musculacao:'1345' }],
  ['tira a corrida de quinta e coloca na sexta e a de domingo no sábado', { corrida:'256' }], ['tira a corrida de qui e coloca na sex', { corrida:'257' }], ['tira a musculação de sexta e coloca na quinta e a corrida de quinta coloca na sexta', { musculacao:'134' , corrida:'257'}] ];
for(const [x, e] of M) t('ajuste: ' + x, ['musculacao', 'corrida'].every(k => (R(x, k) || '') === (e[k] || '')), aj(x));
for(const x of ['Quero mudar meu treino segunda quarta e sexta musculação, corrida terça quinta, e domingo..', 'musculação segunda, quarta e sexta', 'muda a musculação para segunda, quinta e sábado', 'coloca musculação segunda quarta e sexta e corrida terça e quinta', 'quero correr só na quinta e no domingo', 'tira a corrida', 'troca meu treino', 'como tiro a corrida de quinta?', 'não muda a corrida de quinta', 'monta 3 dias de musculação sem treino no domingo', 'quero treinar de segunda a sexta', 'tira a corrida de hoje e coloca amanhã', 'tira a musculação e coloca corrida terça, quinta e sábado', 'quero treinar segunda, quarta e sexta sem corrida na quinta']) t('não é ajuste: ' + x, aj(x) === null, aj(x));
for(const x of ['tira a corrida de quarta e coloca na sexta', 'tira a corrida de quinta e coloca no domingo', 'tira a corrida de terça e quinta']) t('pergunta em vez de adivinhar: ' + x, aj(x) && aj(x).erro && !aj(x).ds, aj(x));
t('"tira a corrida da quinta" não encerra a corrida', !P.tirar('tira a corrida da quinta e coloca na sexta').length && P.tirar('tira a corrida').join() === 'corrida', P.tirar('tira a corrida da quinta'));
const I = (c, m) => Object.assign({ tipo:'plano_semanal' }, c ? { corrida:{ dias:c } } : {}, m ? { musculacao:{ dias:m } } : {}), F = 'Tira a corrida de quinta e coloca na sexta';
t('aceita o cartão certo da IA', P.conferirAgenda(I(['terça', 'sexta', 'domingo']), F, false) && P.conferirAgenda(I(['terça', 'sexta', 'domingo'], ['segunda', 'quarta', 'sexta']), F, false));
t('recusa o cartão errado', !P.conferirAgenda(I(['quinta', 'sexta']), F, false) && !P.conferirAgenda(I(['terça', 'sexta', 'domingo'], ['segunda', 'quarta']), F, false));
q = L(F); t('cartão do app com os 3 dias', d(q, 'corrida') === 'terça,sexta,domingo' && !q.musculacao && /Sai corrida de quinta; entra corrida na sexta/.test(q.motivo), q); t('texto com os dias', P.resumo(q) === 'Corrida: terça, sexta e domingo. A musculação continua igual. Só muda quando você confirmar.', P.resumo(q));
P.espera({ tipo:'plano_semanal', musculacao:{ dias:['segunda', 'terça', 'quinta'] }, corrida:{ dias:['quarta', 'quinta'] } }); q = L(F); t('ajusta a proposta que ainda não foi confirmada', d(q, 'corrida') === 'quarta,sexta' && d(q, 'musculacao') === 'segunda,terça,quinta', q); q = P.completa(I(['quarta', 'sexta']), P.ajuste(F)); t('resposta parcial da IA não perde a musculação pendente', d(q, 'musculacao') === 'segunda,terça,quinta', q); P.espera(null); }
console.log('2027.2 assistente: ' + ok + ' ok / ' + mal + ' falhas'); process.exit(mal ? 1 : 0);
