// RC 36.15 — decisão do cenário (tema, horário, tempo real, datas e épocas). TZ=America/Manaus node testes/rc3615-cenario.test.js
const fs = require('fs'), path = require('path'), assert = require('assert');
const src = fs.readFileSync(path.join(__dirname, '../fonte/app-plus/99999999-rc3615-b-cenario.js'), 'utf8');
const corpo = src.slice(src.indexOf("  const MUNDO ="), src.indexOf("  window.MT3615C"));
const { decide, epoca } = new Function(corpo + '; return { decide, epoca };')();
let n = 0; const ok = (c, m) => { assert(c, m); n++; };
const d = (tema, hora, clima, extra) => decide(Object.assign({ tema, hora, clima }, extra));
ok(d('zepp', 'noite', null).chuva === 0 && d('zepp', 'noite', null).clima === null, 'sem dado de clima, nada é inventado');
ok(d('areia', 'dia', 'garoa').chuva === 1 && d('areia', 'dia', 'chuva').chuva === 2 && d('areia', 'dia', 'tempestade').chuva === 3 && d('areia', 'dia', 'tempestade').raio, 'intensidade da chuva');
ok(d('ardosia', 'tarde', 'nublado').chuva === 0, 'nublado não chove');
ok(d('anonovo', 'noite', 'limpo').fogos && !d('anonovo', 'noite', 'chuva').fogos && !d('areia', 'dia', 'limpo', { data:'anonovo' }).fogos, 'fogos: à noite e sem chuva');
ok(d('zepp', 'noite', 'limpo', { data:'anonovo' }).fogos, 'a data vale em outros temas');
ok(d('zepp', 'dia', 'limpo', { epoca:'junina' }).varal && !d('natal', 'dia', 'limpo', { epoca:'junina' }).varal, 'época não entra em tema de temporada');
ok(epoca(new Date(2027, 5, 1)) === 'junina' && epoca(new Date(2027, 6, 31)) === 'junina' && epoca(new Date(2027, 7, 1)) === 'ipe' && epoca(new Date(2027, 1, 9)) === 'carnaval' && epoca(new Date(2027, 2, 28)) === 'outono', 'temporadas do ano (a Páscoa cai no outono)');
ok(d('ardosia', 'dia', null).mundo === 'entardecer', 'nome do tema');
console.log('rc3615-cenario: ' + n + ' ok');
