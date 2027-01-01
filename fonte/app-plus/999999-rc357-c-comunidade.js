// ============================================================================================
// RC 35.7 (item 4, parte C) — COMUNIDADE: encontrar, não perder rascunho, silenciar e
// moderar mais rápido, SEM nenhuma leitura/gravação nova no Firestore e sem regra nova.
//
// O que já existia e foi PRESERVADO (auditoria RC 35.6): perfil privado/público, seguir/
// aprovar/remover/bloquear (bloqueio vale nas regras), busca de pessoa pelo @ exato, feed
// paginado (15 + próprias, "Carregar mais"), compartilhar treino com resumo + rota cortada
// opcional, publicação livre foto/texto, foto reduzida no aparelho com prévia/remoção,
// curtidas idempotentes (publicação e comentário), comentários com respostas de 1 nível,
// contador denormalizado (RC 35.3), temporárias de 48 h (feed oculta vencida, limpeza
// oportunista, regras), notificações internas com id determinístico anti-duplicação,
// moderação do admin (apagar publicação/comentário) e sair da comunidade apagando tudo.
//
// O que esta camada acrescenta (tudo local, sobre o que já foi carregado):
//  • filtros Todos/Treinos/Fotos/Seguindo + busca no já carregado (nome/@/título/legenda),
//    com contagem honesta e estado vazio com saída (limpar/carregar mais);
//  • estado vazio do feed com ações (publicação livre, compartilhar treino, achar pessoas);
//  • rascunho preservado ao sair/voltar (texto e foto da publicação livre e do compartilhar
//    treino; comentário/resposta por publicação) em sessionStorage por conta, com descarte
//    explícito, contador de caracteres e "quem vê" claro antes de publicar;
//  • comentários mais legíveis: total no título, @ de quem comentou, selo do autor da
//    publicação, respostas agrupadas ("ver mais X respostas") e opções por comentário;
//  • notificações agrupadas na tela (curtidas na mesma publicação/comentário) sem duplicar
//    (dedupe por id também no retorno usado pelo sino e pelo espelho do sistema);
//  • silenciar pessoa NESTE APARELHO (local, reversível, sem avisar ninguém) a partir do
//    cartão, do comentário e do perfil; bloquear continua sendo o bloqueio de verdade;
//  • opções no cartão (ver perfil, silenciar, bloquear) e moderação do admin mais rápida
//    (apagar, ou apagar + bloquear, com o mesmo fluxo/regras de sempre);
//  • privacidade clara: selo "público" no cartão, urgência quando faltam <2 h para sumir,
//    resumo em Privacidade e comunidade (com silenciados e apagar rascunhos) e correção
//    dos textos antigos que diziam que "fotos nunca saem do aparelho" (a foto OPCIONAL
//    escolhida pela pessoa sai, por 48 h — o resto continua não saindo).
//
// Denunciar NÃO entrou: não há coleção nem regra de denúncias da comunidade hoje, e um
// botão que não entrega a denúncia a ninguém seria funcionalidade falsa. Bloquear e
// silenciar funcionam de verdade; denúncia de verdade pede regra nova + fila do admin.
// ============================================================================================

