// RC32.2/RC33 — lógica pura: mapa tema->variante do avatar. (RC33: a voz foi removida.)
// Uso: node testes/rc322-personagem.test.js
'use strict';
const MT322 = require('../fonte/app-plus/99999-rc322-personagem.js');
let ok = 0, falhas = 0;
function conf(nome, cond, extra) {
  if (cond) { ok++; console.log('  ok  ', nome); }
  else { falhas++; console.log('  FALHA', nome, extra ? '— ' + JSON.stringify(extra) : ''); }
}

console.log('[Mapa tema -> variante]');
const esperado = {
  aurora: 'roxo', ametista: 'roxo', claro: 'roxo',
  classico: 'verde', areia: 'verde', natal: 'verde',
  oceano: 'azul', ardosia: 'azul', zepp: 'laranja',
  rubi: 'vermelho', coral: 'vermelho', anonovo: 'dourado', amoled: 'lima'
};
for (const [tema, var_] of Object.entries(esperado))
  conf(`${tema} -> ${var_}`, MT322.varianteDoTema(tema) === var_, MT322.varianteDoTema(tema));
conf('tema desconhecido cai no verde da marca', MT322.varianteDoTema('xyz') === 'verde');
conf('caminho do avatar', MT322.caminhoAvatar('ametista') === 'img/vetor/roxo.webp');

console.log('[Sem voz (RC33)]');
conf('seleção de voz não existe mais no módulo', MT322.escolherVoz === undefined && MT322.generoDaVoz === undefined);

console.log(`\nRC32.2 personagem: ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
