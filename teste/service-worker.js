// ENDEREÇO DE TESTE: cache, banco e avisos separados do app publicado
{ const F = IDBFactory.prototype, ab = F.open; F.open = function(n, v){ return v === undefined ? ab.call(this, 'teste:' + n) : ab.call(this, 'teste:' + n, v); }; }
const meuCache = { match: async (r, o) => { for(const n of await caches.keys()) if(n.startsWith('mtteste')){ const x = await (await caches.open(n)).match(r, o); if(x) return x; } return undefined; } };
const APP_VERSION = '2027.2.6-dev.1';
const CACHE = 'mtteste-' + APP_VERSION;
// manifest.json entra aqui de propósito: é o arquivo que o Chrome consulta pra
// detectar mudança de ícone/nome e reemitir o app instalado. Em cache-first ele
// recebia a versão antiga e o ícone nunca atualizava sozinho.
const CRITICAL = ['./index.html', './teste.js', './app.js', './app-plus.js', './manifest.json']; // network-first
const STATIC = ['./icon.svg', './icon-512.png', './icon-192.png', './icon-aviso-96.png', './letras/archivo.woff2']; // cache-first
// Beta 49: o gerador de PDF entra no cache já na instalação (antes só depois do primeiro PDF feito com internet:
// quem nunca tinha gerado um PDF não conseguia gerar offline). Fica fora do addAll para não travar a instalação.
// abertura, prévias dos temas e carregamentos. As pinturas do Início entram no cache de imagens quando aparecem (parte rc3630-a).
const CENARIOS = ['morro-dia', 'morro-tarde', 'morro-noite', 'faixa-dia', 'faixa-tarde', 'faixa-noite'].map(n => `./cena/vale-${n}.webp`);
const OPCIONAIS = ['./jspdf.umd.min.js', './fit-parser.min.js', ...CENARIOS];
// Beta 49: rede lenta não segura a abertura do app. Se a rede não responde em 4 s e já existe cópia guardada,
// abre com a cópia; a resposta da rede, quando chegar, atualiza o cache para a próxima vez.
const REDE_TIMEOUT_MS = 4000;
// RC 36.26: ao voltar para o app, o Android pode ter encerrado a página por falta de memória; ela recarrega com a internet ainda
// "acordando". Esperar a rede deixava só a cor do fundo na tela por 4 a 8 s. Agora app.js e app-plus.js da MESMA versão saem do que está
// guardado (são os mesmos bytes) e a página espera a rede no máximo 0,7 s. Versão nova continua chegando pela atualização de sempre.
const REDE_PAGINA_MS = 700;
// RC 36.17: imagens dos exercícios e das medalhas ficam num cache próprio, que NÃO é apagado a cada versão
// (senão o aluno baixaria tudo de novo). Se alguma imagem mudar de desenho com o mesmo nome, troque o número.
const IMAGENS = 'mttesteimg-2';
const MAPA = ['m-frente','m-costas','f-frente','f-costas'].flatMap(k => ['./cena/corpo-' + k + '.webp','./cena/tinta-' + k + '.webp']);
// Copia também as imagens que a versão anterior guardava junto com o app.
async function preparaMapa(buscar){
  const c = await caches.open(IMAGENS);
  await Promise.all(MAPA.map(async caminho => {
    try{
      const existente = await c.match(caminho);
      if(existente && existente.ok && /^image\//i.test(existente.headers.get('content-type') || '')) return;
      const antiga = await meuCache.match(caminho);
      const imagem = r => r && r.ok && /^image\//i.test(r.headers.get('content-type') || '');
      const r = imagem(antiga) ? antiga : await buscar(new Request(caminho, {cache:'reload'}));
      if(imagem(r)) await c.put(caminho, r);
    }catch(e){} // rede indisponível: o app tenta novamente na reconexão
  }));
}
// 36.49 teste 2: os desenhos dos exercícios foram encaixados com os mesmos nomes. Troca só esses (uma vez); cartas, medalhas e cenas ficam.
const DESENHOS = './exercicios/encaixe-2';
const trocaDesenhos = () => caches.open(IMAGENS).then(c => c.match(DESENHOS).then(ja => ja ? undefined : c.keys()
  .then(ks => Promise.all(ks.filter(r => new URL(r.url).pathname.includes('/exercicios/')).map(r => c.delete(r))))
  .then(() => c.put(DESENHOS, new Response('ok'))))).catch(() => {});
// 36.61 teste 4: cinco cartas foram endireitadas com os mesmos nomes. Troca só essas (uma vez), junto com o movimento e o selo delas.
const CARTAS = './cartas/ajuste-1', CINCO = /\/cartas\/(?:[a-z]+\/)*(?:first_pr|cali_skill|early_bird|lift_50|week_goal)\.webp$/;
const trocaCartas = () => caches.open(IMAGENS).then(c => c.match(CARTAS).then(ja => ja ? undefined : c.keys()
  .then(ks => Promise.all(ks.filter(r => CINCO.test(new URL(r.url).pathname)).map(r => c.delete(r))))
  .then(() => c.put(CARTAS, new Response('ok'))))).catch(() => {});

// 2027.2.6: as paisagens antigas de corrida, caminhada e ciclismo deram lugar ao parque. Saem uma vez do aparelho, para não ocupar espaço à toa.
const PARQUE = './cena/parque-1', SAIU = /\/cena\/vale-(?:livro-(?:corrida|caminhada)|corrida|caminhada2?|ciclismo|uso-banco2)(?:-[a-z0-9-]+)?\.webp$/;
const tiraAntigas = () => caches.open(IMAGENS).then(c => c.match(PARQUE).then(ja => ja ? undefined : c.keys()
  .then(ks => Promise.all(ks.filter(r => SAIU.test(new URL(r.url).pathname)).map(r => c.delete(r))))
  .then(() => c.put(PARQUE, new Response('ok'))))).catch(() => {});
// Beta 33: a instalação baixa direto do servidor (cache:'reload'). Antes podia guardar o app.js
// antigo que ainda estava no cache HTTP do navegador (o GitHub Pages guarda por 10 min) e,
// sem internet, o app abria com arquivos de versões diferentes.
// Firebase (mesma versão do index.html): guardado já na instalação para o app abrir sem internet
// mesmo que a primeira visita tenha sido a única com conexão. Se falhar, não impede a instalação.
const FIREBASE = ['app', 'auth', 'firestore'].map(m => `https://www.gstatic.com/firebasejs/10.12.0/firebase-${m}-compat.js`);
self.addEventListener('install', (e) => {
  // RC 36.61 teste 2: só o essencial é obrigatório, e cada arquivo opcional tem 12 s. Antes, um deles lento segurava a instalação inteira.
  const fetch = (r) => { const a = new AbortController(), t = setTimeout(() => a.abort(), 12000); return self.fetch(r, { signal: a.signal }).finally(() => clearTimeout(t)); };
  e.waitUntil(preparaMapa(fetch).catch(() => {}));
  e.waitUntil(caches.open(CACHE).then(c => c.addAll([...CRITICAL, './'].map(u => new Request(u, { cache: 'reload' })))
    .then(() => Promise.all(STATIC.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => { if (guardavel(r)) return c.put(u, r); }).catch(() => {}))))
    .then(() => Promise.all(FIREBASE.map(async u => {
      // O endereço já inclui a versão. Preserve o SDK local mesmo se o CDN estiver fora.
      try{
        const anterior = await meuCache.match(u).catch(() => null);
        const r = anterior || await fetch(new Request(u, { mode:'no-cors' }));
        if(guardavel(r)) await c.put(u, r);
      }catch(e){}
    })))
    .then(() => Promise.all(OPCIONAIS.map(u => fetch(new Request(u, { cache: 'reload' })).then(r => { if (guardavel(r)) return c.put(u, r); }).catch(() => {}))))));
});

