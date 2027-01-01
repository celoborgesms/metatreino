// RC 35.7 item 1+2 — linhas de configurações e falta sem falta falsa.
const fs = require('fs');
const path = require('path');
const M = require('../fonte/app-plus/999999-rc357-a-config-falta.js');
let ok = 0, falhas = 0;
function t(nome, cond, extra){
  if(cond){ ok++; } else { falhas++; console.log('FALHOU:', nome, extra || ''); }
}
const DIA = 86400000;
// quarta 2026-12-16; semana seg 14 .. dom 20
const qua = new Date(2026, 11, 16, 21, 27).getTime();
const ter = new Date(2026, 11, 15, 18, 0).getTime(); // ontem
const seg = new Date(2026, 11, 14, 18, 0).getTime();
const criado = seg - 60 * DIA;

// ---------- 1) papéis das linhas da captura (Natal, Treino e plano) ----------
// ícone como texto solto: o primeiro span é o RÓTULO (era a causa raiz)
t('Estou com dor: rotulo+valor vazio',
  JSON.stringify(M.papeisLinha([
    { tag:'SPAN', texto:'Estou com dor', id:'', classes:'' },
    { tag:'SPAN', texto:'', id:'pf-pain-badge', classes:'', marginAuto:true }
  ])) === JSON.stringify(['rotulo', 'valor']));
t('Meu grupo: rotulo+valor',
  JSON.stringify(M.papeisLinha([
    { tag:'SPAN', texto:'Meu grupo', classes:'' },
    { tag:'SPAN', texto:'2 pessoas ›', id:'pf-casa-val', classes:'', marginAuto:true }
  ])) === JSON.stringify(['rotulo', 'valor']));
t('Botao carga extra: rotulo+valor longo',
  JSON.stringify(M.papeisLinha([
    { tag:'SPAN', texto:'Botão "Usei carga extra"', classes:'' },
    { tag:'SPAN', texto:'visível · tocar para ocultar', classes:'', marginAuto:true }
  ])) === JSON.stringify(['rotulo', 'valor']));
// ícone dentro de span continua ícone
t('Modo Ferias: ico+rotulo+valor',
  JSON.stringify(M.papeisLinha([
    { tag:'SPAN', texto:'🌴', classes:'' },
    { tag:'SPAN', texto:'Modo Férias (desligado)', id:'vac-row-label', classes:'' },
    { tag:'SPAN', texto:'tocar para trocar', classes:'', marginAuto:true }
  ])) === JSON.stringify(['ico', 'rotulo', 'valor']));
t('svg cfg-ico e ico, rotulo depois',
  JSON.stringify(M.papeisLinha([
    { tag:'svg', texto:'', classes:'ico cfg-ico' },
    { tag:'SPAN', texto:'Perfil na comunidade', classes:'' },
    { tag:'SPAN', texto:'@alguem ›', classes:'cfg-val' }
  ])) === JSON.stringify(['ico', 'rotulo', 'valor']));
t('toggle: rotulo+acao',
  JSON.stringify(M.papeisLinha([
    { tag:'SPAN', texto:'Abrir na modalidade do dia Corrida nos dias…', classes:'', temFilhos:true },
    { tag:'INPUT', texto:'', classes:'' }
  ])) === JSON.stringify(['rotulo', 'acao']));
t('so rotulo', M.papeisLinha([{ tag:'SPAN', texto:'Trocar plano', classes:'' }])[0] === 'rotulo');
t('circulo numerado nao vira rotulo',
  JSON.stringify(M.papeisLinha([
    { tag:'SPAN', texto:'1', classes:'', estilo:'width:26px;border-radius:50%' },
    { tag:'DIV', texto:'Costas + Peito era segunda', classes:'', temFilhos:true },
    { tag:'SPAN', texto:'›', classes:'' }
  ])) === JSON.stringify(['ico', 'rotulo', 'valor']));

