// RC 35.7-C — Comunidade: filtros/busca locais, notificações agrupadas,
// rascunho sanitizado, silenciados locais, respostas agrupadas, opções.
const MT = require('../fonte/app-plus/999999-rc357-c-comunidade.js');
let ok = 0, falhas = 0;
function t(nome, cond){ if(cond){ ok++; } else { falhas++; console.log('FALHOU:', nome); } }
const H = 3600e3, agora = 1800000000000;
const post = (id, extra) => Object.assign({ id, autor:'outro', nome:'Ana Souza',
  usuario:'ana.souza', tipo:'musculacao', titulo:'Treino A', legenda:'',
  resumo:{ min:40, nomes:['Supino'] }, criadoEm:agora - H, curtidas:[] }, extra || {});

// classificação com dado real do post (antigo sem tipo incluso)
t('treino musculacao', MT.classificarPost(post('1'), {}).treino);
t('livre', MT.classificarPost(post('2', { tipo:'livre', titulo:'', resumo:{} }), {}).livre);
t('foto', MT.classificarPost(post('3', { fotoId:'f1' }), {}).foto);
t('antigo sem tipo com titulo e treino',
  MT.classificarPost(post('4', { tipo:undefined }), {}).treino);
t('antigo sem tipo sem titulo e livre',
  MT.classificarPost(post('5', { tipo:undefined, titulo:'', resumo:{} }), {}).livre);
t('meu post nao e seguindo',
  !MT.classificarPost(post('6', { autor:'eu' }), { meuUid:'eu' }).seguindo);
t('seguindo pela lista',
  MT.classificarPost(post('7'), { meuUid:'eu', seguindoIds:['outro'] }).seguindo);
t('fora da lista nao e seguindo',
  !MT.classificarPost(post('8'), { meuUid:'eu', seguindoIds:['zzz'] }).seguindo);
t('sem lista, post de outro no feed e seguindo',
  MT.classificarPost(post('9'), { meuUid:'eu' }).seguindo);

// filtros + busca só no carregado, sem duplicar, sem inventar
const feed = [
  post('a', { legenda:'Dia de perna forte' }),
  post('b', { tipo:'livre', titulo:'', resumo:{}, legenda:'Foto do pôr do sol', fotoId:'f9', autor:'bia', nome:'Bia', usuario:'bia' }),
  post('c', { tipo:'corrida', titulo:'Corrida', legenda:'', resumo:{ km:5 }, autor:'eu', nome:'Eu', usuario:'eu' }),
  post('a', { legenda:'duplicado' }),
  post('d', { criadoEm:agora - 49 * H, legenda:'vencido' }),
  post('e', { autor:'sil', nome:'Sil', usuario:'sil', legenda:'oculto' }),
];
const ctx = { meuUid:'eu', seguindoIds:['outro', 'bia', 'sil'],
  silenciadosIds:['sil'], agora };
const ids = l => l.map(p => p.id).join(',');
t('todos sem duplicado/vencido/silenciado',
  ids(MT.filtrarPosts(feed, Object.assign({}, ctx, { filtro:'todos' }))) === 'a,b,c');
t('treinos', ids(MT.filtrarPosts(feed, Object.assign({}, ctx, { filtro:'treinos' }))) === 'a,c');
t('fotos', ids(MT.filtrarPosts(feed, Object.assign({}, ctx, { filtro:'fotos' }))) === 'b');
t('seguindo exclui o meu',
  ids(MT.filtrarPosts(feed, Object.assign({}, ctx, { filtro:'seguindo' }))) === 'a,b');
t('mostrar silenciados volta',
  ids(MT.filtrarPosts(feed, Object.assign({}, ctx,
    { filtro:'todos', mostrarSilenciados:true }))) === 'a,b,c,e');
t('silenciar a si mesmo nao oculta o proprio',
  ids(MT.filtrarPosts([post('x', { autor:'eu' })],
    { meuUid:'eu', silenciadosIds:['eu'], agora })) === 'x');
t('busca sem acento na legenda',
  ids(MT.filtrarPosts(feed, Object.assign({}, ctx, { busca:'por do sol' }))) === 'b');
t('busca por @', ids(MT.filtrarPosts(feed, Object.assign({}, ctx, { busca:'@ana' }))) === 'a');
t('busca por exercicio do resumo',
  ids(MT.filtrarPosts(feed, Object.assign({}, ctx, { busca:'supino' }))) === 'a');
