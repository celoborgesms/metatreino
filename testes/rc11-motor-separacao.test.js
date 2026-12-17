// RC11: o motor determinístico fica separado do legado de conversa.
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const parts = path.join(root, 'fonte', 'app-plus');
const legacy = fs.readFileSync(path.join(parts, '01-94-legado-extraido-rc28.1.js'), 'utf8');
const motor = fs.readFileSync(path.join(parts, '86-rc11-motor.js'), 'utf8');
const names = fs.readdirSync(parts).filter(n => n.endsWith('.js')).sort();
const pos = n => names.indexOf(n);
assert(pos('01-94-legado-extraido-rc28.1.js') >= 0);
assert(pos('86-rc11-motor.js') > pos('01-94-legado-extraido-rc28.1.js'));
assert(pos('95-rc18-correcoes-criticas.js') > pos('86-rc11-motor.js'));
for(const fn of ['mtMotorRpe','mtExtrasEntre','mtMotor','mtMotorCorrida','mtMotorHTML','respostaRecuperacao','mtMotorHojeHome'])
  assert(new RegExp('function ' + fn + '\\\\(').test(motor), 'motor ausente: ' + fn);
assert(!/function mtMotor\\s*\\(/.test(legacy), 'mtMotor ainda duplicado no legado');
assert(!/function mtMotorRpe\\s*\\(/.test(legacy), 'mtMotorRpe ainda duplicado no legado');
assert(!/MA_ANSWERS|MA_SUGGESTIONS|MA_KEYS_PREMIUM|maInterpret|maNudge|openAssistant/.test(motor),
  'ponte de conversa antiga permaneceu no módulo do motor');
for(const consumer of ['999999-rc352-prontidao-assistente-treino.js','999999-rc353-treinador-silencioso.js','999999-rc355-graficos-perfil-semana-videos.js']){
  const src = fs.readFileSync(path.join(parts, consumer), 'utf8');
  assert(/mtMotor/.test(src), 'consumidor esperado não localizado: ' + consumer);
}
console.log('RC11 motor separado: 11 verificações passaram');
