// RC34 itens 5-6 — pontuação de vídeo, consultas, cota, mescla admin×automático, filtro adm.
// Uso: node testes/rc34-videos.test.js
'use strict';
const D = require('../fonte/app-plus/999999-rc34-d-videos-adm.js');
let ok = 0, falhas = 0;
function conf(nome, cond, extra) {
  if (cond) { ok++; console.log('  ok  ', nome); }
  else { falhas++; console.log('  FALHA', nome, extra ? '— ' + JSON.stringify(extra) : ''); }
}

console.log('[Duração ISO 8601]');
conf('PT45S = 45', D.duracaoISO('PT45S') === 45);
conf('PT3M20S = 200', D.duracaoISO('PT3M20S') === 200);
conf('PT1H2M = 3720', D.duracaoISO('PT1H2M') === 3720);
conf('inválida = null', D.duracaoISO('abc') === null);

console.log('[Consultas e variações]');
const q = D.consultas('Supino Reto com Barra');
conf('1ª consulta é a pedida', q[0] === 'Supino Reto com Barra como fazer execução', q);
conf('variação sem equipamento', q.some(c => c.includes('execução correta')), q);
conf('variação em inglês', q.some(c => c.includes('bench press') && c.includes('proper form')), q);
conf('máximo 3 consultas (cota)', q.length <= 3);
conf('parênteses fora da consulta', D.consultas('Crucifixo no Voador (Peck Deck)')[0].indexOf('(') === -1);

console.log('[Pontuação e escolha]');
const videos = [
  { videoId: 'curto', titulo: 'Supino reto com barra como fazer', duracaoSeg: 12, inscritos: 9000000 },
  { videoId: 'longo', titulo: 'Supino reto com barra execução completa', duracaoSeg: 900, inscritos: 9000000 },
  { videoId: 'bom', titulo: 'Supino reto com barra: como fazer a execução correta', duracaoSeg: 180, inscritos: 500000, visualizacoes: 800000 },
  { videoId: 'fraco', titulo: 'Treino de peito completo na academia', duracaoSeg: 200, inscritos: 2000000, visualizacoes: 5000000 }
];
const esc = D.escolher(videos, 'Supino Reto com Barra');
conf('escolhe título com nome + duração boa', esc && esc.videoId === 'bom', esc);
conf('curto demais (<20s) eliminado', D.pontuar(videos[0], 'Supino Reto com Barra') === -Infinity);
conf('longo demais (>6min) eliminado', D.pontuar(videos[1], 'Supino Reto com Barra') === -Infinity);
conf('canal maior desempata entre iguais', D.escolher([
  { videoId: 'a', titulo: 'Agachamento como fazer', duracaoSeg: 120, inscritos: 1000 },
  { videoId: 'b', titulo: 'Agachamento como fazer', duracaoSeg: 120, inscritos: 800000 }
], 'Agachamento').videoId === 'b');
conf('sem vídeo bom, nada escolhido', D.escolher([{ videoId: 'x', titulo: 'Receita de bolo', duracaoSeg: 10 }], 'Supino') === null);
conf('videoBom evita gastar variação', D.videoBom(esc) === true && D.videoBom({ pontos: 30 }) === false);

console.log('[Cota diária]');
conf('sem contador, pode buscar', D.podeBuscar(null, 40, '2026-12-15') === true);
conf('no limite, para (cai no manual)', D.podeBuscar({ dia: '2026-12-15', buscas: 40 }, 40, '2026-12-15') === false);
conf('dia novo zera', D.podeBuscar({ dia: '2026-12-14', buscas: 40 }, 40, '2026-12-15') === true);
conf('registra busca do dia', D.registraBusca({ dia: '2026-12-15', buscas: 3 }, '2026-12-15').buscas === 4);
conf('limite 0 desliga', D.podeBuscar(null, 0, '2026-12-15') === false);

console.log('[Admin sempre vence o automático]');
const mescla = D.mesclar(
  { supino: 'https://youtube.com/watch?v=ADMINADMIN1' },
  { supino: { videoId: 'AUTOAUTOAU1' }, remada: { videoId: 'AUTOAUTOAU2' },
    puxada: { videoId: 'AUTOAUTOAU3', removido: true } });
conf('admin vence', mescla.supino.includes('ADMINADMIN1'), mescla);
conf('automático entra onde não há admin', mescla.remada.includes('AUTOAUTOAU2'));
conf('removido pelo admin não volta', !mescla.puxada);

console.log('[Busca do painel adm]');
conf('sem acento encontra com acento', D.filtrarAdmin('Elevação Lateral com Halteres', true, 'elevacao', false) === true);
conf('maiúscula não importa', D.filtrarAdmin('Supino Reto', true, 'SUPINO', false) === true);
conf('não encontra o que não é', D.filtrarAdmin('Supino Reto', true, 'agachamento', false) === false);
conf('sem vídeo: esconde quem tem', D.filtrarAdmin('Supino Reto', true, '', true) === false);
conf('sem vídeo: mostra quem não tem', D.filtrarAdmin('Supino Reto', false, '', true) === true);
conf('busca vazia mostra tudo', D.filtrarAdmin('Qualquer', true, '', false) === true);

console.log(`\nRC34 vídeos/adm (lógica): ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