self.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys().then(keys => Promise.all(keys.filter(k => (k.startsWith('mtteste-') && k !== CACHE) || (k.startsWith('mttesteimg-') && k !== IMAGENS)).map(k => caches.delete(k))))
      .then(trocaDesenhos)
      .then(trocaCartas)
      .then(tiraAntigas)
      .then(() => self.clients.claim())
  );
});

self.addEventListener('message', (e) => {
  if (e.data === 'skipWaiting') self.skipWaiting();
});

// RC 32: toque na notificação local (fim do descanso / comunidade) abre o app na raiz.
// Notificação local é gerada pela página viva (showNotification) — não há push de servidor:
// com o app totalmente fechado, nenhum aviso novo é criado aqui.
// RC 35.1: ações da notificação do cronômetro. "abrir" foca/abre; "+30s" e "pular"
// falam com a página viva por postMessage, sem roubar o foco; sem página viva,
// abrem a raiz com uma intenção segura na URL (a página consome uma única vez e
// só se o descanso exato ainda estiver válido). A persistente não é fechada aqui:
// quem atualiza/fecha é a página, conforme o cronômetro anda.
self.addEventListener('notificationclick', (e) => {
  const dados = (e.notification && e.notification.data) || {};
  const acao = e.action || 'abrir';
  const persistente = dados.tipo === 'descanso-cronometro';
  if (!persistente) e.notification.close();
  const raiz = new URL('./', self.registration.scope).href;
  const clientesApp = () => self.clients.matchAll({ type: 'window', includeUncontrolled: true })
    .then((lista) => lista.filter((c) => {
      try {
        const u = new URL(c.url);
        return u.origin === self.location.origin && u.pathname.startsWith('/teste/') && !/^\/(?:recursos|conheca)(\/|$)/.test(u.pathname);
      } catch (err) { return false; }
    }));
  if ((acao === 'mais30' || acao === 'pular') && persistente) {
    e.waitUntil(clientesApp().then((lista) => {
      if (lista.length) {
        lista.forEach((c) => {
          try { c.postMessage({ type: 'mt351-descanso-acao', action: acao, fimEm: +dados.fimEm || 0 }); } catch (err) {}
        });
        return undefined;
      }
      const destino = new URL('./', self.registration.scope);
      destino.searchParams.set('mt351', acao);
      destino.searchParams.set('fim', String(+dados.fimEm || 0));
      return self.clients.openWindow(destino.href);
    }));
    return;
  }
  // RC 35.9: tocar na notificação abre o lugar certo (treino, comunidade
  // ou conquistas), não só a raiz. Destino vem em data.destino.
  const destino = ['treino', 'comunidade', 'conquistas', 'progresso', 'checkin', 'assistente', 'retomada', 'proposta'].includes(dados.destino)
    ? dados.destino : '';
  const urlDestino = destino
    ? (() => { const u = new URL('./', self.registration.scope);
        u.searchParams.set('mt359', destino); return u.href; })()
    : raiz;
  e.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((lista) => {
      for (const c of lista) {
        try {
          const u = new URL(c.url);
          if (u.origin !== self.location.origin || !u.pathname.startsWith('/teste/')) continue;
          // janela presa em /conheca não é o app: leva ao destino antes de focar
          if (/^\/(?:recursos|conheca)(\/|$)/.test(u.pathname)) return c.navigate(urlDestino).then((j) => (j || c).focus());
          if (destino) {
            try { c.postMessage({ type: 'mt359-abrir', destino }); } catch (err) {}
          }
          return c.focus();
        } catch (err) { /* cliente estranho: tenta o próximo */ }
      }
      return self.clients.openWindow(urlDestino);
    })
  );
});

