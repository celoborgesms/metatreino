#!/usr/bin/env node
// RC 35.8 — lógica pura: cards fora da tela principal, semana futuro x falta,
// vídeo/registro e navegação/voltar.
const assert = require('assert');
const MT358 = require('../fonte/app-plus/999999-rc358-limpeza-registro.js');
let ok = 0;
function conf(nome, fn){ fn(); ok++; console.log('  ok  ', nome); }

const semana = { ini: Date.UTC(2026, 11, 14), fim: Date.UTC(2026, 11, 21) };
const treinos = [
  { k:'A', name:'Treino A', dayIdx:1 },
  { k:'B', name:'Treino B', dayIdx:3 },
  { k:'C', name:'Treino C', dayIdx:5 }
];

conf('funções saem da tela principal sem serem apagadas', () => {
  assert.strictEqual(MT358.ondeFicaFuncao('ajustar-hoje'), 'menu-compacto');
  assert.strictEqual(MT358.ondeFicaFuncao('programacao-semanal'), 'resumo-semana');
  assert.strictEqual(MT358.ondeFicaFuncao('progressao-cargas'), 'resumo-semana');
  assert.strictEqual(MT358.ondeFicaFuncao('premium'),
    'perfil-meu-plano-e-fechamento-com-decisao');
  assert.deepStrictEqual(MT358.acoesProntidao(), ['ajustar-hoje', 'entendi']);
});

conf('quarta: sexta ainda por vir não é falta', () => {
  const r = MT358.classificarSemana({ workouts:treinos, feitosIds:['A'],
    hojeIdx:3, janela:semana, agora:Date.UTC(2026, 11, 16, 15) });
  assert.deepStrictEqual(r.feitos, ['Treino A']);
  assert.deepStrictEqual(r.hoje, ['Treino B']);
  assert.deepStrictEqual(r.aindaPorVir, ['Treino C']);
  assert.deepStrictEqual(r.faltaram, []);
  assert.strictEqual(r.cumprimento, 0.5);
});

conf('quinta: quarta não feita vira falta real, sexta continua por vir', () => {
  const r = MT358.classificarSemana({ workouts:treinos, feitosIds:['A'],
    hojeIdx:4, janela:semana, agora:Date.UTC(2026, 11, 17, 15) });
  assert.deepStrictEqual(r.faltaram, ['Treino B']);
  assert.deepStrictEqual(r.aindaPorVir, ['Treino C']);
  assert.strictEqual(r.cumprimento, 0.5);
});

conf('semana passada: tudo que não foi feito é falta', () => {
  const r = MT358.classificarSemana({ workouts:treinos, feitosIds:['A','C'],
    hojeIdx:1, janela:semana, agora:Date.UTC(2026, 11, 22, 15) });
  assert.deepStrictEqual(r.faltaram, ['Treino B']);
  assert.deepStrictEqual(r.aindaPorVir, []);
  assert.strictEqual(r.semanaPassada, true);
});

conf('semana futura: nada é falta nem cumprimento', () => {
  const r = MT358.classificarSemana({ workouts:treinos, feitosIds:[],
    hojeIdx:1, janela:semana, agora:Date.UTC(2026, 11, 13, 15) });
  assert.deepStrictEqual(r.aindaPorVir, ['Treino A','Treino B','Treino C']);
  assert.deepStrictEqual(r.faltaram, []);
  assert.strictEqual(r.cumprimento, null);
});

conf('desafio 7/6 mostra meta cumprida sem parecer erro', () => {
  const p = MT358.progressoMeta(7, 6);
  assert.strictEqual(p.exibido, 6);
  assert.strictEqual(p.excedente, 1);
  assert.strictEqual(p.cumprida, true);
  assert.strictEqual(p.pct, 1);
  assert.match(p.texto, /^6\/6 · meta cumprida \(\+1 além da meta\)$/);
  assert.strictEqual(MT358.progressoMeta(4, 6).texto, '4/6');
});

conf('vídeo vertical/horizontal e ajuste lembrado', () => {
  assert.strictEqual(MT358.formatoVideo(true, null), 'v');
  assert.strictEqual(MT358.formatoVideo(false, null), 'h');
  assert.strictEqual(MT358.formatoVideo(false, 'v'), 'v');
  assert.strictEqual(MT358.formatoVideo(true, 'h'), 'h');
  assert.strictEqual(MT358.alternarFormato('h'), 'v');
  assert.strictEqual(MT358.alternarFormato('v'), 'h');
});

conf('voltar fecha sheet, depois modal, só então navega', () => {
  assert.strictEqual(MT358.decisaoVoltar({ sheetAberta:true, modalAberto:true }), 'fechar-sheet');
  assert.strictEqual(MT358.decisaoVoltar({ modalAberto:true }), 'fechar-modal');
  assert.strictEqual(MT358.decisaoVoltar({ abaAtual:'home', abaDestino:'home' }), 'mesma-aba');
  assert.strictEqual(MT358.decisaoVoltar({ abaAtual:'home', abaDestino:'sessions' }), 'navegar');
});

conf('resumo da série atual preserva a leitura do registro', () => {
  assert.deepStrictEqual(
    MT358.resumoSerie([{ peso:40, reps:10 }, { peso:42.5, reps:8 }], [true, false]),
    { indice:1, total:2, texto:'Série 2 de 2 · 42,5 kg · 8 reps' });
  assert.strictEqual(MT358.resumoSerie([], []).texto, 'Nenhuma série registrada ainda');
});

console.log(`RC35.8 lógica: ${ok} ok / 0 falhas`);
