// RC32.2 — lógica pura: mapa tema->variante do avatar e seleção de voz por gênero.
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

console.log('[Voz por gênero]');
const V = (name, lang = 'pt-BR') => ({ name, lang, default: false });
const vozes = [
  V('Microsoft Francisca Online (Natural) - Portuguese (Brazil)'),
  V('Microsoft Antonio Online (Natural) - Portuguese (Brazil)'),
  V('Google português do Brasil'),
  V('Google US English', 'en-US')
];
let r = MT322.escolherVoz(vozes, 'masculina');
conf('masculina escolhe Antônio mesmo com Francisca natural', /Antonio/.test(r.voz.name) && r.generoOk, r.voz.name);
r = MT322.escolherVoz(vozes, 'feminina');
conf('feminina escolhe Francisca', /Francisca/.test(r.voz.name) && r.generoOk, r.voz.name);
r = MT322.escolherVoz([V('Google português do Brasil')], 'masculina');
conf('sem voz masculina identificável: usa a pt-BR e avisa (generoOk=false)',
  !!r.voz && r.generoOk === false, r);
r = MT322.escolherVoz([V('Microsoft Maria - Portuguese (Brazil)'), V('Google português do Brasil')], 'masculina');
conf('não escolhe voz feminina conhecida para o Vetor masculino',
  !/Maria/.test(r.voz.name), r.voz.name);
r = MT322.escolherVoz([], 'masculina');
conf('sem vozes: null sem quebrar', r.voz === null && r.generoOk === false);
conf('gênero pelo nome', MT322.generoDaVoz('Microsoft Daniel') === 'masculina' &&
  MT322.generoDaVoz('Google português do Brasil') === null);

console.log(`\nRC32.2 personagem: ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