// só guarda respostas boas: um 404/500 durante a publicação não pode virar a cópia offline.
// "opaque" = scripts do Firebase e fontes de outro domínio (o navegador não mostra o status): continuam
// sendo guardados, senão o app não abriria sem internet.
function guardavel(res) { return !!res && (res.ok || res.type === 'opaque'); }

self.addEventListener('fetch', (e) => {
  if (e.request.method !== 'GET') return;
  const url = new URL(e.request.url);
  // página de apresentação (metatreino.app/recursos): fica fora do cache do app — preços e textos mudam sem
  // depender de uma versão nova do app, e o app nunca é servido no lugar dela
  if (url.origin === self.location.origin && /^\/(?:recursos|conheca)(\/|$)/.test(url.pathname)) return;
  // só mexe em arquivos do próprio app e em scripts/fontes estáticas: NUNCA em Firestore/Auth (googleapis.com)
  const okHost = url.origin === self.location.origin || /(^|\.)gstatic\.com$/.test(url.hostname) || url.hostname === 'fonts.googleapis.com';
  if (!okHost) return;
  const path = url.pathname.replace(/^.*\//, './');
  const isCritical = CRITICAL.includes(path) || url.pathname === '/teste/' || url.pathname.endsWith('/index.html') || url.pathname.endsWith('/app.js') || url.pathname.endsWith('/app-plus.js') || url.pathname.endsWith('/manifest.json');

  if (isCritical) {
    if (url.searchParams.get('v') === APP_VERSION && /\/app(-plus)?\.js$/.test(url.pathname)) {
      e.respondWith(caches.open(CACHE).then(c => c.match(path)).then(r => r || fetch(e.request, { cache: 'no-cache' })).catch(() => fetch(e.request)));
      return;
    }
    // Network-first com revalidação forçada (GitHub Pages usa cache HTTP de 10min)
    // Beta 33: sem internet, procura também sem o "?v=..." — a instalação guarda "app.js" e a
    // página pede "app.js?v=2027.1-beta.N". Antes isso não batia e o app abria em branco offline
    // logo depois de uma atualização.
    const doCache = () => meuCache.match(e.request).then(r => r || meuCache.match(e.request, { ignoreSearch: true }))
      .then(r => r || (e.request.mode === 'navigate' ? meuCache.match('./index.html') : undefined));
    let gravacao;
    const rede = fetch(e.request, { cache: 'no-cache' }).then(res => {
      if(res.status === 404 || res.status >= 500) return doCache().then(r => r || res, () => res);
      if (guardavel(res)) { const clone = res.clone(); gravacao = caches.open(CACHE).then(c => c.put(e.request, clone)).catch(() => {}); }
      return res;
    });
    e.respondWith(new Promise(resolve => {
      let feito = false;
      const entrega = r => { if (!feito && r) { feito = true; resolve(r); } };
      // rede lenta: depois de 4 s, abre com a cópia guardada (se houver); senão continua esperando a rede
      const t = setTimeout(() => doCache().then(entrega).catch(() => {}), e.request.mode === 'navigate' ? REDE_PAGINA_MS : REDE_TIMEOUT_MS);
      rede.then(r => { clearTimeout(t); entrega(r); })
        .catch(() => { clearTimeout(t); doCache().catch(() => null).then(r => { if (!feito) { feito = true; resolve(r || Response.error()); } }); });
    }));
    e.waitUntil(rede.then(() => gravacao).catch(() => {}));
  } else {
    // Cache-first for static assets
    // RC 0: arquivos do próprio app guardados na instalação SEM "?v=" (jspdf, fit-parser) são pedidos COM
    // "?v=versão". Sem o ignoreSearch não batiam e, sem internet, o primeiro PDF / arquivo .fit falhava.
    // O cache é da versão (os antigos são apagados no activate), então a cópia sem "?v" é a desta versão.
    const mesmo = url.origin === self.location.origin;
    let gravacao;
    const resposta = meuCache.match(e.request).then(r => r || (mesmo ? meuCache.match(e.request, { ignoreSearch: true }) : undefined)).catch(() => null).then(cached => cached || fetch(e.request).then(res => {
        if (guardavel(res)) { const clone = res.clone(); gravacao = caches.open(mesmo && /\/(exercicios|medalhas|cartas)\/|\/cena\/(?:vale-|corpo-|tinta-)/.test(url.pathname) ? IMAGENS : CACHE).then(c => c.put(e.request, clone)).catch(() => {}); }
        return res;
      }));
    e.respondWith(resposta);
    e.waitUntil(resposta.then(() => gravacao).catch(() => {}));
  }
});

// =====================================================================
// RC 36.25: acompanhamento automático com o app fechado (só Android/computador, app instalado pelo
// Chrome ou Edge, e só se o aluno ligou). O navegador decide quando acordar isto; no iPhone não existe.
// O pedido foi montado pelo app na última visita e está no banco do aparelho SEM a chave. A chave é
// aberta aqui, usada nesta chamada e descartada. Vai só para os 4 endereços abaixo. Nada passa pelo
// MetaTreino nem pelo Firebase. A resposta fica guardada: quem interpreta e mostra é o app, ao abrir.
// =====================================================================
const IA_BASES = { gemini: 'https://generativelanguage.googleapis.com/v1beta/', openai: 'https://api.openai.com/v1/', anthropic: 'https://api.anthropic.com/v1/', deepseek: 'https://api.deepseek.com/' };
const iaDB = () => new Promise((ok, falha) => {
  const r = indexedDB.open('mt-ia-cofre', 1);
  r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('kv')) d.createObjectStore('kv'); };
  r.onsuccess = () => ok(r.result); r.onerror = () => falha(r.error);
});
async function iaAutomatica() {
  const d = await iaDB();
  const faz = (modo, fn) => new Promise((ok, falha) => { const tx = d.transaction('kv', modo), r = fn(tx.objectStore('kv')); let v; if (r) r.onsuccess = () => { v = r.result; }; tx.oncomplete = () => ok(v); tx.onerror = () => falha(tx.error); });
  const ler = k => faz('readonly', s => s.get(k)), gravar = (k, v) => faz('readwrite', s => s.put(v, k)), apagar = k => faz('readwrite', s => s.delete(k));
  try {
    const uid = await ler('auto-dono'); if (!uid) return 'sem dono';
    const [cfg, pac, cred, resp] = [await ler('auto:' + uid), await ler('autopac:' + uid), await ler('cred:' + uid), await ler('autoresp:' + uid)];
    const agora = Date.now();
    if (!cfg || !cfg.ligado || cfg.pausa || !pac || !cred || !cred.ativo || resp) return 'nada a fazer';
    if (pac.provedor !== cred.provedor || cfg.provedor !== cred.provedor) return 'provedor mudou';
    if (agora < pac.vence) return 'ainda nao venceu';
    if (pac.tentou && agora - pac.tentou < 20 * 3600000) return 'ja tentou hoje';
    const base = IA_BASES[pac.provedor]; if (!base || pac.req.url.indexOf(base) !== 0) return 'endereco';
    const m = new Date(agora), mes = m.getFullYear() + '-' + String(m.getMonth() + 1).padStart(2, '0');
    const uso = await ler('uso:' + mes + ':' + uid);
    if (pac.porMes && uso && uso.req >= pac.porMes) return 'limite do mes';
    const janelas = await self.clients.matchAll({ type: 'window', includeUncontrolled: true });
    if (janelas.some(c => c.visibilityState === 'visible')) return 'app aberto';   // o próprio app faz
    // trava: a mesma do app aberto
    const pegou = await new Promise((ok, falha) => { const tx = d.transaction('kv', 'readwrite'), st = tx.objectStore('kv'), r = st.get('autotrava:' + uid); let p = false;
      r.onsuccess = () => { if (!(r.result > agora - 240000)) { st.put(agora, 'autotrava:' + uid); p = true; } }; tx.oncomplete = () => ok(p); tx.onerror = () => falha(tx.error); });
    if (!pegou) return 'ocupado';
    try {
      pac.tentou = agora; await gravar('autopac:' + uid, pac);
      const k = await ler('cripto:' + uid); if (!k) return 'sem cofre';
      const chave = new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: cred.caixa.iv, additionalData: new TextEncoder().encode('metatreino:aparelho:v1:' + uid + ':' + pac.provedor) }, k, cred.caixa.c));
      const h = {}; Object.keys(pac.req.headers).forEach(n => { h[n] = String(pac.req.headers[n]).replace('{{CHAVE}}', chave); });
      const hoje = mes + '-' + String(m.getDate()).padStart(2, '0');
      const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 60000);
      let r; try { r = await fetch(pac.req.url, { method: 'POST', headers: h, body: pac.req.body.replace('{{HOJE}}', hoje), signal: ctl.signal, mode: 'cors', credentials: 'omit', cache: 'no-store', referrerPolicy: 'no-referrer' }); } finally { clearTimeout(t); }
      if (!r.ok) return 'provedor ' + r.status;   // o app tenta de novo quando abrir
      const corpo = await r.json();
      // a chave ou a autorização podem ter sido retiradas durante a espera
      const depois = await ler('auto:' + uid); if (!depois || !depois.ligado) return 'desligado';
      await gravar('autoresp:' + uid, { v: 1, corpo, provedor: pac.provedor, modelo: pac.modelo, em: agora });
      if (pac.avisar && self.Notification && Notification.permission === 'granted') {
        const noite = m.getHours() >= 22 || m.getHours() < 7;
        await self.registration.showNotification('Sua análise está pronta', { body: 'O Meta Assistente olhou seus registros. Toque para ver.', icon: './icon-192.png', badge: './icon-aviso-96.png', tag: 'mt3625-analise', silent: noite, data: { tipo: 'analise', destino: 'assistente' } });
      }
      return 'ok';
    } finally { await apagar('autotrava:' + uid); }
  } finally { d.close(); }
}
self.addEventListener('periodicsync', (e) => { if (e.tag === 'mt-acompanhamento') e.waitUntil(iaAutomatica().catch(() => {})); });