t('busca sem resultado', MT.filtrarPosts(feed, Object.assign({}, ctx, { busca:'xyz' })).length === 0);
t('filtro invalido cai para todos',
  ids(MT.filtrarPosts(feed, Object.assign({}, ctx, { filtro:'zzz' }))) === 'a,b,c');
t('post sem data nao some pelo filtro (quem barra e o feed)',
  ids(MT.filtrarPosts([post('s', { criadoEm:0 })], { agora })) === 's');
const cont = MT.contagensFiltro(feed, ctx);
t('contagens dos chips', cont.todos === 3 && cont.treinos === 2 &&
  cont.fotos === 1 && cont.seguindo === 2);

// expiração 48 h / urgência
t('expira criadoEm+48h', MT.expiraEm(post('a')) === agora - H + 48 * H);
t('expiraEm explicito manda',
  MT.expiraEm(post('a', { expiraEm:agora + 5 })) === agora + 5);
t('urgente <2h', MT.expiraInfo(post('a', { criadoEm:agora - 47 * H }), agora).urgente);
t('nao urgente longe', !MT.expiraInfo(post('a'), agora).urgente);
t('expirado', MT.expiraInfo(post('a', { criadoEm:agora - 48 * H }), agora).expirado);

// notificações: dedupe + agrupar curtidas, resto individual
const notifs = [
  { id:'cur_p1_ana', tipo:'curtida', post:'p1', de:'ana', deNome:'Ana', emMs:agora, lida:false },
  { id:'cur_p1_bia', tipo:'curtida', post:'p1', de:'bia', deNome:'Bia', emMs:agora - 1000, lida:true },
  { id:'cur_p1_ana', tipo:'curtida', post:'p1', de:'ana', deNome:'Ana', emMs:agora, lida:false },
  { id:'cur_p2_caio', tipo:'curtida', post:'p2', de:'caio', deNome:'Caio', emMs:agora - 2000, lida:false },
  { id:'com_c1', tipo:'comentario', post:'p1', com:'c1', de:'ana', deNome:'Ana', emMs:agora - 3000, lida:false },
  { id:'com_c2', tipo:'comentario', post:'p1', com:'c2', de:'bia', deNome:'Bia', emMs:agora - 4000, lida:false },
  { id:'curc_c1_ana', tipo:'curtida-comentario', post:'p1', com:'c1', de:'ana', deNome:'Ana', emMs:agora - 5000, lida:false },
  { id:'curc_c1_bia', tipo:'curtida-comentario', post:'p1', com:'c1', de:'bia', deNome:'Bia', emMs:agora - 6000, lida:false },
  { id:'curc_c9_ana', tipo:'curtida-comentario', post:'p1', com:'c9', de:'ana', deNome:'Ana', emMs:agora - 7000, lida:false },
];
t('dedupe por id', MT.dedupeNotificacoes(notifs).length === 8);
const grupos = MT.agruparNotificacoes(notifs);
t('grupos: curtida p1, curtida p2, 2 comentarios, curtida-com c1, curtida-com c9',
  grupos.length === 6);
const g1 = grupos.find(g => g.chave === 'curtida|p1');
t('grupo curtidas p1 com 2 itens e 1 nao lida',
  g1.itens.length === 2 && g1.naoLidas === 1);
t('rotulo agrupado', g1.rotulo === 'Ana e Bia curtiram sua publicação');
const gc = grupos.find(g => g.chave === 'curtida-comentario|p1|c1');
t('rotulo curtida-comentario', gc.rotulo === 'Ana e Bia curtiram seu comentário');
t('comentarios nao agrupam (trecho proprio)',
  grupos.filter(g => g.tipo === 'comentario').every(g => g.itens.length === 1 && !g.rotulo));
t('grupo mais recente primeiro', grupos[0].chave === 'curtida|p1');
const tres = MT.agruparNotificacoes([1, 2, 3].map(i => ({
  id:'cur_p_u' + i, tipo:'curtida', post:'p', de:'u' + i,
  deNome:['Ana', 'Bia', 'Caio'][i - 1], emMs:agora - i, lida:false })));
t('rotulo 3 pessoas', tres[0].rotulo === 'Ana, Bia e mais 1 curtiram sua publicação');
t('lista vazia', MT.agruparNotificacoes([]).length === 0 &&
  MT.agruparNotificacoes(null).length === 0);

