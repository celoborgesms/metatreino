// RC 36.14 — núcleo puro do planejador. Rodar: TZ=America/Manaus node testes/rc3614-planejador.test.js
const P = require('../fonte/app-plus/9999999-rc3614-a-planejador.js');
let ok = 0, falhas = 0;
const t = (n, c, x) => { if(c) ok++; else { falhas++; console.log('FALHOU: ' + n, x === undefined ? '' : JSON.stringify(x)); } };
// dias
t('dias por nome', JSON.stringify(P.dias(['sábado', 'segunda-feira', 'Ter'])) === '[1,2,6]', P.dias(['sábado', 'segunda-feira', 'Ter']));
t('dia repetido ou inválido = false', P.dias(['segunda', 'segunda']) === false && P.dias(['feriado']) === false);
t('sem dias = null', P.dias([]) === null && P.dias(undefined) === null);
// bicicleta: nunca presumida
t('ninguém falou de bike', P.bikeNasFrases(['quero caminhar', 'treino em casa']) === '');
t('"tenho uma bicicleta"', P.bikeNasFrases(['Tenho uma bicicleta parada']) === 'sim');
t('"não tenho bicicleta"', P.bikeNasFrases(['Eu não tenho bicicleta']) === 'nao');
t('"não quero usar bike"', P.bikeNasFrases(['não quero usar bike']) === 'nao');
t('pergunta sobre bike não vale como ter', P.bikeNasFrases(['bike ou caminhada, qual emagrece mais?']) === '');
t('"tenho que comprar uma bike" não vale', P.bikeNasFrases(['tenho que comprar uma bike']) === '');
t('vale a frase mais nova', P.bikeNasFrases(['comprei uma bike', 'não tenho bike']) === 'sim');
// equipamento de força
t('academia', P.equipNasFrases(['treino na academia do bairro']) === 'academia');
t('não vou à academia, tenho halteres', P.equipNasFrases(['não vou na academia, tenho halteres']) === 'halteres');
t('em casa', P.equipNasFrases(['quero treinar em casa']) === 'casa');
t('nada dito', P.equipNasFrases(['quero emagrecer']) === '');
// caminhada
const h0 = { registros:0, minSemana:0 };
let r = P.sessoes('caminhada', { sessoes:[{ dia:'terça', minutos:40, intensidade:'leve' }, { dia:'quinta', minutos:40, km:3.5, intensidade:'moderada' }] }, h0);
t('sessões com dia, minutos, km e intensidade', r.sessoes.length === 2 && r.total === 80 && r.sessoes[1].km === 3.5 && r.sessoes[1].int === 'moderada', r);
r = P.sessoes('caminhada', { dias:['terça', 'quinta'], minutos:120 }, h0);
t('total da semana vira tempo por dia', r.sessoes.every(s => s.min === 60), r);
r = P.sessoes('caminhada', { dias:['terça'] }, h0);
t('sem tempo: 30 min e avisa', r.sessoes[0].min === 30 && /30 min/.test(r.notas.join()), r);
r = P.sessoes('caminhada', { sessoes:[{ dia:'terça', minutos:30, km:15 }] }, h0);
t('distância impossível é descartada', r.sessoes[0].km === null && r.notas.length === 1, r);
r = P.sessoes('ciclismo', { sessoes:[{ dia:'sábado', minutos:60, intensidade:'forte' }] }, h0);
t('forte sem histórico vira moderada', r.sessoes[0].int === 'moderada', r);
t('fora do razoável', !!P.sessoes('caminhada', { sessoes:[{ dia:'terça', minutos:400 }] }, h0).erro);
t('aumento grande avisa com alternativa', /comece com cerca/.test(P.sessoes('caminhada', { sessoes:[1, 2, 3, 4, 5].map(d => ({ dia:d, minutos:60 })) }, { registros:8, minSemana:90 }).avisos.join()));
// musculação: limites
t('7 dias: recusa e dá alternativa', /até 6 dias/.test(P.conferirDiasForca({ n:7 }).erro));
t('1 dia: alternativa', /2 dias/.test(P.conferirDiasForca({ n:1 }).erro));
t('iniciante 5 dias: avisa', /3 ou 4 dias/.test(P.conferirDiasForca({ n:5, atual:3, nivel:'iniciante', freq:3, temHist:true }).avisos.join()));
t('3 → 4 com frequência boa: sem aviso', !P.conferirDiasForca({ n:4, atual:3, nivel:'intermediario', freq:3, temHist:true, nota:80 }).avisos.length);
t('2,3 de 3: avisa com o número', /2,3 de 3/.test(P.conferirDiasForca({ n:4, atual:3, nivel:'intermediario', freq:2.25, temHist:true }).avisos.join()), P.conferirDiasForca({ n:4, atual:3, nivel:'intermediario', freq:2.25, temHist:true }));
// intenção
t('pedido real 1', P.pedePlano('Consegue montar um plano melhor dias bons que fica para corrida e musculação.. pode alterar os dias'));
t('pedido real 2', P.pedePlano('Estou disponível todos os dias.. você tem permissão para alterar o plano.. se quiser mudar os dias de musculação ou acrescentar mais dias pode fazer'));
t('"Pode fazer então" depois do pedido', P.pedePlano('Pode fazer então', ['acrescentar mais dias de musculação']));
t('"Pode fazer" sem pedido antes', !P.pedePlano('pode fazer', ['oi']));
t('pergunta comum não é pedido', !P.pedePlano('Como foi minha semana?') && !P.pedePlano('Quanto eu corri este mês?') && !P.pedePlano('Por que mudar os dias da corrida?'));
// proposta do próprio app
let q = P.local({ texto:'pode aumentar minha musculação e organizar a corrida e caminhada', lift:{ n:3, dias:[1, 3, 5] }, run:null, nivel:'iniciante' });
t('local: aumenta 3 → 4 e inclui as pedidas, sem ciclismo', q.musculacao.dias.length === 4 && q.corrida && q.caminhada && !q.ciclismo, q);
t('local: sobra ao menos um dia sem musculação nem corrida', new Set(q.musculacao.dias.concat(q.corrida.dias)).size <= 6, q);
q = P.local({ texto:'monte um plano de caminhada', lift:{ n:3, dias:[1, 3, 5] }, run:null, nivel:'iniciante' });
t('local: só caminhada', q.caminhada && !q.musculacao && !q.corrida, q);
t('local: nada pedido = nada', P.local({ texto:'oi', nivel:'iniciante' }) === null);
t('local: "sem corrida"', !P.local({ texto:'monte musculação e caminhada sem corrida', lift:null, nivel:'iniciante' }).corrida);
console.log('RC 36.14 planejador: ' + ok + ' ok / ' + falhas + ' falhas'); process.exit(falhas ? 1 : 0);
