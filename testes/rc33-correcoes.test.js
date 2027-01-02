// RC33 — lógica pura: presets da tela inicial, vibração sem trava, diagnóstico.
// Uso: node testes/rc33-correcoes.test.js
'use strict';
const MT33 = require('../fonte/app-plus/99999-rc33-correcoes.js');
let ok = 0, falhas = 0;
function conf(nome, cond, extra) {
  if (cond) { ok++; console.log('  ok  ', nome); }
  else { falhas++; console.log('  FALHA', nome, extra ? '— ' + JSON.stringify(extra) : ''); }
}
const BLOCOS = ['prontidao','ajuste','atividade','evolucao','peso','alimentacao','plano',
  'sugestao','desafio','treinos','calistenia','frase','acesso'];

console.log('[Presets Padrão × Tudo]');
const padrao = MT33.ocultosDoPreset('padrao', BLOCOS);
const tudo = MT33.ocultosDoPreset('tudo', BLOCOS);
conf('Padrão esconde o secundário (frase/plano/sugestão…)', padrao.length >= 5 && padrao.includes('frase') && padrao.includes('plano'), padrao);
conf('Padrão mantém o essencial visível', !padrao.includes('prontidao') && !padrao.includes('treinos') && !padrao.includes('atividade'));
conf('Tudo não esconde nada', tudo.length === 0);
conf('Padrão e Tudo são diferentes (era o bug)', JSON.stringify(padrao) !== JSON.stringify(tudo));
conf('preset só usa blocos que existem', MT33.ocultosDoPreset('padrao', ['frase']).join() === 'frase');
conf('personalizado não tem lista fixa', MT33.ocultosDoPreset('personalizado', BLOCOS) === null);

console.log('[Preset atual a partir do estado]');
conf('inicioPreset manda', MT33.presetAtual({ inicioPreset:'tudo', inicioOcultos:padrao }, BLOCOS) === 'tudo');
conf('antigo inicioBasico padrao', MT33.presetAtual({ inicioBasico:'padrao' }, BLOCOS) === 'padrao');
conf('antigo essencial vira padrão', MT33.presetAtual({ inicioBasico:'essencial' }, BLOCOS) === 'padrao');
conf('antigo completo vira tudo', MT33.presetAtual({ inicioBasico:'completo' }, BLOCOS) === 'tudo');
conf('ocultos=[] sem ordem = tudo', MT33.presetAtual({ inicioOcultos:[] }, BLOCOS) === 'tudo');
conf('lista do padrão = padrão', MT33.presetAtual({ inicioOcultos:padrao.slice() }, BLOCOS) === 'padrao');
conf('lista mexida = personalizado', MT33.presetAtual({ inicioOcultos:['frase'] }, BLOCOS) === 'personalizado');
conf('ordem própria = personalizado', MT33.presetAtual({ inicioOcultos:[], inicioOrdem:['treinos'] }, BLOCOS) === 'personalizado');

console.log('[Vibração sem trava]');
conf('sem preferência salva: ligada', MT33.vibrarLigado(null) === true);
conf('interruptor ligado: ligada', MT33.vibrarLigado('1') === true);
conf('interruptor desligado: desligada', MT33.vibrarLigado('0') === false);
conf('padrão de teste passa de 1 s (não depende do Feedback tátil)', MT33.PADRAO_TESTE[0] > 1000);
conf('padrão de fim é forte', MT33.PADRAO_FIM[0] > 1000);
const d = MT33.diagResumo({ api:true, pref:'1', permissao:'granted', instalado:true, ultimo:{ ret:true, em:1, sentiu:false } });
conf('diagnóstico resume sem inventar', d.api && d.ligado && d.instalado && d.ultimo.sentiu === false, d);
conf('diagnóstico sem API', MT33.diagResumo({}).api === false);

console.log(`\nRC33 correções (lógica): ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
