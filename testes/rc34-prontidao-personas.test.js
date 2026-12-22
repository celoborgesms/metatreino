// RC34 itens 3-4 — personas com voz própria (a prontidão é visual: prints + navegador).
// Uso: node testes/rc34-prontidao-personas.test.js
'use strict';
const C = require('../fonte/app-plus/999999-rc34-c-prontidao-personas.js');
let ok = 0, falhas = 0;
function conf(nome, cond, extra) {
  if (cond) { ok++; console.log('  ok  ', nome); }
  else { falhas++; console.log('  FALHA', nome, extra ? '— ' + JSON.stringify(extra) : ''); }
}
const PERSONAS = ['parceiro', 'direto', 'calmo', 'analitico'];
const numeros = t => (String(t).replace(/<[^>]+>/g, '').match(/\d+(?:[.,]\d+)?/g) || []).join('|');

console.log('[Mesma resposta, quatro vozes claramente diferentes]');
const base = 'Você fez <b>3 de 4 treinos</b> nesta semana e o supino subiu de 40 para 45 kg. Continue assim, você consegue!';
const saidas = {};
PERSONAS.forEach(p => { saidas[p] = C.redige(base, p, {}); });
for (let i = 0; i < PERSONAS.length; i++)
  for (let j = i + 1; j < PERSONAS.length; j++)
    conf(`${PERSONAS[i]} ≠ ${PERSONAS[j]}`, saidas[PERSONAS[i]] !== saidas[PERSONAS[j]]);
PERSONAS.forEach(p => conf(`${p}: números intactos`, numeros(saidas[p]) === numeros(base), saidas[p]));
conf('parceiro: acolhedor, com incentivo', /junto|acompanhando|hábito|Bora|Boa/.test(saidas.parceiro), saidas.parceiro);
conf('direto: sem emoji e sem enfeite', !/💪|consegue|Continue assim/.test(saidas.direto), saidas.direto);
conf('direto: cobra execução/registro', /[Ee]xecute|registre|constância/.test(saidas.direto), saidas.direto);
conf('calmo: sem exclamação', !saidas.calmo.includes('!'), saidas.calmo);
conf('calmo: tom acolhedor', /calma|conjunto|sem culpa|tudo bem|ritmo|respirando|pronto|devagar/i.test(saidas.calmo), saidas.calmo);
conf('analítico: abre com análise e conclui', /Analisando|Leitura dos dados|Dados de|dados/.test(saidas.analitico) &&
  /Conclusão|Interpretação|Critério|Observação|tendência/.test(saidas.analitico), saidas.analitico);
conf('analítico: sem emoji', !/💪/.test(saidas.analitico));

console.log('[Categorias e banco de variações]');
conf('categoria cansaço', C.categoria('Você está cansado, pegue leve hoje') === 'cansaco');
conf('categoria falta', C.categoria('Você faltou ao treino de ontem') === 'falta');
conf('categoria carga', C.categoria('A carga do supino pode subir') === 'carga');
PERSONAS.forEach(p => {
  const v = C.VOZES[p];
  const cats = ['progresso', 'carga', 'cansaco', 'falta', 'hoje', 'geral'];
  conf(`${p}: banco completo por categoria`, cats.every(c => v.aberturas[c].length >= 2 && v.fechos[c].length >= 2));
  conf(`${p}: aberturas/fechos sem dígitos`, cats.every(c =>
    [...v.aberturas[c], ...v.fechos[c]].every(t => !/\d/.test(t))));
});
const variacoes = new Set();
for (let i = 0; i < 12; i++)
  variacoes.add(C.redige(`Você fez ${i + 2} treinos nesta semana, com boa constância.`, 'parceiro', {}).split('<br><br>').pop());
conf('variações de fecho existem (não é frase única)', variacoes.size >= 2, [...variacoes]);

console.log('[Segurança e botões intactos]');
const seg = 'Se sentir dor no ombro, pare o exercício e procure um profissional de saúde.';
PERSONAS.forEach(p => conf(`${p}: frase de segurança intacta`, C.redige(seg, p, {}) === seg));
const botao = 'Quer registrar? <button onclick="x()">Registrar</button>';
conf('botão não ganha abertura/fecho', C.redige(botao, 'parceiro', {}) === botao);
conf('curto não ganha abertura/fecho', !C.redige('Treino registrado.', 'direto', { curto: true }).includes('<br><br>'));
const comBase = C.redige('Sua evolução está consistente nos registros.', 'analitico', { dados: ['3 de 4 treinos do plano'] });
conf('analítico mostra a base quando há dado', comBase.includes('Base: 3 de 4 treinos'), comBase);

console.log(`\nRC34 prontidão/personas (lógica): ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
