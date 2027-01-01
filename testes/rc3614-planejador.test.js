// RC 36.14 — núcleo puro do planejador. Rodar: TZ=America/Manaus node testes/rc3614-planejador.test.js
const P = require('../fonte/app-plus/9999999-rc3614-a-planejador.js');
let ok = 0, falhas = 0;
const t = (n, c, x) => { if(c) ok++; else { falhas++; console.log('FALHOU: ' + n, x === undefined ? '' : JSON.stringify(x)); } };
// dias
t('dias por nome', JSON.stringify(P.dias(['sábado', 'segunda-feira', 'Ter'])) === '[1,2,6]', P.dias(['sábado', 'segunda-feira', 'Ter']));
t('dia repetido ou inválido = false', P.dias(['segunda', 'segunda']) === false && P.dias(['feriado']) === false);
t('sem dias = null', P.dias([]) === null && P.dias(undefined) === null);
// equipamento de força
t('academia', P.equipNasFrases(['treino na academia do bairro']) === 'academia');
t('não vou à academia, tenho halteres', P.equipNasFrases(['não vou na academia, tenho halteres']) === 'halteres');
t('em casa', P.equipNasFrases(['quero treinar em casa']) === 'casa');
t('nada dito', P.equipNasFrases(['quero emagrecer']) === '');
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
t('local: aumenta 3 → 4 e inclui a corrida; caminhada não vira plano', q.musculacao.dias.length === 4 && q.corrida && !q.caminhada && !q.ciclismo, q);
t('local: sobra ao menos um dia sem musculação nem corrida', new Set(q.musculacao.dias.concat(q.corrida.dias)).size <= 6, q);
q = P.local({ texto:'monte um plano de caminhada', lift:{ n:3, dias:[1, 3, 5] }, run:null, nivel:'iniciante' });
t('local: plano só de caminhada (2027.2)', q && q.caminhada && q.caminhada.dias.length === 3 && !q.corrida && !q.musculacao, q);
for(const x of ['monta um treino de ciclismo pra mim', 'cria um plano semanal de pedal'])
  t('só registro: "' + x + '"', P.soRegistro(x) && !P.pedePlano(x) && P.local({ texto:x, lift:{ n:3, dias:[1, 3, 5] }, run:null, nivel:'iniciante' }) === null);
for(const x of ['monte musculação e caminhada', 'monta minha semana com corrida e bike', 'refaça meu treino, já faço caminhada', 'monte um plano de corrida', 'aumente os dias da minha musculação e monte uma caminhada'])
  t('continua pedido de plano: "' + x + '"', !P.soRegistro(x) && P.pedePlano(x));
t('local: nada pedido = nada', P.local({ texto:'oi', nivel:'iniciante' }) === null);
t('local: "sem corrida"', !P.local({ texto:'monte musculação e caminhada sem corrida', lift:null, nivel:'iniciante' }).corrida);
console.log('RC 36.14 planejador: ' + ok + ' ok / ' + falhas + ' falhas'); process.exit(falhas ? 1 : 0);
