// RC 35.3 — lógica pura: avisos, fluxos guiados e contador da comunidade.
const assert = require('assert');
const MT353 = require('../fonte/app-plus/999999-rc353-treinador-silencioso.js');
let ok = 0, falhas = 0;
function conf(nome, cond, extra){ if(cond){ ok++; } else { falhas++; console.log('FALHA', nome, extra || ''); } }
const agora = new Date('2026-12-16T12:00:00').getTime();
const exs = [
  { id:'a', name:'Supino', sets:4 }, { id:'b', name:'Remada', sets:4 },
  { id:'c', name:'Crucifixo', sets:3 }, { id:'d', name:'Tríceps', sets:2 }, { id:'e', name:'Abdômen', sets:2 }
];
// seleção/dedupe/dispensar
const avisos = [
  { id:MT353.avisoId('prontidao','manter',agora), prioridade:50 },
  { id:MT353.avisoId('carga','x',agora), prioridade:80 },
  { id:MT353.avisoId('resumo','semana',agora), prioridade:10 }
];
conf('aviso principal é a proposta', MT353.selecionarAvisos(avisos, {}, agora)[0].prioridade === 80);
const disp = {}; disp[avisos[1].id] = agora;
conf('dispensado não volta no dia', !MT353.selecionarAvisos(avisos, disp, agora).some(a => a.id === avisos[1].id));
conf('id muda no dia seguinte', MT353.avisoId('carga','x',agora) !== MT353.avisoId('carga','x',agora + 86400000));
// cansaço
conf('cansaço leve mantém séries', MT353.propostaCansaco('leve', exs).seriesMenos === 0);
conf('cansaço moderado afeta 3+ séries', MT353.propostaCansaco('moderado', exs).afetados.join() === 'a,b,c');
conf('cansaço muito oferece descanso', MT353.propostaCansaco('muito', exs).descanso === true);
conf('nível inválido não propõe', MT353.propostaCansaco('x', exs) === null);
// pouco tempo
const tempo = MT353.propostaTempo(25, exs, 60);
conf('tempo mantém principais', tempo.manter.includes('a') && tempo.manter.includes('b'));
conf('tempo omite acessório com aceite', tempo.omitir.length > 0 && /sem aceite/.test(tempo.texto));
conf('tempo suficiente não corta', MT353.propostaTempo(90, exs, 60).omitir.length === 0);
// dor/segurança
conf('dor no peito é segurança', MT353.dorDecisao('Peito','leve').tipo === 'seguranca');
conf('dor forte é segurança', MT353.dorDecisao('Joelho','forte').adaptar === false);
conf('dor leve adapta com aceite', MT353.dorDecisao('Joelho','leve').adaptar === true);
conf('segurança cita 192', /192/.test(MT353.dorDecisao('Peito','forte').texto));
// contador comunidade
conf('post novo zero conhecido', MT353.contadorValor({ id:'p1', comentariosTotal:0 }, {}).valor === 0);
conf('post antigo sem campo não inventa zero', MT353.contadorValor({ id:'p2' }, {}).valor === null);
conf('cache local preenche antigo', MT353.contadorValor({ id:'p2' }, { p2:{ n:3 } }).valor === 3);
conf('campo do post vence cache', MT353.contadorValor({ id:'p2', comentariosTotal:5 }, { p2:{ n:3 } }).valor === 5);
conf('apagar decrementa', MT353.contadorAjuste(3, -1) === 2);
conf('apagar nunca fica negativo', MT353.contadorAjuste(0, -1) === 0);
conf('desconhecido continua desconhecido', MT353.contadorAjuste(null, 1) === null);
// Regressão visual: as camadas antigas e novas precisam concordar no rótulo.
const fs = require('fs');
const base = __dirname + '/../fonte/app-plus/';
const cfg353 = fs.readFileSync(base + '999999-rc353-treinador-silencioso.js', 'utf8');
const cfg355 = fs.readFileSync(base + '999999-rc355-graficos-perfil-semana-videos.js', 'utf8');
const cfg359 = fs.readFileSync(base + '999999-rc359-ficha-avisos.js', 'utf8');
conf('RC35.3 normaliza menu e título para Notificações',
  /<b>Notificações<\\/b>/.test(cfg353) &&
  /cfgTitulo[^\\n]*Avisos do treino[^\\n]*Notificações/.test(cfg353));
conf('RC35.3 abre as preferências atuais de notificações',
  /personaRow\\.setAttribute\\('onclick', 'mt359ConfigNotificacoes\\(\\)'\\)/.test(cfg353));
conf('RC35.5 não reintroduz o rótulo Avisos do treino na categoria',
  /s\\.t = 'Notificações'/.test(cfg355) &&
  /replace\\(/.test(cfg355) &&
  !/t\\.replace\\(\\/Meta Assistente\\/g, 'Avisos do treino'/.test(cfg355));
conf('RC35.9 mantém Notificações como rótulo canônico',
  /el\\.innerHTML = '<b>Notificações<\\/b>/.test(cfg359) &&
  /el\\.textContent = 'Notificações'/.test(cfg359));

console.log(`RC35.3 lógica: ${ok} ok / ${falhas} falhas`);
process.exit(falhas ? 1 : 0);
