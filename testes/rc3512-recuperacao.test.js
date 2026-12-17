// RC35.12 — reconciliação segura depois de desbloquear.
const assert = require('assert');
const M = require('../fonte/app-plus/9999999-rc3512-recuperacao.js');
const a = e => M.decidirRecuperacao(e).acoes;
assert.deepStrictEqual(a({ modalAberto:true, modalVazio:true, nrClasse:true, sheetClasse:true }),
  ['fechar-modal-orfao','remover-nr-aberta','remover-sheet-classe']);
assert.deepStrictEqual(a({ overlays:[{ id:'x', display:'block', opacidade:0 }] }), ['remover-overlay:x']);
assert.deepStrictEqual(a({ overlays:[{ id:'x', display:'none', opacidade:0 }] }), []);
assert.deepStrictEqual(a({ appPronto:true, ocultoMs:3000, overlays:[{ id:'mt-abertura', display:'block', opacidade:1 }] }),
  ['remover-overlay:mt-abertura']);
assert.deepStrictEqual(a({ appPronto:true, overlays:[{ id:'mt-diag', display:'block', opacidade:1 }] }),
  ['remover-overlay:mt-diag']);
assert.deepStrictEqual(a({ overlays:[{ id:'visivel', display:'block', opacidade:1 }] }), []);
assert.deepStrictEqual(a({ arrastoEditando:true, toqueLongo:true }), ['cancelar-arrasto','cancelar-toque-longo']);
assert.deepStrictEqual(a({ modalAberto:true, modalVazio:false, bodyOverflowInline:'hidden' }), []);
assert.deepStrictEqual(a({ bodyOverflowInline:'hidden', htmlPointerInline:'none', bodyPositionInline:'fixed' }),
  ['limpar-travas-inline']);
assert.deepStrictEqual(a({ logado:true, telasAtivas:2, telaPrincipal:true, barraOculta:true, editando:false }),
  ['restaurar-tela','mostrar-barra']);
console.log('RC35.12 recuperação: 10 verificações passaram');