// CSS da camada: sem coluna de 20px para rótulo, valor desce, altura cresce
const fonte = fs.readFileSync(path.join(__dirname, '..',
  'fonte/app-plus/999999-rc357-a-config-falta.js'), 'utf8');
t('css idempotente', /id = 'mt357a-css'/.test(fonte) &&
  /getElementById\('mt357a-css'\)/.test(fonte));
t('css anula regra span:first-child 20px',
  /span:first-child:not\(:only-child\)\{flex:0 1 auto;width:auto;height:auto\}/.test(fonte));
t('css rotulo largura minima legivel', /\.mt357-rotulo\{[^}]*min-width:min\(7\.5em,100%\)/.test(fonte));
t('css valor desce (wrap) e encurta', /\.list-row[^{]*\{flex-wrap:wrap/.test(fonte) &&
  /\.mt357-valor\{[^}]*max-width:100%/.test(fonte));
t('css altura cresce', /height:auto!important/.test(fonte));
t('css card sem truncar', /#card-missed \.card-sub\{[^}]*line-clamp:unset/.test(fonte) &&
  /#card-missed \.link-mais\{display:none/.test(fonte));

// ---------- 2) falta: feito ontem + organizar equipamentos/dupla ----------
// Plano da captura: A seg (Costas+Peito+Ombro+Tríceps), B qua, C sex.
const plano = [
  { k:'A', name:'Costas + Peito + Ombro + Tríceps', dayIdx:1, dayName:'Segunda',
    parts:['Costas', 'Peito', 'Ombro', 'Tríceps'],
    exercises:[{ id:'remada' }, { id:'supino' }, { id:'desenv' }, { id:'triceps-polia' }] },
  { k:'B', name:'Pernas + Glúteos + Panturrilha + Core', dayIdx:3, dayName:'Quarta',
    parts:['Pernas', 'Glúteos', 'Panturrilha', 'Core'],
    exercises:[{ id:'agachamento' }, { id:'leg' }] },
  { k:'C', name:'Costas + Pernas + Peito + Bíceps', dayIdx:6, dayName:'Sábado',
    parts:['Costas', 'Pernas', 'Peito', 'Bíceps'],
    exercises:[{ id:'terra' }, { id:'rosca' }] }];
// feito ontem (terça) o treino de segunda, registrado como manual (id ma,
// partes em outra ordem) — equivalência, não o mesmo k
const feitoOntem = [{ id:'ma', module:'lift', at:ter,
  name:'Treino registrado — Peito + Costas + Tríceps + Ombro',
  parts:['Peito', 'Costas', 'Tríceps', 'Ombro'], exercisesDone:[] }];
// organizar equipamentos/dupla depois: permuta dias (A vai p/ sábado,
// C vem p/ segunda) e troca exercício por equivalente; backup guarda o antes
const organizado = [
  { ...plano[2], dayIdx:1, dayName:'Segunda' },
  { ...plano[1] },
  { ...plano[0], dayIdx:6, dayName:'Sábado',
    exercises:[{ id:'remada-maquina' }, { id:'supino' }, { id:'desenv' }, { id:'triceps-corda' }] }];
let faltas = M.faltas(organizado, feitoOntem, qua,
  { criadoEm:criado, modKey:'lift', backup:plano });
t('feito ontem + organizar: Home sem falta', faltas.length === 0, JSON.stringify(faltas));

// mesmo cenário com o k trocado na regeneração do plano (A virou D)
const regenerado = plano.map(w => w.k === 'A' ? { ...w, k:'D' } : w);
faltas = M.faltas(regenerado, feitoOntem, qua, { criadoEm:criado, modKey:'lift' });
t('equivalente outro dia com k trocado: sem falta', faltas.length === 0);

// feito ontem com o mesmo k (caminho que já existia) continua sem falta
faltas = M.faltas(plano, [{ id:'A', module:'lift', at:ter }], qua,
  { criadoEm:criado, modKey:'lift' });
t('mesmo k outro dia: sem falta', faltas.length === 0);

// treinou no dia planejado (outro treino): sem falta
faltas = M.faltas(plano, [{ id:'X', module:'lift', at:seg }], qua,
  { criadoEm:criado, modKey:'lift' });
t('treinou no dia: sem falta', faltas.length === 0);

// séries registradas ontem sem salvar o treino: sem falta
faltas = M.faltas(plano, [], qua, { criadoEm:criado, modKey:'lift',
  series:[{ exId:'remada', at:ter }, { exId:'supino', at:ter },
          { exId:'desenv', at:ter }] });
t('series sem salvar: sem falta', faltas.length === 0);

// volume da semana cobre o dia passado (treino adicional ontem)
faltas = M.faltas(plano, [{ id:'B', module:'lift', at:ter,
  parts:['Pernas', 'Glúteos', 'Panturrilha', 'Core'] }], qua,
  { criadoEm:criado, modKey:'lift' });
t('volume da semana cobre: sem falta falsa', faltas.length === 0);

// pulado de propósito e plano novo não viram falta
faltas = M.faltas(plano, [], qua, { criadoEm:criado, modKey:'lift',
  pulados:[{ k:'A', planDay:1, at:seg, module:'lift' }] });
t('pulado de proposito: sem falta', faltas.length === 0);
faltas = M.faltas(plano, [], qua, { criadoEm:qua - DIA, modKey:'lift' });
t('plano criado ontem: segunda nao e falta', faltas.length === 0);

// ---------- falta verdadeira: uma vez, compacta, sem culpa ----------
faltas = M.faltas(plano, [], qua, { criadoEm:criado, modKey:'lift' });
t('falta verdadeira aparece (1)', faltas.length === 1 && faltas[0].k === 'A',
  JSON.stringify(faltas));
const texto = M.textoCard(faltas, true);
t('texto sem culpa e impacto pequeno',
  /sem problema/.test(texto.msg) && /muda pouco/.test(texto.msg) &&
  !/obrig|culpa|pagar|compensar o que/.test(texto.msg), texto.msg);
t('texto nomeia o treino inteiro',
  texto.msg.indexOf('Costas + Peito + Ombro + Tríceps') === 0, texto.msg);
const texto2 = M.textoCard([plano[0], plano[1]], false);
t('dois treinos: nao dobrar', /não precisa compensar nem dobrar/.test(texto2.msg));

// dispensa definitiva daquela semana, sem repetir; semana nova volta a valer
const sem = M.inicioSemana(qua);
t('dispensada nesta semana', M.dispensada({ lift:sem }, sem, 'lift', null));
t('dispensa antiga tambem nao repete',
  M.dispensada(null, sem, 'lift', { lift:{ wk:sem, count:1 } }));
t('semana nova nao esta dispensada',
  !M.dispensada({ lift:sem }, sem + 7 * DIA, 'lift', { lift:{ wk:sem, count:1 } }));
t('outro modulo nao dispensa', !M.dispensada({ run:sem }, sem, 'lift', null));
t('acoes no card', /Recuperar em outro dia/.test(fonte) &&
  /Deixar para lá/.test(fonte) && /mt357FaltaDispensada/.test(fonte));

// corrida: mesmo tipo com S trocado não é falta; sem registro é
const corrida = [
  { k:'S1', name:'Corrida Leve — treino 1', dayIdx:2, dayName:'Terça' },
  { k:'S2', name:'Corrida Longa — treino 2', dayIdx:5, dayName:'Sexta' }];
faltas = M.faltas(corrida, [{ id:'S9', module:'run', at:ter,
  name:'Corrida Leve — treino 9' }], qua, { criadoEm:criado, modKey:'run' });
t('corrida equivalente: sem falta', faltas.length === 0);
faltas = M.faltas(corrida, [], qua, { criadoEm:criado, modKey:'run' });
t('corrida sem registro: falta', faltas.length === 1 && faltas[0].k === 'S1');

console.log(`RC35.7-A lógica: ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
