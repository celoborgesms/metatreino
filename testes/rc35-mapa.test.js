// RC35 — mapa muscular somente Frente/Costas: sem rotação/vista lateral,
// com bloqueio hoje/semana e "deixou de treinar" preservados.
// Uso: node testes/rc35-mapa.test.js
'use strict';
const fs = require('fs');
const path = require('path');
const A = require('../fonte/app-plus/999999-rc35-mapa-frente-costas.js');
let ok = 0, falhas = 0;
function conf(nome, cond, extra) {
  if (cond) { ok++; console.log('  ok  ', nome); }
  else { falhas++; console.log('  FALHA', nome, extra ? '— ' + JSON.stringify(extra) : ''); }
}

console.log('[Somente Frente/Costas]');
conf('frente continua frente', A.vistaValida('frente') === 'frente');
conf('costas continua costas', A.vistaValida('costas') === 'costas');
conf('lado não é uma vista válida', A.vistaValida('lado') === 'frente');
conf('ângulo não é uma vista válida', A.vistaValida(90) === 'frente');
conf('núcleo não exporta ângulo/camadas/inércia',
  !A.normAngulo && !A.setor && !A.camadas && !A.inercia && !A.SETOR_ROT, Object.keys(A));

const raiz = path.join(__dirname, '..');
const fonteMapa = fs.readFileSync(path.join(raiz, 'fonte/app-plus/999999-rc35-mapa-frente-costas.js'), 'utf8');
const index = fs.readFileSync(path.join(raiz, 'index.html'), 'utf8');
conf('camada antiga do mapa foi removida',
  !fs.existsSync(path.join(raiz, 'fonte/app-plus/999999-rc34-a-mapa.js')));
conf('sem listeners de arrastar na camada do mapa',
  !/pointerdown|pointermove|pointerup|pointercancel/.test(fonteMapa));
conf('sem vista lateral/placas laterais na camada do mapa',
  !/mt34LadoSVG|MT34_LADO|Corpo de lado|data-camada="lado"/.test(fonteMapa));
conf('sem controles de giro no CSS do mapa',
  !/mm34-(palco|camada|giro|seta|rotulo|dica)/.test(index));
conf('sem overlay de subzonas do deltoide',
  !/mm34-sub|data-sub|Parte tocada/.test(fonteMapa + index));

console.log('[Bloqueio hoje/semana]');
const papeis = { peito: 'prim', triceps: 'sec', abdomen: 'est' };
conf('hoje: treinado responde', A.permitido('hoje', 'peito', papeis, {}) === true);
conf('hoje: estabilizador responde', A.permitido('hoje', 'abdomen', papeis, {}) === true);
conf('hoje: não treinado bloqueado', A.permitido('hoje', 'dorsal', papeis, {}) === false);
conf('semana: treinado responde', A.permitido('semana', 'triceps', papeis, {}) === true);
conf('semana: não treinado bloqueado', A.permitido('semana', 'quadriceps', papeis, {}) === false);
conf('explorar: tudo responde', A.permitido('livre', 'dorsal', papeis, {}) === true);
conf('recuperação: tudo responde', A.permitido('recup', 'dorsal', papeis, {}) === true);
conf('deixou de treinar continua tocável',
  A.permitido('hoje', 'dorsal', papeis, { dorsal: [{ nome: 'Remada' }] }) === true);
conf('deixou de treinar continua tocável na semana',
  A.permitido('semana', 'dorsal', papeis, { dorsal: [{ nome: 'Remada' }] }) === true);

console.log('[Deixou de treinar por músculo]');
const agora = Date.now();
const falhasArr = [
  { nome: 'Remada Baixa', at: agora - 3600000, musculos: ['dorsal', 'costas'] },
  { nome: 'Puxada', at: agora - 2 * 86400000, musculos: ['dorsal'] },
  { nome: 'Agachamento', at: agora - 9 * 86400000, musculos: ['quadriceps'] }
];
const semana = A.deixouPorMusculo(falhasArr, agora - 7 * 86400000);
conf('agrupa por músculo na semana', semana.dorsal.length === 2 && semana.costas.length === 1, semana);
conf('fora do período não entra', !semana.quadriceps);
const hoje = A.deixouPorMusculo(falhasArr, agora - 86400000);
conf('hoje só o de hoje', hoje.dorsal.length === 1 && hoje.costas.length === 1, hoje);
conf('sem falhas, sem destaque', Object.keys(A.deixouPorMusculo([], 0)).length === 0);

console.log(`\nRC35 mapa (lógica): ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