const MT357C = (function(){
  const VIDA_MS = 48 * 3600e3;
  const FILTROS = ['todos', 'treinos', 'fotos', 'seguindo'];
  const TIPOS_TREINO = ['musculacao', 'corrida', 'caminhada', 'bike'];

  function normalizar(s){
    return String(s == null ? '' : s).toLowerCase()
      .normalize('NFD').replace(/[̀-ͯ]/g, '').trim();
  }
  function expiraEm(p){
    if(!p) return 0;
    if(+p.expiraEm > 0) return +p.expiraEm;
    if(+p.criadoEm > 0) return +p.criadoEm + VIDA_MS;
    return 0;
  }
  function expirado(p, agora){
    const ex = expiraEm(p);
    if(!ex) return true;               // sem data não dá para provar a idade: não exibe
    return (agora == null ? Date.now() : agora) >= ex;
  }
  function expiraInfo(p, agora){
    const t = agora == null ? Date.now() : agora;
    const ex = expiraEm(p), restanteMs = ex ? ex - t : 0;
    return { expiraEm:ex, restanteMs, expirado:!ex || restanteMs <= 0,
      urgente: !!ex && restanteMs > 0 && restanteMs < 2 * 3600e3 };
  }

  // Classificação só com dado que o post já tem; post antigo sem tipo cai pelo
  // título/resumo (treino) ou fica como livre — nunca inventa tipo novo.
  function classificarPost(p, ctx){
    ctx = ctx || {};
    const tipo = p && p.tipo;
    const livre = tipo === 'livre' ||
      (!TIPOS_TREINO.includes(tipo) && !(p && (p.titulo || (p.resumo && Object.keys(p.resumo).length))));
    const meu = !!(p && ctx.meuUid && p.autor === ctx.meuUid);
    const seguindoIds = ctx.seguindoIds == null ? null : new Set([].concat(ctx.seguindoIds).map(String));
    // Sem a lista de quem sigo, o feed só traz minhas + de quem sou leitor:
    // "seguindo" = não é minha. Com a lista, vale a lista (mais exata).
    const seguindo = !meu && !!p && (seguindoIds ? seguindoIds.has(String(p.autor)) : true);
    return { livre, treino:!livre, foto:!!(p && p.fotoId), meu, seguindo };
  }
  function textoBuscavelPost(p){
    if(!p) return '';
    const r = p.resumo || {};
    return normalizar([p.nome, p.usuario ? '@' + p.usuario : '', p.titulo, p.legenda,
      Array.isArray(r.nomes) ? r.nomes.join(' ') : ''].filter(Boolean).join(' '));
  }
  // Filtra SÓ a lista recebida (já carregada): nenhuma leitura nova, sem duplicar id.
  function filtrarPosts(posts, op){
    op = op || {};
    const filtro = FILTROS.includes(op.filtro) ? op.filtro : 'todos';
    const busca = normalizar(op.busca);
    const silenciados = new Set([].concat(op.silenciadosIds || []).map(String));
    const vistos = new Set(), out = [];
    for(const p of (posts || [])){
      if(!p || !p.id || vistos.has(String(p.id))) continue;
      vistos.add(String(p.id));
      if(op.agora != null && expiraEm(p) && expirado(p, op.agora)) continue;
      if(!op.mostrarSilenciados && p.autor && silenciados.has(String(p.autor)) &&
         String(p.autor) !== String(op.meuUid || '')) continue;
      const c = classificarPost(p, op);
      if(filtro === 'treinos' && !c.treino) continue;
      if(filtro === 'fotos' && !c.foto) continue;
      if(filtro === 'seguindo' && !c.seguindo) continue;
      if(busca && !textoBuscavelPost(p).includes(busca)) continue;
      out.push(p);
    }
    return out;
  }
  function contagensFiltro(posts, op){
    const base = Object.assign({}, op, { busca:'', filtro:'todos' });
    const vivos = filtrarPosts(posts, base);
    const n = { todos:vivos.length, treinos:0, fotos:0, seguindo:0 };
    vivos.forEach(p => { const c = classificarPost(p, op);
      if(c.treino) n.treinos++; if(c.foto) n.fotos++; if(c.seguindo) n.seguindo++; });
    return n;
  }

  // ---- notificações: dedupe por id + agrupar curtidas (apresentação) ----
  function dedupeNotificacoes(lista){
    const vistos = new Set(), out = [];
    for(const n of (lista || [])){
      if(!n || !n.id || vistos.has(String(n.id))) continue;
      vistos.add(String(n.id)); out.push(n);
    }
    return out;
  }
  function chaveGrupoNotif(n){
    if(!n) return '';
    if(n.tipo === 'curtida') return 'curtida|' + String(n.post || '');
    if(n.tipo === 'curtida-comentario') return 'curtida-comentario|' + String(n.post || '') + '|' + String(n.com || '');
    return 'unica|' + String(n.id || '');
  }
  function rotuloGrupoNotif(grupo){
    const itens = (grupo && grupo.itens) || [];
    if(itens.length <= 1) return null;   // individual: vale o texto de sempre (MT31)
    const nomes = [];
    itens.forEach(n => { const nome = String(n.deNome || 'Alguém').trim() || 'Alguém';
      if(!nomes.includes(nome)) nomes.push(nome); });
    const quem = nomes.length === 1 ? nomes[0]
      : nomes.length === 2 ? nomes[0] + ' e ' + nomes[1]
      : nomes[0] + ', ' + nomes[1] + ' e mais ' + (nomes.length - 2);
    return grupo.tipo === 'curtida-comentario'
      ? quem + ' curtiram seu comentário'
      : quem + ' curtiram sua publicação';
  }
  function agruparNotificacoes(lista){
    const grupos = new Map();
    dedupeNotificacoes(lista).forEach(n => {
      const chave = chaveGrupoNotif(n);
      if(!grupos.has(chave)) grupos.set(chave, { chave, tipo:n.tipo, post:n.post || '',
        com:n.com || '', itens:[], naoLidas:0, emMs:0 });
      const g = grupos.get(chave);
      g.itens.push(n);
      if(!n.lida) g.naoLidas++;
      g.emMs = Math.max(g.emMs, +n.emMs || 0);
    });
    const out = [...grupos.values()];
    out.forEach(g => { g.rotulo = rotuloGrupoNotif(g); });
    out.sort((a, b) => b.emMs - a.emMs);
    return out;
  }

  // ---- rascunho: sanitiza o que volta do sessionStorage (nunca confia no guardado) ----
  const FOTO_RE = /^data:image\/(jpeg|webp);base64,[A-Za-z0-9+/]+={0,2}$/;
  function sanitizarRascunho(d, op){
    op = op || {};
    if(!d || typeof d !== 'object') return null;
    const agora = op.agora == null ? Date.now() : op.agora;
    const maxIdade = op.maxIdadeMs == null ? 24 * 3600e3 : op.maxIdadeMs;
    if(!(+d.em > 0) || agora - (+d.em) > maxIdade || (+d.em) > agora + 60000) return null;
    const maxTexto = op.maxTexto || 280;
    const texto = String(d.texto || '').slice(0, maxTexto);
    const foto = (typeof d.foto === 'string' && d.foto.length <= 90000 && FOTO_RE.test(d.foto))
      ? d.foto : null;
    if(!texto.trim() && !foto) return null;
    return { texto, foto, em:+d.em,
      parentId: d.parentId ? String(d.parentId).slice(0, 80) : '',
      parentNome: d.parentNome ? String(d.parentNome).slice(0, 40) : '',
      rota: !!d.rota, corte: [300, 600, 1000].includes(+d.corte) ? +d.corte : 300 };
  }

  // ---- silenciados neste aparelho: mapa autor -> {nome, em} ----
  function alternarSilenciado(mapa, autor, nome, agora){
    const m = Object.assign({}, mapa || {});
    const id = String(autor || '');
    if(!id) return { mapa:m, silenciado:false };
    if(m[id]){ delete m[id]; return { mapa:m, silenciado:false }; }
    m[id] = { nome:String(nome || '').slice(0, 40), em: agora == null ? Date.now() : agora };
    return { mapa:m, silenciado:true };
  }
  function listaSilenciados(mapa){
    return Object.keys(mapa || {}).map(id => ({ autor:id,
      nome:(mapa[id] && mapa[id].nome) || '', em:(mapa[id] && +mapa[id].em) || 0 }))
      .sort((a, b) => b.em - a.em);
  }

  // ---- comentários: resumo e respostas agrupadas ----
  function resumoComentarios(lista){
    const vistos = new Set(); let total = 0; const porPai = {};
    for(const c of (lista || [])){
      if(!c || !c.id || vistos.has(String(c.id))) continue;
      vistos.add(String(c.id)); total++;
      if(c.parentId) porPai[String(c.parentId)] = (porPai[String(c.parentId)] || 0) + 1;
    }
    return { total, respostasPorPai:porPai, teto: total >= 100 };
  }
  function respostasVisiveis(total, expandido, limite){
    const lim = limite == null ? 2 : Math.max(0, limite);
    const n = Math.max(0, Math.floor(+total || 0));
    const mostrar = expandido ? n : Math.min(n, lim);
    return { mostrar, ocultas:n - mostrar };
  }

  function quemVe(privado){
    return privado
      ? 'Quem vê: só seus seguidores aprovados · some em 48 horas'
      : 'Quem vê: qualquer pessoa do app (perfil público) · some em 48 horas';
  }
  // Opções do cartão/comentário conforme dono/admin — moderação só para admin,
  // silenciar/bloquear nunca para si mesmo.
  function opcoesPessoa(op){
    op = op || {};
    if(op.meu) return [];
    const out = ['ver-perfil', 'silenciar', 'bloquear'];
    if(op.admin && op.post) out.push('apagar-moderacao', 'apagar-e-bloquear');
    if(op.admin && op.comentario) out.push('apagar-comentario-moderacao');
    return out;
  }

  return { VIDA_MS, FILTROS, normalizar, expiraEm, expirado, expiraInfo,
    classificarPost, textoBuscavelPost, filtrarPosts, contagensFiltro,
    dedupeNotificacoes, chaveGrupoNotif, agruparNotificacoes, rotuloGrupoNotif,
    sanitizarRascunho, alternarSilenciado, listaSilenciados,
    resumoComentarios, respostasVisiveis, quemVe, opcoesPessoa };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT357C;

(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  if(typeof socRender !== 'function' || typeof MTC === 'undefined') return;
  window.MT357C = MT357C;

  const esc = s => (typeof mtEsc === 'function' ? mtEsc(s) : String(s == null ? '' : s)
    .replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;'));
  const $id = id => document.getElementById(id);
  const uidAtual = () => { try{ return (typeof socUid === 'function' && socUid()) || ''; }catch(e){ return ''; } };
  const ehAdmin = () => { try{ return typeof mtAdmin === 'function' && mtAdmin(); }catch(e){ return false; } };
  const erroTxt = e => (typeof _socErro === 'function' ? _socErro(e) : 'Não deu certo agora. Tente de novo em instantes.');

  // ---------- estado da sessão (não persiste filtro/busca) ----------
  let filtro = 'todos', busca = '', mostrarSilenciados = false, ultimoUid = uidAtual();
  let paiAtual = null;                       // {pid, cid, nome} da resposta em curso
  let envioComentario = null;                // {pid, texto, em} aguardando confirmar na lista
  let fotoMexida = false;                    // usuario escolheu/tirou foto neste composer
  const postsCache = new Map();              // id -> post já carregado (feed/perfil)
  const comCache = new Map();                // pid -> comentários já carregados
  let notifCache = [];
  const respExpandido = new Set(), notifExpandido = new Set();

  function confereConta(){
    const u = uidAtual();
    if(u !== ultimoUid){
      ultimoUid = u; filtro = 'todos'; busca = ''; mostrarSilenciados = false;
      paiAtual = null; postsCache.clear(); comCache.clear(); notifCache = [];
      respExpandido.clear(); notifExpandido.clear();
    }
  }
  function guardaPosts(lista){
    (lista || []).forEach(p => { if(p && p.id) postsCache.set(String(p.id), p); });
    // teto simples: fora os expirados e os mais antigos de inserção
    const agora = Date.now();
    for(const [id, p] of postsCache) if(MT357C.expirado(p, agora)) postsCache.delete(id);
    while(postsCache.size > 200) postsCache.delete(postsCache.keys().next().value);
  }

  // ---------- armazenamento local (rascunho: sessão; silenciados: aparelho) ----------
  function lsGet(store, k, padrao){
    try{ const v = store.getItem(k); return v == null ? padrao : JSON.parse(v); }catch(e){ return padrao; }
  }
  function lsSet(store, k, v){ try{ store.setItem(k, JSON.stringify(v)); return true; }catch(e){ return false; } }
  const chaveRasc = (tipo, extra) => 'mt357c_rasc_' + (uidAtual() || 'local') + '_' + tipo + (extra ? '_' + extra : '');
  function lerRascunho(tipo, extra, maxTexto){
    const d = MT357C.sanitizarRascunho(lsGet(sessionStorage, chaveRasc(tipo, extra), null), { maxTexto });
    if(!d){ try{ sessionStorage.removeItem(chaveRasc(tipo, extra)); }catch(e){} }
    return d;
  }
  function gravarRascunho(tipo, extra, dados){
    const d = MT357C.sanitizarRascunho(Object.assign({}, dados, { em:Date.now() }), { maxTexto:300 });
    if(!d){ apagarRascunho(tipo, extra); return false; }
    if(lsSet(sessionStorage, chaveRasc(tipo, extra), d)) return true;
    if(d.foto) return lsSet(sessionStorage, chaveRasc(tipo, extra),
      Object.assign({}, d, { foto:null }));
    return false;
  }
  function apagarRascunho(tipo, extra){
    try{ sessionStorage.removeItem(chaveRasc(tipo, extra)); }catch(e){}
  }
  function apagarTodosRascunhos(){
    const prefixo = 'mt357c_rasc_' + (uidAtual() || 'local') + '_';
    try{ Object.keys(sessionStorage).filter(k => k.startsWith(prefixo))
      .forEach(k => sessionStorage.removeItem(k)); }catch(e){}
  }
  function contarRascunhos(){
    const prefixo = 'mt357c_rasc_' + (uidAtual() || 'local') + '_';
    try{ return Object.keys(sessionStorage).filter(k => k.startsWith(prefixo)).length; }catch(e){ return 0; }
  }
  const chaveSil = () => 'mt357c_silenciados_' + (uidAtual() || 'local');
  function silenciadosMapa(){
    const m = lsGet(localStorage, chaveSil(), {});
    return m && typeof m === 'object' && !Array.isArray(m) ? m : {};
  }
  function gravarSilenciados(m){ lsSet(localStorage, chaveSil(), m); }

  // ---------- CSS idempotente ----------
  if(!$id('rc357c-comunidade-css')){
    const s = document.createElement('style'); s.id = 'rc357c-comunidade-css';
    s.textContent = `
.soc-post[hidden],.soc-com[hidden],.soc-notif[hidden]{display:none!important}
.mt357c-barra{margin:0 0 10px}
.mt357c-chips{display:flex;gap:6px;overflow-x:auto;padding:2px 0 6px;scrollbar-width:none}
.mt357c-chips::-webkit-scrollbar{display:none}
.mt357c-chip{flex:0 0 auto;border:1px solid var(--border);background:var(--surface);color:var(--text-dim);font:inherit;font-size:12px;font-weight:700;padding:8px 12px;border-radius:99px;cursor:pointer;min-height:36px}
.mt357c-chip.on{background:var(--cheio,var(--primary));border-color:var(--primary);color:var(--on-primary,#fff)}
.mt357c-busca{display:flex;align-items:center;gap:8px;padding:0 12px;border:1px solid var(--border);border-radius:12px;background:var(--surface);color:var(--text-dim)}
.mt357c-busca input{flex:1;min-width:0;border:0;background:transparent;color:var(--text);font:inherit;padding:11px 0;outline:none}
.mt357c-conta{font-size:12px;color:var(--text-mute);margin:6px 2px 0}
.mt357c-sil-linha{display:flex;align-items:center;gap:8px;font-size:12px;color:var(--text-dim);margin:6px 2px 0;flex-wrap:wrap}
.mt357c-link{border:0;background:transparent;color:var(--primary);font:inherit;font-size:12px;font-weight:700;padding:6px 4px;cursor:pointer;min-height:32px}
.mt357c-sem{margin-top:10px}
.mt357c-vazio-ac{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.mt357c-opcoes{font-size:18px;line-height:1;letter-spacing:1px}
.mt357c-publico{font-size:12px;color:var(--text-mute);white-space:nowrap}
.soc-expira.mt357c-urgente{color:var(--danger,#e2557a);font-weight:700}
.mt357c-quemve{display:inline-block;font-size:12px;font-weight:700;color:var(--text-dim);background:var(--surface-2);border:1px solid var(--border);border-radius:99px;padding:6px 10px;margin:8px 0 2px}
.mt357c-rasc{display:flex;align-items:center;gap:8px;flex-wrap:wrap;font-size:12px;color:var(--text-dim);margin:8px 0 0}
.mt357c-contador{font-size:12px;color:var(--text-mute);text-align:right;margin:4px 2px 0}
.mt357c-foto-trocar{margin-top:8px}
.mt357c-com-usuario{color:var(--text-mute);font-size:12px}
.mt357c-selo-autor{display:inline-block;font-size:12px;font-weight:800;letter-spacing:.02em;color:var(--primary);border:1px solid var(--primary);border-radius:99px;padding:1px 7px;margin-left:6px;vertical-align:1px}
.mt357c-resp-total{font-size:12px;color:var(--text-mute);padding:6px 4px}
.mt357c-mais-resp{margin:2px 0 6px 40px}
.mt357c-com-sil{font-size:12px;color:var(--text-mute);font-style:italic;margin:2px 0 0}
.mt357c-notif-mais{align-self:flex-start;margin:0 0 6px 44px}
.mt357c-notif-qtd{display:inline-block;min-width:18px;padding:0 5px;border-radius:99px;background:var(--surface-2);border:1px solid var(--border);font-size:12px;line-height:18px;text-align:center;margin-left:6px}
.mt357c-priv{margin-top:14px}.cfg-lista .mt357c-priv{margin:0;padding:14px 16px;border-bottom:1px solid var(--border)}
.mt357c-priv h4{margin:0 0 6px;font-size:13px}
.mt357c-priv ul{margin:0;padding-left:18px;color:var(--text-dim);font-size:12px;line-height:1.55}
.mt357c-folha-ac{display:flex;flex-direction:column;gap:8px;margin-top:12px}
.mt357c-folha-ac .btn{text-align:left;justify-content:flex-start}
.mt357c-perigo{color:var(--danger,#e2557a)}`;
    document.head.appendChild(s);
  }

  // ---------- textos de privacidade antigos (foto opcional sai, sim, por 48 h) ----------
  function corrigirTextosPrivacidade(raiz){
    if(!raiz) return;
    raiz.querySelectorAll('.soc-ok li, .cfg-nota').forEach(el => {
      if(el.dataset.mt357cPriv) return;
      const t = el.textContent || '';
      if(/Não vai:/.test(t) && /fotos/.test(t)){
        el.textContent = 'Não vai: peso, medidas, cargas, metas, esforço, e-mail ou qualquer outro dado. Foto só vai se você escolher uma, e some em 48 horas.';
        el.dataset.mt357cPriv = '1';
      } else if(/Peso, medidas, fotos, cargas e metas nunca saem/.test(t)){
        el.textContent = 'Nada é compartilhado sozinho: só o que você escolher (resumo da atividade, texto e foto opcional), e a publicação some em 48 horas. Peso, medidas, cargas e metas nunca saem do seu aparelho.';
        el.dataset.mt357cPriv = '1';
      }
    });
  }

  // ---------- cartão: opções, selo público, urgência, aria ----------
  function autorDoCartao(card){
    const av = card.querySelector('.soc-av[data-av]');
    return av ? av.dataset.av : '';
  }
  function postDoCartao(card){
    const id = card.dataset.id || '';
    const cache = postsCache.get(String(id));
    if(cache) return cache;
    const nomeEl = card.querySelector('.soc-autor b');
    const subEl = card.querySelector('.soc-autor small');
    const tituloEl = card.querySelector('.soc-post-c b');
    const legEl = card.querySelector('.soc-leg');
    const sub = subEl ? subEl.textContent : '';
    const m = sub.match(/@([\w.]+)/);
    return { id, autor:autorDoCartao(card), nome:nomeEl ? nomeEl.textContent : '',
      usuario:m ? m[1] : '', titulo:tituloEl ? tituloEl.textContent : '',
      legenda:legEl ? legEl.textContent : '',
      tipo:card.classList.contains('soc-livre') ? 'livre' : 'musculacao',
      fotoId:card.querySelector('.soc-foto') ? 'foto' : null };
  }
  function melhorarCartoes(raiz){
    if(!raiz) return;
    raiz.querySelectorAll('.soc-post').forEach(card => {
      const p = postDoCartao(card);
      const meu = p.autor && p.autor === uidAtual();
      const cab = card.querySelector('.soc-post-h');
      if(cab && !meu && p.autor && !cab.querySelector('.mt357c-opcoes')){
        const bt = document.createElement('button');
        bt.type = 'button'; bt.className = 'soc-ib mt357c-opcoes';
        bt.setAttribute('aria-label', 'Opções desta publicação');
        bt.textContent = '•••';
        bt.addEventListener('click', () => soc357OpcoesPost(String(p.id)));
        cab.appendChild(bt);
      }
      const rodape = card.querySelector('.soc-post-f');
      if(rodape){
        const cache = postsCache.get(String(p.id));
        if(cache && cache.publico && !rodape.querySelector('.soc-priv, .mt357c-publico')){
          const selo = document.createElement('span');
          selo.className = 'mt357c-publico'; selo.textContent = 'público';
          selo.title = 'Qualquer pessoa do app pode ver (perfil público)';
          const expira = rodape.querySelector('.soc-expira');
          if(expira) rodape.insertBefore(selo, expira); else rodape.appendChild(selo);
        }
        const expira = rodape.querySelector('.soc-expira');
        if(expira && cache){
          const info = MT357C.expiraInfo(cache);
          if(info.urgente) expira.classList.add('mt357c-urgente');
          if(info.expiraEm) expira.title = 'Some em ' +
            new Date(info.expiraEm).toLocaleString('pt-BR', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' });
        }
        const btCurtir = rodape.querySelector('[onclick*="socUiCurtir"]');
        if(btCurtir){
          const n = btCurtir.querySelector('.mt353-like-count, span');
          const qtd = n ? (parseInt(n.textContent, 10) || 0) : 0;
          btCurtir.setAttribute('aria-label',
            (btCurtir.classList.contains('on') ? 'Descurtir' : 'Curtir') +
            ' · ' + qtd + (qtd === 1 ? ' curtida' : ' curtidas'));
        }
        const btCom = rodape.querySelector('[onclick*="socUiComentarios"]');
        if(btCom){
          const n = btCom.querySelector('.mt353-com-count');
          const rot = n ? n.textContent.trim() : '';
          btCom.setAttribute('aria-label', rot && rot !== '—'
            ? 'Comentários · ' + rot : 'Comentários');
        }
      }
    });
  }

  // ---------- feed: filtros + busca local + vazio útil ----------
  function ctxFiltro(){
    const seguindo = (MTC._listas && Array.isArray(MTC._listas.seguindo))
      ? MTC._listas.seguindo.map(x => x.alvo) : null;
    return { meuUid:uidAtual(), seguindoIds:seguindo,
      silenciadosIds:Object.keys(silenciadosMapa()), mostrarSilenciados, agora:Date.now() };
  }
  function aplicarFiltro(){
    const box = $id('com-corpo'); if(!box) return;
    const feed = box.querySelector('#soc-feed'); if(!feed) return;
    const cards = [...feed.querySelectorAll(':scope > .soc-post')];
    const posts = cards.map(postDoCartao);
    const ctx = ctxFiltro();
    const visiveis = new Set(MT357C.filtrarPosts(posts,
      Object.assign({}, ctx, { filtro, busca })).map(p => String(p.id)));
    cards.forEach((card, i) => { card.hidden = !visiveis.has(String(posts[i].id)); });
    const conta = box.querySelector('.mt357c-conta');
    if(conta) conta.textContent = visiveis.size + ' de ' + cards.length +
      (cards.length === 1 ? ' publicação carregada' : ' publicações carregadas') +
      ((filtro !== 'todos' || busca) ? ' · filtro e busca só no que já carregou' : '');
    const contagens = MT357C.contagensFiltro(posts, ctx);
    box.querySelectorAll('.mt357c-chip').forEach(chip => {
      const k = chip.dataset.filtro;
      chip.classList.toggle('on', k === filtro);
      chip.setAttribute('aria-pressed', String(k === filtro));
      const rotulo = { todos:'Todos', treinos:'Treinos', fotos:'Fotos', seguindo:'Seguindo' }[k];
      chip.textContent = rotulo + ' · ' + (contagens[k] || 0);
    });
    // silenciados ocultos: linha discreta com saída (ver / gerenciar)
    const sil = silenciadosMapa();
    const ocultosSil = mostrarSilenciados ? 0 : posts.filter(p =>
      p.autor && sil[String(p.autor)] && String(p.autor) !== uidAtual()).length;
    const linhaSil = box.querySelector('.mt357c-sil-linha');
    if(linhaSil){
      if(ocultosSil || mostrarSilenciados){
        linhaSil.hidden = false;
        linhaSil.innerHTML = '<span>' + (mostrarSilenciados
          ? 'Mostrando também quem você silenciou neste aparelho.'
          : ocultosSil + (ocultosSil === 1 ? ' publicação de pessoa silenciada oculta' :
              ' publicações de pessoas silenciadas ocultas') + ' neste aparelho.') + '</span>' +
          '<button type="button" class="mt357c-link" onclick="soc357AlternarSilenciados()">' +
          (mostrarSilenciados ? 'Ocultar de novo' : 'Ver mesmo assim') + '</button>';
      } else linhaSil.hidden = true;
    }
    let sem = box.querySelector('.mt357c-sem');
    if(!visiveis.size && cards.length){
      if(!sem){
        sem = document.createElement('div');
        sem.className = 'card soc-vazio mt357c-sem';
        feed.after(sem);
      }
      const temMais = !!box.querySelector('#soc-mais');
      sem.innerHTML = '<b>Nada neste filtro</b><p>' +
        (busca ? 'Nenhuma publicação carregada combina com “' + esc(busca) + '”. A busca olha só o que já carregou (nome, @, título e legenda).'
               : 'Nenhuma publicação carregada entra neste filtro.') +
        (temMais ? ' Carregar mais pode trazer outras.' : '') + '</p>' +
        '<div class="mt357c-vazio-ac">' +
        '<button type="button" class="btn btn-primary btn-block" onclick="soc357LimparFiltro()">Limpar filtro e busca</button>' +
        (temMais ? '<button type="button" class="btn btn-ghost btn-block" onclick="soc357CarregarMais()">Carregar mais publicações</button>' : '') +
        '</div>';
      sem.hidden = false;
    } else if(sem) sem.hidden = true;
  }
  function melhorarFeed(){
    confereConta();
    const box = $id('com-corpo'); if(!box) return;
    corrigirTextosPrivacidade(box);
    if(!MTC.perfil || !box.querySelector('.soc-comp')) return;   // só na aba Feed
    const vazio = box.querySelector('.soc-vazio');
    if(vazio && /Nada por aqui ainda/.test(vazio.textContent) && !vazio.querySelector('.mt357c-vazio-ac')){
      const ac = document.createElement('div');
      ac.className = 'mt357c-vazio-ac';
      ac.innerHTML =
        '<button type="button" class="btn btn-primary btn-block" onclick="socUiPublicarLivre()">Publicação livre (foto e/ou texto)</button>' +
        '<button type="button" class="btn btn-ghost btn-block" onclick="socUiEscolherAtividade()">Compartilhar um treino</button>' +
        '<button type="button" class="btn btn-ghost btn-block" onclick="soc357IrPessoas()">Encontrar pessoas pelo @</button>' +
        '<p class="soc-p" style="margin:2px 0 0">' + esc(MT357C.quemVe(!!MTC.perfil.privado)) + '.</p>';
      vazio.appendChild(ac);
    }
    const feed = box.querySelector('#soc-feed');
    if(!feed) return;
    if(!box.querySelector('.mt357c-barra')){
      const barra = document.createElement('div');
      barra.className = 'mt357c-barra';
      barra.innerHTML =
        '<div class="mt357c-chips" role="group" aria-label="Filtrar o feed">' +
        MT357C.FILTROS.map(k => '<button type="button" class="mt357c-chip" data-filtro="' + k +
          '" aria-pressed="false"></button>').join('') + '</div>' +
        '<label class="mt357c-busca"><input type="search" class="mt357c-busca-in" ' +
        'placeholder="Buscar no que já carregou (nome, @, legenda)" aria-label="Buscar nas publicações já carregadas" ' +
        'autocapitalize="none" spellcheck="false"></label>' +
        '<p class="mt357c-conta" aria-live="polite"></p>' +
        '<p class="mt357c-sil-linha" hidden></p>';
      feed.before(barra);
      barra.querySelectorAll('.mt357c-chip').forEach(chip => {
        chip.addEventListener('click', () => { filtro = chip.dataset.filtro; aplicarFiltro(); });
      });
      const entrada = barra.querySelector('.mt357c-busca-in');
      entrada.value = busca;
      entrada.addEventListener('input', () => { busca = entrada.value; aplicarFiltro(); });
    }
    melhorarCartoes(box);
    aplicarFiltro();
  }

  // ---------- opções de pessoa (cartão, comentário, perfil) ----------
  function folhaOpcoes(titulo, subtitulo, acoes, nota){
    const mi = $id('modal-inner'), mb = $id('modal-back');
    if(!mi || !mb) return;
    mi.innerHTML = '<div class="soc-modal"><h3>' + esc(titulo) + '</h3>' +
      (subtitulo ? '<p class="soc-p" style="margin:0">' + esc(subtitulo) + '</p>' : '') +
      '<div class="mt357c-folha-ac"></div>' +
      (nota ? '<p class="soc-p" style="margin-top:10px">' + esc(nota) + '</p>' : '') +
      '<button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button></div>';
    const caixa = mi.querySelector('.mt357c-folha-ac');
    (acoes || []).forEach(a => {
      const bt = document.createElement('button');
      bt.type = 'button';
      bt.className = 'btn btn-ghost btn-block' + (a.perigo ? ' mt357c-perigo' : '');
      bt.textContent = a.rotulo;
      bt.addEventListener('click', a.fazer);
      caixa.appendChild(bt);
    });
    mb.classList.add('on');
  }
  function esconderAutor(autor){
    document.querySelectorAll('.soc-post').forEach(card => {
      if(autorDoCartao(card) === String(autor)) card.hidden = true;
    });
    aplicarFiltro();
  }
  function alternarSilenciar(autor, nome){
    const r = MT357C.alternarSilenciado(silenciadosMapa(), autor, nome);
    gravarSilenciados(r.mapa);
    if(typeof toast === 'function') toast(r.silenciado
      ? 'Silenciado neste aparelho. Dá para desfazer em Privacidade e comunidade.'
      : 'Silêncio desfeito neste aparelho.');
    return r.silenciado;
  }
  function confirmarBloquear(autor, nome){
    const msg = 'Bloquear ' + (nome || 'esta pessoa') + '? Ela deixa de te seguir, não vê mais suas publicações para seguidores e não consegue pedir para seguir de novo. Você pode desbloquear em Configurações › Privacidade e comunidade.';
    const fazer = async () => {
      try{ await socBloquear(autor); esconderAutor(autor);
        if(typeof toast === 'function') toast('Pessoa bloqueada');
      }catch(e){ if(typeof toast === 'function') toast(erroTxt(e)); }
    };
    if(typeof appConfirm === 'function')
      appConfirm(msg, fazer, { title:'Bloquear', okLabel:'Bloquear' });
    else fazer();
  }
  function apagarModeracao(pid){
    const fazer = async () => {
      try{
        await socApagarPost(pid);
        postsCache.delete(String(pid));
        document.querySelectorAll('.soc-post[data-id="' + CSS.escape(String(pid)) + '"]')
          .forEach(card => card.remove());
        aplicarFiltro();
        if(typeof toast === 'function') toast('Publicação apagada (moderação)');
      }catch(e){ if(typeof toast === 'function') toast(erroTxt(e)); }
    };
    if(typeof appConfirm === 'function')
      appConfirm('Apagar esta publicação da comunidade? Ela sai para todo mundo, com foto e comentários. O treino da pessoa continua no histórico dela.',
        fazer, { title:'Moderação', okLabel:'Apagar', danger:true });
    else fazer();
  }
  function botoesPessoa(autor, nome, op){
    op = op || {};
    const silenciado = !!silenciadosMapa()[String(autor)];
    const acoes = MT357C.opcoesPessoa({ meu:autor === uidAtual(), admin:ehAdmin(),
      post:!!op.post, comentario:!!op.comentario });
    const out = [];
    acoes.forEach(a => {
      if(a === 'ver-perfil' && !op.semPerfil)
        out.push({ rotulo:'Ver perfil', fazer:() => socAbrirPerfil(autor) });
      if(a === 'silenciar')
        out.push({ rotulo:silenciado ? 'Desilenciar neste aparelho' : 'Silenciar neste aparelho',
          fazer:() => {
            alternarSilenciar(autor, nome);
            if(op.comentario && op.post){ try{ socUiComentarios(op.post); }catch(e){} }
            else { try{ closeModal(); }catch(e){} aplicarFiltro(); }
          } });
      if(a === 'silenciar' && op.post && typeof soc32Denuncias === 'function' && soc32Denuncias()){   // RC 36.32: desligada até o dono ativar
        const c = op.comentario ? (comCache.get(String(op.post)) || []).find(x => String(x.id) === String(op.comentario)) : null, q = c || postsCache.get(String(op.post)) || {};
        out.push({ rotulo:'Denunciar', fazer:() => soc32Denunciar({ autor, nome, post:String(op.post), com:op.comentario ? String(op.comentario) : '', copia:q.texto || q.legenda || q.titulo || '' }) });
      }
      if(a === 'bloquear')
        out.push({ rotulo:'Bloquear', perigo:true,
          fazer:() => confirmarBloquear(autor, nome) });
      if(a === 'apagar-moderacao')
        out.push({ rotulo:'Apagar publicação (moderação)', perigo:true,
          fazer:() => apagarModeracao(op.post) });
      if(a === 'apagar-e-bloquear')
        out.push({ rotulo:'Apagar e bloquear autor (moderação)', perigo:true,
          fazer:() => soc357ApagarEBloquear(op.post, autor, nome) });
      if(a === 'apagar-comentario-moderacao')
        out.push({ rotulo:'Apagar comentário (moderação)', perigo:true,
          fazer:() => socUiApagarCom(op.post, op.comentario) });
    });
    return out;
  }
  function soc357OpcoesPost(pid){
    confereConta();
    const card = document.querySelector('.soc-post[data-id="' + CSS.escape(String(pid)) + '"]');
    const p = postsCache.get(String(pid)) || (card ? postDoCartao(card) : null);
    if(!p || !p.autor || p.autor === uidAtual()) return;
    folhaOpcoes(p.nome || 'Publicação', p.usuario ? '@' + p.usuario : '',
      botoesPessoa(p.autor, p.nome, { post:String(pid) }),
      'Silenciar vale só neste aparelho e a pessoa não é avisada. Bloquear vale na comunidade inteira.');
  }
  function soc357OpcoesComentario(pid, cid){
    confereConta();
    const lista = comCache.get(String(pid)) || [];
    const c = lista.find(x => String(x.id) === String(cid));
    const el = $id('soc-com-' + cid);
    const av = el ? el.querySelector('.soc-av[data-av]') : null;
    const autor = c ? c.autor : (av ? av.dataset.av : '');
    const nome = c ? c.nome : '';
    if(!autor || autor === uidAtual()) return;
    folhaOpcoes(nome || 'Comentário', c && c.usuario ? '@' + c.usuario : '',
      botoesPessoa(autor, nome, { post:String(pid), comentario:String(cid) }),
      'Silenciar vale só neste aparelho e a pessoa não é avisada. Bloquear vale na comunidade inteira.');
  }
  function soc357Silenciar(autor, nome){
    alternarSilenciar(autor, nome);
    try{ closeModal(); }catch(e){}
    aplicarFiltro();
  }
  function soc357Bloquear(autor, nome){ confirmarBloquear(autor, nome); }
  function soc357ApagarEBloquear(pid, autor, nome){
    const fazer = async () => {
      try{
        await socApagarPost(pid);
        await socBloquear(autor);
        postsCache.delete(String(pid));
        esconderAutor(autor);
        try{ closeModal(); }catch(e){}
        if(typeof toast === 'function') toast('Publicação apagada e autor bloqueado');
      }catch(e){ if(typeof toast === 'function') toast(erroTxt(e)); }
    };
    if(typeof appConfirm === 'function')
      appConfirm('Apagar esta publicação e bloquear ' + (nome || 'o autor') + '? A publicação sai da comunidade e a pessoa não consegue mais te seguir nem ver suas publicações para seguidores.',
        fazer, { title:'Moderação', okLabel:'Apagar e bloquear' });
    else fazer();
  }
  function soc357AlternarSilenciados(){ mostrarSilenciados = !mostrarSilenciados; aplicarFiltro(); }
  function soc357LimparFiltro(){
    filtro = 'todos'; busca = '';
    const entrada = document.querySelector('.mt357c-busca-in');
    if(entrada) entrada.value = '';
    aplicarFiltro();
  }
  function soc357CarregarMais(){
    const bt = $id('soc-mais'); if(bt) bt.click();
  }
  function soc357IrPessoas(){
    try{ _socAba = 'pessoas'; }catch(e){}
    try{ socRender(); }catch(e){}
  }
  function soc357Desilenciar(autor){
    const mapa = silenciadosMapa(); delete mapa[String(autor)];
    gravarSilenciados(mapa);
    if(typeof toast === 'function') toast('Silêncio desfeito neste aparelho.');
    try{ cfgSocial(); }catch(e){}
    aplicarFiltro();
  }
  function soc357ApagarRascunhos(){
    apagarTodosRascunhos();
    if(typeof toast === 'function') toast('Rascunhos apagados deste aparelho.');
    try{ cfgSocial(); }catch(e){}
  }

  // ---------- composers: rascunho, contador, quem vê, trocar foto ----------
  function notaRascunho(ancora, tipo, extra, aoDescartar){
    if(!ancora || ancora.parentElement.querySelector('.mt357c-rasc')) return;
    const p = document.createElement('p');
    p.className = 'mt357c-rasc';
    p.innerHTML = '<span>Rascunho guardado neste aparelho — sair e voltar não apaga.</span>' +
      '<button type="button" class="mt357c-link">Descartar rascunho</button>';
    p.querySelector('button').addEventListener('click', () => {
      apagarRascunho(tipo, extra); p.remove(); if(aoDescartar) aoDescartar();
    });
    ancora.after(p);
  }
  function ligarContador(textarea, max){
    if(!textarea || textarea.dataset.mt357cContador) return;
    textarea.dataset.mt357cContador = '1';
    const p = document.createElement('p');
    p.className = 'mt357c-contador'; p.setAttribute('aria-live', 'off');
    textarea.after(p);
    const atualiza = () => { p.textContent = textarea.value.length + ' / ' + max; };
    textarea.addEventListener('input', atualiza); atualiza();
  }
  function seloQuemVe(ancora){
    if(!ancora || !MTC.perfil) return;
    if(ancora.parentElement && ancora.parentElement.querySelector('.mt357c-quemve')) return;
    const s = document.createElement('span');
    s.className = 'mt357c-quemve';
    s.textContent = MT357C.quemVe(!!MTC.perfil.privado);
    ancora.after(s);
  }
  function melhorarPreviaFoto(){
    const prev = $id('soc-foto-prev'); if(!prev) return;
    const caixa = prev.querySelector('.soc-foto-prev');
    if(caixa && !prev.querySelector('.mt357c-foto-trocar')){
      const bt = document.createElement('button');
      bt.type = 'button'; bt.className = 'btn btn-ghost btn-block mt357c-foto-trocar';
      bt.textContent = 'Trocar a foto';
      bt.addEventListener('click', () => { try{ socUiFotoEscolher(); }catch(e){} });
      prev.appendChild(bt);
      const img = caixa.querySelector('img');
      if(img) img.alt = 'Foto escolhida para a publicação';
      const tirar = caixa.querySelector('button');
      if(tirar) tirar.setAttribute('aria-label', 'Tirar a foto da publicação');
    }
  }
  async function restaurarFotoRascunho(d, tipo){
    if(!d || !d.foto || window.__socFoto) return;
    let ligadas = true;
    try{ if(typeof socFotosLigadas === 'function') ligadas = await socFotosLigadas(); }catch(e){}
    if(!ligadas){
      // fotos desligadas no servidor: não restaura (publicar falharia inteiro)
      const atual = lerRascunho(tipo, '', 280);
      if(atual) gravarRascunho(tipo, '', Object.assign({}, atual, { foto:null }));
      return;
    }
    if(fotoMexida || !$id('soc-foto-prev')) return;   // mexeu na foto ou composer fechou
    window.__socFoto = d.foto;
    try{ socUiFotoOp(); }catch(e){}
    setTimeout(melhorarPreviaFoto, 60);
  }
  function ligarComposer(tipo, textareaId, max, extras){
    const ta = $id(textareaId); if(!ta) return;
    confereConta();
    const d = lerRascunho(tipo, '', max);
    if(d && !ta.value) ta.value = d.texto || '';
    if(d && extras) extras(d);
    const salva = () => {
      const dados = { texto:ta.value, foto:window.__socFoto || null };
      if(tipo === 'atividade'){
        const rota = $id('soc-rota'), corte = $id('soc-corte');
        dados.rota = !!(rota && rota.checked);
        dados.corte = corte ? +corte.value : 300;
      }
      gravarRascunho(tipo, '', dados);
    };
    if(!ta.dataset.mt357cRasc){
      ta.dataset.mt357cRasc = '1';
      ta.addEventListener('input', salva);
      ['soc-rota', 'soc-corte'].forEach(id => {
        const el = $id(id); if(el) el.addEventListener('change', salva);
      });
    }
    ligarContador(ta, max);
    if(d && (d.texto || d.foto)) notaRascunho(ta, tipo, '', () => {
      ta.value = ''; window.__socFoto = null;
      try{ if(typeof _socUiFotoPrev === 'function') _socUiFotoPrev(); }catch(e){}
      ta.dispatchEvent(new Event('input'));
      apagarRascunho(tipo, '');
    });
    if(d) restaurarFotoRascunho(d, tipo);
    setTimeout(melhorarPreviaFoto, 60);
  }
  function melhorarComposerLivre(){
    const ta = $id('soc-livre-txt'); if(!ta) return;
    fotoMexida = false;
    const intro = document.querySelector('#modal-inner .soc-modal .soc-p');
    seloQuemVe(intro || ta);
    ligarComposer('livre', 'soc-livre-txt', 280, null);
  }
  function melhorarComposerAtividade(){
    const ta = $id('soc-leg'); if(!ta) return;
    fotoMexida = false;
    const intro = document.querySelector('#modal-inner .soc-modal .soc-p');
    seloQuemVe(intro || ta);
    ligarComposer('atividade', 'soc-leg', 280, d => {
      const rota = $id('soc-rota'), corte = $id('soc-corte');
      if(rota && d.rota && !rota.disabled) rota.checked = true;
      if(corte && d.corte) corte.value = String(d.corte);
      try{ socUiRotaOp(); }catch(e){}
      // socUiRotaOp desmarca rota sem GPS; se desmarcou, o rascunho acompanha no próximo input
    });
  }
  function salvarRascunhoComposerAtual(){
    fotoMexida = true;
    const tipo = $id('soc-livre-txt') ? 'livre' : ($id('soc-leg') ? 'atividade' : null);
    if(tipo){
      const ta = $id(tipo === 'livre' ? 'soc-livre-txt' : 'soc-leg');
      gravarRascunho(tipo, '', { texto:ta ? ta.value : '', foto:window.__socFoto || null });
      if(ta && (ta.value || window.__socFoto)) notaRascunho(ta, tipo, '', () => {
        ta.value = ''; window.__socFoto = null;
        try{ if(typeof _socUiFotoPrev === 'function') _socUiFotoPrev(); }catch(e){}
        apagarRascunho(tipo, '');
      });
    }
    setTimeout(melhorarPreviaFoto, 60);
  }

  // ---------- comentários: total, @, selo autor, respostas agrupadas, rascunho ----------
  function melhorarComentarios(pid, destacar){
    confereConta();
    const modal = document.querySelector('#modal-inner .soc-modal');
    if(!modal) return;
    const caixa = modal.querySelector('.soc-coms');
    const lista = comCache.get(String(pid)) || [];
    const resumo = MT357C.resumoComentarios(lista);
    const titulo = modal.querySelector('h3');
    if(titulo && caixa){
      const total = lista.length ? resumo.total : caixa.querySelectorAll('.soc-com').length;
      titulo.textContent = 'Comentários' + (total ? ' · ' + total + (resumo.teto ? '+' : '') : '');
      if(resumo.teto && !modal.querySelector('.mt357c-teto')){
        const nota = document.createElement('p');
        nota.className = 'soc-p mt357c-teto';
        nota.textContent = 'Mostrando os 100 primeiros (limite da leitura).';
        titulo.after(nota);
      }
    }
    const post = postsCache.get(String(pid));
    const sil = silenciadosMapa();
    const porId = {};
    lista.forEach(c => { porId[String(c.id)] = c; });
    modal.querySelectorAll('.soc-com').forEach(el => {
      const cid = String(el.id || '').replace(/^soc-com-/, '');
      const c = porId[cid];
      const av = el.querySelector('.soc-av[data-av]');
      const autor = c ? c.autor : (av ? av.dataset.av : '');
      const corpo = el.querySelector(':scope > div');
      if(corpo && c && c.usuario && !corpo.querySelector('.mt357c-com-usuario')){
        const nomeEl = corpo.querySelector('b');
        if(nomeEl){
          const u = document.createElement('span');
          u.className = 'mt357c-com-usuario'; u.textContent = ' @' + c.usuario;
          nomeEl.after(u);
        }
      }
      if(corpo && post && autor && autor === post.autor && !corpo.querySelector('.mt357c-selo-autor')){
        const nomeEl = corpo.querySelector('b');
        if(nomeEl){
          const selo = document.createElement('span');
          selo.className = 'mt357c-selo-autor'; selo.textContent = 'autor';
          selo.title = 'Autor da publicação';
          nomeEl.after(selo);
        }
      }
      if(autor && autor !== uidAtual() && !el.querySelector('.mt357c-opcoes')){
        const bt = document.createElement('button');
        bt.type = 'button'; bt.className = 'soc-ib mt357c-opcoes';
        bt.setAttribute('aria-label', 'Opções deste comentário');
        bt.textContent = '•••';
        bt.addEventListener('click', () => soc357OpcoesComentario(String(pid), cid));
        el.appendChild(bt);
      }
      // silenciado neste aparelho: texto recolhido, com Mostrar (nada some de verdade)
      if(corpo && autor && sil[String(autor)] && autor !== uidAtual() &&
         !corpo.querySelector('.mt357c-com-sil')){
        const texto = corpo.querySelector('p');
        const acoes = corpo.querySelector('.soc-com-ac');
        if(texto) texto.hidden = true;
        if(acoes) acoes.hidden = true;
        const linha = document.createElement('p');
        linha.className = 'mt357c-com-sil';
        linha.innerHTML = 'Comentário de pessoa silenciada neste aparelho. ' +
          '<button type="button" class="mt357c-link">Mostrar</button>';
        linha.querySelector('button').addEventListener('click', () => {
          if(texto) texto.hidden = false;
          if(acoes) acoes.hidden = false;
          linha.remove();
        });
        corpo.appendChild(linha);
      }
    });
    // respostas agrupadas: raízes seguidas das suas respostas (estrutura da RC31)
    if(caixa){
      const filhos = [...caixa.children].filter(el => el.classList && el.classList.contains('soc-com'));
      let raiz = null, respostas = [];
      const fechaGrupo = () => {
        if(!raiz || !respostas.length) return;
        const grupo = respostas.slice();   // fecha sobre a lista deste grupo, nao a variavel
        const raizId = String(raiz.id || '').replace(/^soc-com-/, '');
        const acoes = raiz.querySelector('.soc-com-ac');
        if(acoes && !acoes.querySelector('.mt357c-resp-total')){
          const rot = document.createElement('span');
          rot.className = 'mt357c-resp-total';
          rot.textContent = grupo.length + (grupo.length === 1 ? ' resposta' : ' respostas');
          acoes.appendChild(rot);
        }
        const destacarOculto = destacar && grupo.some(r =>
          String(r.id || '').replace(/^soc-com-/, '') === String(destacar));
        const expandido = respExpandido.has(raizId) || destacarOculto;
        const vis = MT357C.respostasVisiveis(grupo.length, expandido, 2);
        grupo.forEach((r, i) => { r.hidden = i >= vis.mostrar; });
        if(vis.ocultas && !caixa.querySelector('[data-mt357c-mais="' + CSS.escape(raizId) + '"]')){
          const bt = document.createElement('button');
          bt.type = 'button'; bt.className = 'mt357c-link mt357c-mais-resp';
          bt.dataset.mt357cMais = raizId;
          bt.textContent = 'Ver mais ' + vis.ocultas + (vis.ocultas === 1 ? ' resposta' : ' respostas');
          bt.addEventListener('click', () => {
            respExpandido.add(raizId);
            grupo.forEach(r => { r.hidden = false; });
            bt.remove();
          });
          grupo[vis.mostrar - 1].after(bt);
        }
      };
      filhos.forEach(el => {
        if(el.classList.contains('soc-resp')) respostas.push(el);
        else { fechaGrupo(); raiz = el; respostas = []; }
      });
      fechaGrupo();
    }
    // rascunho do comentário/resposta desta publicação
    const ta = $id('soc-c');
    if(ta){
      paiAtual = null;
      if(envioComentario && envioComentario.pid === String(pid)){
        const chegou = lista.some(c => c.autor === uidAtual() &&
          String(c.texto || '').trim() === envioComentario.texto &&
          (+c.em || 0) >= envioComentario.em - 10000);
        if(chegou){ apagarRascunho('comentario', String(pid)); envioComentario = null; }
      }
      const d = lerRascunho('comentario', String(pid), 300);
      if(d && !ta.value) ta.value = d.texto || '';
      if(d && d.parentId && $id('soc-com-' + d.parentId) &&
         typeof socUiResponder === 'function'){
        try{ socUiResponder(pid, d.parentId, d.parentNome || ''); }catch(e){}
      }
      const salva = () => gravarRascunho('comentario', String(pid), {
        texto:ta.value,
        parentId:paiAtual && String(paiAtual.pid) === String(pid) ? paiAtual.cid : '',
        parentNome:paiAtual && String(paiAtual.pid) === String(pid) ? paiAtual.nome : '' });
      if(!ta.dataset.mt357cRasc){
        ta.dataset.mt357cRasc = '1';
        ta.addEventListener('input', salva);
      }
      ligarContador(ta, 300);
      if(d && d.texto) notaRascunho(ta, 'comentario', String(pid), () => {
        ta.value = ''; ta.dispatchEvent(new Event('input'));
        apagarRascunho('comentario', String(pid));
      });
    }
  }

  // ---------- notificações agrupadas na tela ----------
  function melhorarNotificacoes(){
    confereConta();
    const caixa = document.querySelector('#modal-inner .soc-notifs');
    if(!caixa) return;
    const itens = [...caixa.querySelectorAll(':scope > .soc-notif')];
    if(!itens.length) return;
    // Agrupa a partir do que ja esta na tela (id/post/comentario do onclick e o
    // texto), sem reler a caixa de notificacoes: a lista interna da RC31 nao
    // passa pelo wrap de soc31Notificacoes, e reler custaria ate 50 leituras.
    const daTela = itens.map((el, i) => {
      if(el.dataset.mt357cDados){
        try{ return JSON.parse(el.dataset.mt357cDados); }catch(e){}
      }
      const m = String(el.getAttribute('onclick') || '')
        .match(/socUiAbrirNotif\('([^']*)','([^']*)','([^']*)'\)/);
      const texto = (el.querySelector('b') || {}).textContent || '';
      const curtida = texto.match(/^(.+?) curtiu (sua publicação|seu comentário)$/);
      const dado = { id:m ? m[1] : 'item' + i, post:m ? m[2] : '', com:m ? m[3] : '',
        tipo:curtida ? (curtida[2] === 'seu comentário' ? 'curtida-comentario' : 'curtida')
                     : 'outra',
        deNome:curtida ? curtida[1] : '', emMs:-i,
        lida:!el.classList.contains('nova') };
      el.dataset.mt357cDados = JSON.stringify(dado);
      return dado;
    });
    const grupos = MT357C.agruparNotificacoes(daTela);
    const indicePorId = {};
    daTela.forEach((n, i) => { indicePorId[String(n.id)] = i; });
    let agrupou = false;
    grupos.forEach(g => {
      if(g.itens.length <= 1) return;
      agrupou = true;
      const idx = g.itens.map(n => indicePorId[String(n.id)]).filter(i => i != null)
        .sort((a, b) => a - b);
      const primeiro = itens[idx[0]];
      const titulo = primeiro.querySelector('b');
      if(titulo && g.rotulo && !primeiro.dataset.mt357cGrupo){
        primeiro.dataset.mt357cGrupo = '1';
        titulo.textContent = g.rotulo;
        const qtd = document.createElement('span');
        qtd.className = 'mt357c-notif-qtd';
        qtd.textContent = String(g.itens.length);
        qtd.title = g.itens.length + ' curtidas agrupadas';
        titulo.appendChild(qtd);
        if(g.naoLidas && !primeiro.classList.contains('nova')){
          primeiro.classList.add('nova');
          if(!primeiro.querySelector('.soc-notif-ponto')){
            const ponto = document.createElement('i');
            ponto.className = 'soc-notif-ponto';
            ponto.setAttribute('aria-label', 'não lida');
            primeiro.appendChild(ponto);
          }
        }
      }
      const expandido = notifExpandido.has(g.chave);
      idx.slice(1).forEach(i => { itens[i].hidden = !expandido; });
      if(!caixa.querySelector('[data-mt357c-notif="' + CSS.escape(g.chave) + '"]')){
        const bt = document.createElement('button');
        bt.type = 'button'; bt.className = 'mt357c-link mt357c-notif-mais';
        bt.dataset.mt357cNotif = g.chave;
        bt.textContent = expandido ? 'Ocultar curtidas agrupadas'
          : 'Ver as ' + g.itens.length + ' curtidas';
        bt.addEventListener('click', () => {
          if(notifExpandido.has(g.chave)) notifExpandido.delete(g.chave);
          else notifExpandido.add(g.chave);
          melhorarNotificacoes();
          bt.textContent = notifExpandido.has(g.chave)
            ? 'Ocultar curtidas agrupadas' : 'Ver as ' + g.itens.length + ' curtidas';
        });
        primeiro.after(bt);
      }
    });
    if(agrupou){
      const modal = caixa.closest('.soc-modal');
      if(modal && !modal.querySelector('.mt357c-notif-nota')){
        const nota = document.createElement('p');
        nota.className = 'soc-p mt357c-notif-nota';
        nota.textContent = 'Curtidas na mesma publicação vêm agrupadas. Toque no grupo para abrir a publicação.';
        caixa.before(nota);
      }
    }
  }

  // ---------- perfil de outra pessoa: silenciar + quem vê ----------
  function melhorarPerfil(alvo){
    confereConta();
    const modal = document.querySelector('#modal-inner .soc-modal');
    if(!modal || !alvo || String(alvo) === uidAtual()) return;
    melhorarCartoes(modal);
    const rodape = modal.querySelector('.soc-rodape');
    if(rodape && !rodape.querySelector('.mt357c-sil-perfil')){
      const nomeEl = modal.querySelector('.soc-pf h3');
      const nome = nomeEl ? nomeEl.textContent : '';
      const silenciado = !!silenciadosMapa()[String(alvo)];
      const bt = document.createElement('button');
      bt.type = 'button'; bt.className = 'btn btn-ghost mt357c-sil-perfil';
      bt.textContent = silenciado ? 'Desilenciar' : 'Silenciar neste aparelho';
      bt.addEventListener('click', () => {
        alternarSilenciar(alvo, nome);
        bt.textContent = silenciadosMapa()[String(alvo)]
          ? 'Desilenciar' : 'Silenciar neste aparelho';
        aplicarFiltro();
      });
      rodape.prepend(bt);
    }
    if(!modal.querySelector('.mt357c-perfil-priv')){
      const privado = !!modal.querySelector('.soc-pf .soc-priv');
      const nota = document.createElement('p');
      nota.className = 'soc-p mt357c-perfil-priv';
      nota.textContent = privado
        ? 'Perfil privado: as publicações aparecem só para seguidores aprovados e somem em 48 horas.'
        : 'Perfil público: qualquer pessoa do app pode ver as publicações públicas, que somem em 48 horas.';
      const cab = modal.querySelector('.soc-pf');
      if(cab) cab.after(nota);
    }
  }

  // ---------- Privacidade e comunidade: resumo, silenciados, rascunhos ----------
  function melhorarCfgSocial(){
    confereConta();
    const box = $id('cfg-social'); if(!box) return;
    corrigirTextosPrivacidade(box);
    if(!MTC.perfil || box.querySelector('.mt357c-priv')) return;
    const sil = MT357C.listaSilenciados(silenciadosMapa());
    const rasc = contarRascunhos();
    const div = document.createElement('div');
    div.className = 'mt357c-priv';
    div.innerHTML = '<h4>Quem vê o quê</h4><ul>' +
      '<li>' + esc(MT357C.quemVe(!!MTC.perfil.privado)) + '.</li>' +
      '<li>Vai só o que você escolher: resumo da atividade, texto e foto opcional. Peso, medidas, cargas e metas nunca saem do aparelho.</li>' +
      '<li>Bloquear vale na comunidade inteira. Silenciar vale só neste aparelho e a pessoa não é avisada.</li>' +
      '<li>Rascunhos ficam só neste aparelho, nesta sessão, até você publicar ou descartar.</li></ul>' +
      (sil.length
        ? '<h4 style="margin-top:12px">Silenciados neste aparelho · ' + sil.length + '</h4>' +
          sil.map(x => '<div class="soc-pessoa"><span class="soc-autor"><span><b>' +
            esc(x.nome || 'Pessoa silenciada') + '</b></span></span>' +
            '<button type="button" class="btn btn-ghost soc-pq mt357c-desil" data-autor="' +
            esc(x.autor) + '">Desilenciar</button></div>').join('')
        : '<p class="soc-p" style="margin-top:10px">Ninguém silenciado neste aparelho. Dá para silenciar pelas opções (•••) de uma publicação ou comentário.</p>') +
      (rasc
        ? '<button type="button" class="btn btn-ghost btn-block" style="margin-top:10px" ' +
          'onclick="soc357ApagarRascunhos()">Apagar rascunhos deste aparelho (' + rasc + ')</button>'
        : '');
    div.querySelectorAll('.mt357c-desil').forEach(bt =>
      bt.addEventListener('click', () => soc357Desilenciar(bt.dataset.autor)));
    const perigo = box.querySelector('.list-row.danger');
    if(perigo) box.insertBefore(div, perigo); else box.appendChild(div);
  }

  // ---------- ligações: wraps (retorno) + ganchos (depois da tela) ----------
  function embrulha(nome, fabrica){
    if(typeof window[nome] !== 'function') return;
    const original = window[nome];
    const novo = fabrica(original);
    window[nome] = novo;   // função declarada no script clássico: window e ligação são o mesmo
  }
  embrulha('socFeed', orig => async function(){
    confereConta();
    const r = await orig.apply(this, arguments);
    guardaPosts(r);
    return r;
  });
  embrulha('socVerPerfil', orig => async function(){
    confereConta();
    const r = await orig.apply(this, arguments);
    if(r && r.posts) guardaPosts(r.posts);
    return r;
  });
  embrulha('socComentarios', orig => async function(pid){
    confereConta();
    const r = await orig.apply(this, arguments);
    comCache.set(String(pid), Array.isArray(r) ? r.slice() : []);
    return r;
  });
  embrulha('soc31Notificacoes', orig => async function(){
    confereConta();
    const r = await orig.apply(this, arguments);
    notifCache = MT357C.dedupeNotificacoes(Array.isArray(r) ? r : []);
    return notifCache;
  });
  embrulha('socUiResponder', orig => function(pid, cid, nome){
    paiAtual = { pid:String(pid), cid:String(cid), nome:String(nome || '') };
    const r = orig.apply(this, arguments);
    const ta = $id('soc-c');
    if(ta) gravarRascunho('comentario', String(pid), {
      texto:ta.value, parentId:String(cid), parentNome:String(nome || '') });
    return r;
  });
  embrulha('socUiCancelarResp', orig => function(){
    const pid = paiAtual ? paiAtual.pid : null;
    paiAtual = null;
    const r = orig.apply(this, arguments);
    const ta = $id('soc-c');
    if(ta && pid) gravarRascunho('comentario', pid, { texto:ta.value });
    return r;
  });
  // publicar com sucesso fecha o modal: aí o rascunho cumpriu o papel e sai.
  // Se o modal continua aberto (erro/espera), o rascunho fica.
  embrulha('socUiPublicarLivreEnviar', orig => async function(){
    const r = await orig.apply(this, arguments);
    const mb = $id('modal-back');
    if(mb && !mb.classList.contains('on')) apagarRascunho('livre', '');
    return r;
  });
  embrulha('socUiPublicar', orig => async function(){
    const r = await orig.apply(this, arguments);
    const mb = $id('modal-back');
    if(mb && !mb.classList.contains('on')) apagarRascunho('atividade', '');
    return r;
  });
  embrulha('socUiComentar31', orig => async function(pid){
    const antes = $id('soc-c') ? $id('soc-c').value.trim() : '';
    if(antes) envioComentario = { pid:String(pid), texto:antes, em:Date.now() };
    const r = await orig.apply(this, arguments);
    // Se nao chegou na lista (erro/espera), o rascunho fica; melhorarComentarios
    // apaga quando o comentario enviado aparece na lista recarregada.
    const envio = envioComentario;
    setTimeout(() => { if(envioComentario === envio) envioComentario = null; }, 6000);
    return r;
  });
  embrulha('socApagarTudo', orig => async function(){
    const r = await orig.apply(this, arguments);
    apagarTodosRascunhos();
    try{ localStorage.removeItem(chaveSil()); }catch(e){}
    postsCache.clear(); comCache.clear(); notifCache = [];
    return r;
  });

  if(typeof mtGancho === 'function'){
    mtGancho('socRender', { depois(){ melhorarFeed(); } });
    mtGancho('socUiMais', { depois(){ melhorarCartoes($id('com-corpo')); aplicarFiltro(); } });
    mtGancho('socUiPublicarLivre', { depois(){ melhorarComposerLivre(); } });
    mtGancho('socUiEscolherAtividade', { depois(){ melhorarComposerAtividade(); } });
    mtGancho('socUiFotoPronta', { depois(){ salvarRascunhoComposerAtual(); } });
    mtGancho('socUiFotoTirar', { depois(){ salvarRascunhoComposerAtual(); } });
    mtGancho('socUiComentarios', { depois(pid, destacar){ melhorarComentarios(pid, destacar); } });
    mtGancho('socUiNotificacoes', { depois(){ melhorarNotificacoes(); } });
    mtGancho('socAbrirPerfil', { depois(alvo){ melhorarPerfil(alvo); } });
    mtGancho('cfgSocial', { depois(){ melhorarCfgSocial(); } });
    mtGancho('doLogout', { antes(){ apagarTodosRascunhos(); } });
  }

  Object.assign(window, { soc357OpcoesPost, soc357OpcoesComentario, soc357Silenciar,
    soc357Bloquear, soc357ApagarEBloquear, soc357AlternarSilenciados,
    soc357LimparFiltro, soc357CarregarMais, soc357IrPessoas,
    soc357Desilenciar, soc357ApagarRascunhos });
})();
