// RC35.11 — decisão pura do botão Voltar.
const assert = require('assert');
const M = require('../fonte/app-plus/9999999-rc3511-boneco-voltar.js');
assert.deepStrictEqual(M.decidirVoltar({ modal:true, subvista:true, aba:'profile', agora:1000 }),
  { acao:'fechar-modal', armadoEm:0 });
assert.deepStrictEqual(M.decidirVoltar({ subvista:true, aba:'profile', agora:1000 }),
  { acao:'voltar-subvista', armadoEm:0 });
assert.deepStrictEqual(M.decidirVoltar({ aba:'sessions', agora:1000 }),
  { acao:'ir-inicio', armadoEm:0 });
assert.deepStrictEqual(M.decidirVoltar({ aba:'home', agora:1000 }),
  { acao:'confirmar-sair', armadoEm:1000, janelaMs:2000 });
assert.deepStrictEqual(M.decidirVoltar({ aba:'home', armadoEm:1000, agora:3000 }),
  { acao:'sair', armadoEm:0 });
assert.deepStrictEqual(M.decidirVoltar({ aba:'home', armadoEm:1000, agora:3001 }),
  { acao:'confirmar-sair', armadoEm:3001, janelaMs:2000 });
assert.deepStrictEqual(M.decidirVoltar({ aba:'home', armadoEm:2000, agora:1000 }),
  { acao:'confirmar-sair', armadoEm:1000, janelaMs:2000 });
console.log('RC35.11 voltar: 7 verificações passaram');