// rascunho sanitizado: texto/foto/pai, idade, lixo fora
const fotoOk = 'data:image/webp;base64,' + 'A'.repeat(100);
let d = MT.sanitizarRascunho({ texto:'oi', foto:fotoOk, em:agora - 1000,
  parentId:'c1', parentNome:'Ana', rota:true, corte:600 }, { agora });
t('rascunho valido', d && d.texto === 'oi' && d.foto === fotoOk &&
  d.parentId === 'c1' && d.rota && d.corte === 600);
t('rascunho velho fora',
  MT.sanitizarRascunho({ texto:'oi', em:agora - 25 * H }, { agora }) === null);
t('rascunho do futuro fora',
  MT.sanitizarRascunho({ texto:'oi', em:agora + 3600e3 }, { agora }) === null);
t('rascunho vazio fora',
  MT.sanitizarRascunho({ texto:'  ', em:agora }, { agora }) === null);
t('foto invalida sai, texto fica',
  MT.sanitizarRascunho({ texto:'oi', foto:'data:text/html;base64,PHNjcmlwdD4=', em:agora },
    { agora }).foto === null);
t('foto gigante sai',
  MT.sanitizarRascunho({ texto:'oi', foto:'data:image/jpeg;base64,' + 'A'.repeat(90001),
    em:agora }, { agora }).foto === null);
t('texto cortado no maximo',
  MT.sanitizarRascunho({ texto:'x'.repeat(500), em:agora },
    { agora, maxTexto:280 }).texto.length === 280);
t('corte invalido volta 300',
  MT.sanitizarRascunho({ texto:'oi', em:agora, corte:123 }, { agora }).corte === 300);
t('lixo nao vira rascunho', MT.sanitizarRascunho('oi', { agora }) === null &&
  MT.sanitizarRascunho(null, { agora }) === null);

// silenciados locais: alterna, lista, nao muta o original
const m0 = {};
const r1 = MT.alternarSilenciado(m0, 'bia', 'Bia', agora);
t('silencia', r1.silenciado && r1.mapa.bia.nome === 'Bia' && !m0.bia);
const r2 = MT.alternarSilenciado(r1.mapa, 'bia', 'Bia', agora);
t('desilencia', !r2.silenciado && !r2.mapa.bia);
t('autor vazio nao silencia', !MT.alternarSilenciado({}, '', 'X').silenciado);
t('lista ordenada recente primeiro',
  MT.listaSilenciados({ a:{ nome:'A', em:1 }, b:{ nome:'B', em:2 } })[0].autor === 'b');

// comentários: resumo sem duplicar, teto, respostas agrupadas
const coms = [{ id:'1' }, { id:'2', parentId:'1' }, { id:'3', parentId:'1' },
  { id:'2', parentId:'1' }, { id:'4' }];
const resumo = MT.resumoComentarios(coms);
t('resumo total sem duplicado', resumo.total === 4 && resumo.respostasPorPai['1'] === 2);
t('teto 100', MT.resumoComentarios(
  Array.from({ length:100 }, (_, i) => ({ id:String(i) }))).teto);
t('respostas recolhidas', MT.respostasVisiveis(5, false).mostrar === 2 &&
  MT.respostasVisiveis(5, false).ocultas === 3);
t('respostas expandidas', MT.respostasVisiveis(5, true).ocultas === 0);
t('poucas respostas nao recolhe', MT.respostasVisiveis(2, false).ocultas === 0);

// quem vê + opções (moderação só admin, nunca para si)
t('quem ve privado', /seguidores aprovados/.test(MT.quemVe(true)) &&
  /48 horas/.test(MT.quemVe(true)));
t('quem ve publico', /qualquer pessoa do app/.test(MT.quemVe(false)));
t('opcoes pessoa comum',
  MT.opcoesPessoa({ post:'p1' }).join(',') === 'ver-perfil,silenciar,bloquear');
t('opcoes admin post tem moderacao',
  MT.opcoesPessoa({ admin:true, post:'p1' }).includes('apagar-e-bloquear'));
t('opcoes admin comentario',
  MT.opcoesPessoa({ admin:true, post:'p1', comentario:'c1' })
    .includes('apagar-comentario-moderacao'));
t('sem opcoes para si mesmo', MT.opcoesPessoa({ meu:true, admin:true, post:'p1' }).length === 0);
t('normalizar acento/caixa', MT.normalizar('  Pôr do SOL ') === 'por do sol');

console.log('RC35.7-C comunidade lógica: ' + ok + ' ok / ' + falhas + ' falhas');
process.exit(falhas ? 1 : 0);
