// ============================================================================================
// RC 34 · Itens 5 e 6 — VÍDEOS AUTOMÁTICOS (YouTube Data API v3) + BUSCA NO PAINEL ADM
//
// Item 5: exercício sem vídeo do admin → ao abrir a ficha, busca automática com
// search.list (videoEmbeddable=true, videoSyndicated=true, relevanceLanguage=pt,
// "<exercício> como fazer execução"), pontuação por título contendo o nome, duração
// entre 20 s e 6 min (videos.list) e inscritos do canal (channels.list). O videoId
// escolhido é salvo no Firestore em videosAutomaticos/{id} marcado automatico:true
// para nunca buscar de novo; vídeo do admin (videosExercicios) SEMPRE vence.
// Cota: cada search.list custa 100 unidades (10 mil/dia no plano grátis da API);
// limite diário por aparelho (padrão 40 buscas = ~4 mil unidades), fila sequencial
// (uma busca por vez) e, sem chave/cota/resultado bom, fica o botão de busca manual
// atual — nunca redireciona sozinho para fora do app. Variações de consulta (sem
// parênteses, nome em inglês dos termos comuns) só se a primeira não render vídeo bom.
//
// Chave da API: fica em config/youtube no Firestore (leitura p/ logados, escrita só
// admin pelas regras atuais de config), cadastrada pelo próprio painel de vídeos —
// NENHUMA chave vai no código. Crie a chave restrita por referrer (metatreino.app/*)
// e restrita à YouTube Data API v3: passo a passo em YOUTUBE-API-RC34.md.
// A coleção videosAutomaticos precisa da regra separada em
// firestore-regras-rc34-videos.rules (entregue à parte, NÃO publicada por esta camada);
// enquanto ela não for publicada, o vídeo automático fica em cache no aparelho
// (localStorage) e o admin pode aprovar para virar vídeo oficial.
//
// Item 6: painel adm de vídeos ganha busca por nome (sem acento/maiúscula, tempo
// real), contador de resultados e filtro "sem vídeo" — inclusive a categoria
// Calistenia do wrapper. Automáticos aparecem marcados, com Aprovar/Remover;
// trocar é colar o link próprio e salvar (o do admin sempre vence).
// Núcleo puro (MT34D) testável em Node: testes/rc34-videos.test.js.
// ============================================================================================

// ---------- núcleo puro ----------
function mt34NormVideo(s){
  return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim();
}
function mt34DuracaoISO(iso){
  const m = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(String(iso || ''));
  if(!m) return null;
  return (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0);
}
const MT34_INGLES = [
  [/supino reto/g, 'bench press'], [/supino inclinado/g, 'incline bench press'],
  [/supino/g, 'bench press'], [/agachamento/g, 'squat'], [/levantamento terra/g, 'deadlift'],
  [/remada/g, 'row'], [/puxada/g, 'lat pulldown'], [/barra fixa/g, 'pull up'],
  [/rosca/g, 'curl'], [/triceps/g, 'triceps'], [/desenvolvimento/g, 'shoulder press'],
  [/elevacao lateral/g, 'lateral raise'], [/flexao de braco/g, 'push up'],
  [/crucifixo/g, 'chest fly'], [/panturrilha/g, 'calf raise'], [/stiff/g, 'romanian deadlift'],
  [/afundo/g, 'lunge'], [/prancha/g, 'plank'], [/abdominal/g, 'crunch'],
  [/cadeira extensora/g, 'leg extension'], [/mesa flexora/g, 'leg curl'],
  [/leg press/g, 'leg press'], [/encolhimento/g, 'shrug'], [/mergulho/g, 'dip']
];
function mt34Consultas(nome){
  const limpo = String(nome || '').replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim();
  const out = [limpo + ' como fazer execução'];
  const semEquip = limpo.replace(/\b(com|no|na|em)\s+(barra|halteres?|maquina|máquina|cabo|polia|smith|banco)\b/gi, '').replace(/\s+/g, ' ').trim();
  if(semEquip && semEquip !== limpo) out.push(semEquip + ' execução correta');
  let ingles = mt34NormVideo(limpo);
  let mudou = false;
  MT34_INGLES.forEach(([re, en])=>{ if(re.test(ingles)){ ingles = ingles.replace(re, en); mudou = true; } });
  if(mudou) out.push(ingles + ' proper form');
  return [...new Set(out)].slice(0, 3);
}
// pontuação: título com o nome manda; duração fora de 20 s–6 min elimina;
// inscritos e visualizações desempatam (log, para canal gigante não esmagar relevância)
function mt34PontuarVideo(video, nomeExercicio){
  if(!video || !video.videoId) return -Infinity;
  const dur = video.duracaoSeg;
  if(dur != null && (dur < 20 || dur > 360)) return -Infinity;
  const titulo = mt34NormVideo(video.titulo);
  const nome = mt34NormVideo(String(nomeExercicio || '').replace(/\([^)]*\)/g, ''));
  const tokens = nome.split(' ').filter(t=> t.length > 2);
  let pontos = 0;
  const presentes = tokens.filter(t=> titulo.includes(t)).length;
  // RC 36.2: sem o nome do exercício no título (inteiro, ou 60%+ das palavras), o vídeo é recusado.
  // Antes, inscritos + duração + "como fazer" bastavam para associar um vídeo de outro exercício.
  if(!titulo.includes(nome) && !(tokens.length && presentes / tokens.length >= 0.6)) return -Infinity;
  if(titulo.includes(nome)) pontos += 50;
  pontos += tokens.length ? (presentes / tokens.length) * 40 : 0;
  if(/como fazer|execucao|tecnica|tutorial|proper form|how to/.test(titulo)) pontos += 10;
  if(dur != null) pontos += dur >= 40 && dur <= 240 ? 8 : 3;
  if(video.inscritos) pontos += Math.min(15, Math.log10(video.inscritos + 1) * 2.2);
  if(video.visualizacoes) pontos += Math.min(8, Math.log10(video.visualizacoes + 1) * 1.2);
  return Math.round(pontos * 10) / 10;
}
function mt34EscolherVideo(videos, nomeExercicio){
  const bons = (videos || []).map(v=> Object.assign({}, v, { pontos: mt34PontuarVideo(v, nomeExercicio) }))
    .filter(v=> v.pontos > 0)
    .sort((a, b)=> b.pontos - a.pontos);
  return bons.length ? bons[0] : null;
}
// "bom o bastante" para não gastar outra busca (100 unidades) numa variação
function mt34VideoBom(video){ return !!video && video.pontos >= 55; }
// cota diária por aparelho: contador {dia:'AAAA-MM-DD', buscas:n}
function mt34PodeBuscar(contador, limite, hoje){
  const lim = Math.max(0, +limite || 0);
  if(!contador || contador.dia !== hoje) return lim > 0;
  return (contador.buscas || 0) < lim;
}
function mt34RegistraBusca(contador, hoje){
  if(!contador || contador.dia !== hoje) return { dia: hoje, buscas: 1 };
  return { dia: hoje, buscas: (contador.buscas || 0) + 1 };
}
// admin sempre vence o automático; removido pelo admin não volta
function mt34MesclarVideos(admin, automaticos){
  const out = {};
  Object.entries(automaticos || {}).forEach(([id, a])=>{
    if(a && a.videoId && !a.removido) out[id] = 'https://www.youtube.com/watch?v=' + a.videoId;
  });
  Object.entries(admin || {}).forEach(([id, url])=>{ if(url) out[id] = url; });
  return out;
}
// item 6: filtro do painel (sem acento/maiúscula, "sem vídeo")
function mt34FiltrarAdmin(nome, temVideo, busca, soSemVideo){
  if(soSemVideo && temVideo) return false;
  const q = mt34NormVideo(busca);
  if(!q) return true;
  return mt34NormVideo(nome).includes(q);
}
const MT34D = { norm: mt34NormVideo, duracaoISO: mt34DuracaoISO, consultas: mt34Consultas,
  pontuar: mt34PontuarVideo, escolher: mt34EscolherVideo, videoBom: mt34VideoBom,
  podeBuscar: mt34PodeBuscar, registraBusca: mt34RegistraBusca,
  mesclar: mt34MesclarVideos, filtrarAdmin: mt34FiltrarAdmin };
if(typeof module !== 'undefined' && module.exports) module.exports = MT34D;

// ---------- ligação com a tela ----------
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const esc = s => (typeof mtEsc === 'function' ? mtEsc(s) : String(s == null ? '' : s));
  const js = s => (typeof mtJsStr === 'function' ? mtJsStr(s) : String(s).replace(/'/g, "\\'"));
  const lsGet = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } };
  const lsSet = (k, v) => { try{ localStorage.setItem(k, v); }catch(e){} };
  const hoje = ()=> new Date().toISOString().slice(0, 10);

  let automaticos = {};
  try{ automaticos = JSON.parse(lsGet('mt34_videos_auto') || '{}') || {}; }catch(e){ automaticos = {}; }
  let configYT = null;         // {apiKey, limiteDiario} de config/youtube (cache 7 dias)
  let fila = Promise.resolve(); // uma busca por vez
  const buscando = new Set();

  function aplicarAutomaticos(){
    try{
      const mesclado = mt34MesclarVideos(videoLinks, automaticos);
      Object.keys(mesclado).forEach(id=>{ if(!videoLinks[id]) videoLinks[id] = mesclado[id]; });
    }catch(e){}
  }
  function salvarCacheAuto(){ lsSet('mt34_videos_auto', JSON.stringify(automaticos)); }

  async function carregarAutomaticos(){
    try{
      const snap = await db.collection('videosAutomaticos').get();
      const novos = {};
      snap.forEach(doc=>{ const d = doc.data(); if(d) novos[doc.id] = d; });
      automaticos = novos; salvarCacheAuto(); aplicarAutomaticos();
    }catch(e){ aplicarAutomaticos(); /* regra ainda não publicada: vale o cache do aparelho */ }
  }
  if(typeof loadVideoLinks === 'function'){
    const _load = loadVideoLinks;
    window.loadVideoLinks = async function(){
      const r = await _load.apply(this, arguments);
      await carregarAutomaticos();
      return r;
    };
  }

  async function obterConfigYT(){
    if(configYT) return configYT;
    try{
      const cache = JSON.parse(lsGet('mt34_yt_config') || 'null');
      if(cache && cache.em && Date.now() - cache.em < 7 * 86400000 && cache.apiKey){
        configYT = cache; return configYT;
      }
    }catch(e){}
    try{
      const doc = await db.collection('config').doc('youtube').get();
      const d = doc.exists ? (doc.data() || {}) : {};
      configYT = { apiKey: d.apiKey || '', limiteDiario: +d.limiteDiario || 40, em: Date.now() };
      if(configYT.apiKey) lsSet('mt34_yt_config', JSON.stringify(configYT));
    }catch(e){ configYT = { apiKey: '', limiteDiario: 40, em: Date.now() }; }
    return configYT;
  }
  function contadorCota(){
    try{ return JSON.parse(lsGet('mt34_yt_cota') || 'null'); }catch(e){ return null; }
  }
  async function apiYT(caminho, params, apiKey){
    const q = new URLSearchParams(Object.assign({}, params, { key: apiKey }));
    const r = await fetch('https://www.googleapis.com/youtube/v3/' + caminho + '?' + q.toString());
    if(!r.ok) throw new Error('YouTube API ' + r.status);
    return r.json();
  }
  async function buscarNaAPI(nome, cfg){
    for(const consulta of mt34Consultas(nome)){
      if(!mt34PodeBuscar(contadorCota(), cfg.limiteDiario, hoje())) return null; // cota do dia: cai no manual
      lsSet('mt34_yt_cota', JSON.stringify(mt34RegistraBusca(contadorCota(), hoje())));
      const busca = await apiYT('search', {
        part: 'snippet', type: 'video', maxResults: 8, q: consulta,
        videoEmbeddable: 'true', videoSyndicated: 'true', relevanceLanguage: 'pt', regionCode: 'BR'
      }, cfg.apiKey);
      const itens = (busca.items || []).filter(i=> i.id && i.id.videoId);
      if(!itens.length) continue;
      const ids = itens.map(i=> i.id.videoId).join(',');
      const detalhes = await apiYT('videos', { part: 'contentDetails,statistics', id: ids }, cfg.apiKey);
      const porId = {};
      (detalhes.items || []).forEach(v=>{ porId[v.id] = v; });
      const canais = [...new Set(itens.map(i=> i.snippet.channelId).filter(Boolean))].join(',');
      const inscritos = {};
      if(canais){
        try{
          const ch = await apiYT('channels', { part: 'statistics', id: canais }, cfg.apiKey);
          (ch.items || []).forEach(c=>{ inscritos[c.id] = +((c.statistics || {}).subscriberCount) || 0; });
        }catch(e){}
      }
      const videos = itens.map(i=>{
        const d = porId[i.id.videoId] || {};
        return { videoId: i.id.videoId, titulo: i.snippet.title, canal: i.snippet.channelTitle,
          canalId: i.snippet.channelId, inscritos: inscritos[i.snippet.channelId] || 0,
          duracaoSeg: mt34DuracaoISO((d.contentDetails || {}).duration),
          visualizacoes: +((d.statistics || {}).viewCount) || 0 };
      });
      const escolhido = mt34EscolherVideo(videos, nome);
      if(escolhido && mt34VideoBom(escolhido)) return escolhido;
      if(escolhido && consulta === mt34Consultas(nome).slice(-1)[0]) return escolhido;
    }
    return null;
  }
  async function buscarAutomatico(nome, id){
    if(buscando.has(id)) return null;
    buscando.add(id);
    try{
      const cfg = await obterConfigYT();
      if(!cfg.apiKey) return null;                       // sem chave: botão manual atual
      if(!mt34PodeBuscar(contadorCota(), cfg.limiteDiario, hoje())) return null;
      const v = await buscarNaAPI(nome, cfg);
      if(!v) return null;
      const registro = { nome, videoId: v.videoId, titulo: v.titulo, canal: v.canal,
        inscritos: v.inscritos || 0, duracaoSeg: v.duracaoSeg, pontos: v.pontos,
        automatico: true, criadoEm: Date.now() };
      automaticos[id] = registro; salvarCacheAuto(); aplicarAutomaticos();
      try{ await db.collection('videosAutomaticos').doc(id).set(registro); }
      catch(e){ /* regra separada ainda não publicada: fica no aparelho */ }
      return registro;
    }catch(e){ console.log('vídeo automático:', e); return null; }
    finally{ buscando.delete(id); }
  }
  window.mt34BuscarVideoAuto = function(nome, id){
    const tarefa = fila.then(()=> buscarAutomatico(nome, id));
    fila = tarefa.catch(()=> null);
    return tarefa;
  };

  // ficha sem vídeo: busca automática discreta; achou → reabre a ficha com o player
  if(typeof mtGancho === 'function') mtGancho('openExerciseSheet', { depois(name, idKey){
    try{
      const mi = document.getElementById('modal-inner');
      const palco = mi && mi.querySelector('.ex-noVideo');
      if(!palco) return;
      const id = idKey || (typeof slug === 'function' ? slug(name) : '');
      if(!id || (automaticos[id] && automaticos[id].removido)) return;
      if(automaticos[id] && automaticos[id].videoId){ aplicarAutomaticos(); return; }
      const aviso = document.createElement('div');
      aviso.className = 'mt34-busca-auto';
      aviso.textContent = 'Buscando uma demonstração para este exercício…';
      palco.appendChild(aviso);
      window.mt34BuscarVideoAuto(name, id).then(registro=>{
        if(!registro){ aviso.remove(); return; }        // fica o aviso + botão manual de sempre
        const aindaAberta = document.getElementById('modal-inner');
        if(aindaAberta && aindaAberta.querySelector('.ex-noVideo') &&
           typeof openExerciseSheet === 'function') openExerciseSheet(name, idKey);
      });
    }catch(e){ console.log('vídeo automático (ficha):', e); }
  }});

  // ---------- item 6 + automáticos no painel adm ----------
  function enfeitarPainel(){
    const mi = document.getElementById('modal-inner');
    if(!mi || mi.querySelector('#mt34-adm-busca')) return;
    const titulo = mi.querySelector('h3');
    if(!titulo || !/Vídeos dos exercícios/.test(titulo.textContent)) return;
    // marca cada linha de exercício (inclusive Calistenia e mobilidade)
    const linhas = [];
    mi.querySelectorAll('input[id^="vid-"]').forEach(inp=>{
      if(inp.id.startsWith('vidc-')) return;
      const linha = inp.closest('div[style*="border-bottom"]') || inp.parentElement.parentElement;
      if(!linha || linha.dataset.mt34) return;
      const id = inp.id.slice(4);
      const nomeEl = linha.querySelector('div');
      const nome = nomeEl ? nomeEl.textContent.replace(/●.*$/, '').trim() : id;
      linha.dataset.mt34 = '1'; linha.dataset.mt34Nome = nome; linha.dataset.mt34Id = id;
      const temAdmin = !!(typeof videoLinks !== 'undefined' && videoLinks[id] &&
        !(automaticos[id] && automaticos[id].videoId &&
          videoLinks[id].includes(automaticos[id].videoId)));
      linha.dataset.mt34TemVideo = (temAdmin || (automaticos[id] && automaticos[id].videoId && !automaticos[id].removido)) ? '1' : '';
      linhas.push(linha);
      // selo do automático + aprovar/remover
      const auto = automaticos[id];
      if(auto && auto.videoId && !auto.removido && nomeEl && !linha.querySelector('.mt34-auto-selo')){
        nomeEl.insertAdjacentHTML('beforeend',
          ` <span class="mt34-auto-selo">automático</span>`);
        linha.insertAdjacentHTML('beforeend',
          `<div class="mt34-auto-acoes"><span>${esc(auto.titulo || '')} · ${esc(auto.canal || '')}</span>
             <button type="button" class="btn btn-ghost" onclick="mt34AprovarAuto('${js(id)}','${js(nome)}')">Aprovar</button>
             <button type="button" class="btn btn-ghost hl-danger" onclick="mt34RemoverAuto('${js(id)}')">Remover automático</button></div>`);
      }
    });
    const barra = document.createElement('div');
    barra.className = 'mt34-adm-barra';
    barra.innerHTML =
      `<input class="input" id="mt34-adm-busca" type="search" placeholder="Buscar exercício pelo nome…" aria-label="Buscar exercício pelo nome">
       <label class="mt34-adm-check"><input type="checkbox" id="mt34-adm-sem"> Sem vídeo</label>
       <span class="mt34-adm-conta" id="mt34-adm-conta" aria-live="polite"></span>
       <div class="mt34-adm-chave">
         <input class="input" id="mt34-yt-chave" type="password" placeholder="Chave da YouTube Data API v3 (restrita por referrer)" aria-label="Chave da YouTube Data API">
         <button type="button" class="btn btn-ghost" onclick="mt34SalvarChaveYT()">Salvar chave</button>
         <span id="mt34-yt-status"></span>
       </div>`;
    const lista = mi.querySelector('div[style*="overflow-y"]');
    if(lista) lista.before(barra); else titulo.after(barra);
    const filtrar = ()=>{
      const busca = document.getElementById('mt34-adm-busca').value;
      const soSem = document.getElementById('mt34-adm-sem').checked;
      let visiveis = 0;
      linhas.forEach(l=>{
        const mostra = mt34FiltrarAdmin(l.dataset.mt34Nome, !!l.dataset.mt34TemVideo, busca, soSem);
        l.style.display = mostra ? '' : 'none';
        if(mostra) visiveis++;
      });
      // esconde cabeçalho de grupo sem nenhum exercício visível
      mi.querySelectorAll('.section-lbl').forEach(h=>{
        let n = h.nextElementSibling, algum = false;
        while(n && !n.classList.contains('section-lbl')){
          if(n.dataset && n.dataset.mt34 && n.style.display !== 'none') algum = true;
          n = n.nextElementSibling;
        }
        h.style.display = algum ? '' : 'none';
      });
      document.getElementById('mt34-adm-conta').textContent =
        visiveis + (visiveis === 1 ? ' exercício' : ' exercícios');
    };
    document.getElementById('mt34-adm-busca').addEventListener('input', filtrar);
    document.getElementById('mt34-adm-sem').addEventListener('change', filtrar);
    filtrar();
    obterConfigYT().then(cfg=>{
      const st = document.getElementById('mt34-yt-status');
      if(st) st.textContent = cfg.apiKey
        ? `Chave configurada · limite ${cfg.limiteDiario} buscas/dia por aparelho`
        : 'Sem chave: vídeos automáticos desligados (fica a busca manual). Veja YOUTUBE-API-RC34.md.';
    });
  }
  if(typeof mtGancho === 'function') mtGancho('openVideoAdmin', { depois(){ setTimeout(enfeitarPainel, 30); } });

  window.mt34SalvarChaveYT = async function(){
    const inp = document.getElementById('mt34-yt-chave');
    const chave = inp ? inp.value.trim() : '';
    if(!chave){ if(typeof toast === 'function') toast('Cole a chave da API primeiro.'); return; }
    try{
      await db.collection('config').doc('youtube').set(
        { apiKey: chave, limiteDiario: 40, atualizadoEm: Date.now() }, { merge: true });
      configYT = { apiKey: chave, limiteDiario: 40, em: Date.now() };
      lsSet('mt34_yt_config', JSON.stringify(configYT));
      if(inp) inp.value = '';
      const st = document.getElementById('mt34-yt-status');
      if(st) st.textContent = 'Chave configurada · limite 40 buscas/dia por aparelho';
      if(typeof toast === 'function') toast('✅ Chave salva. Vídeos automáticos ligados.');
    }catch(e){
      if(typeof toast === 'function') toast('⚠️ Não foi possível salvar a chave. Confira se você está como administrador.');
    }
  };
  window.mt34AprovarAuto = async function(id, nome){
    const auto = automaticos[id]; if(!auto || !auto.videoId) return;
    try{
      const url = 'https://www.youtube.com/watch?v=' + auto.videoId;
      await db.collection('videosExercicios').doc(id).set(
        { nome, url, atualizadoEm: Date.now(), automaticoAprovado: true }, { merge: true });
      videoLinks[id] = url;
      try{ localStorage.setItem('metatreino_videos', JSON.stringify(videoLinks)); }catch(e){}
      if(typeof toast === 'function') toast('✅ Vídeo automático aprovado como oficial: ' + nome);
      if(typeof openVideoAdmin === 'function') openVideoAdmin();
    }catch(e){ if(typeof toast === 'function') toast('⚠️ Não foi possível aprovar agora.'); }
  };
  window.mt34RemoverAuto = async function(id){
    const auto = automaticos[id] || {};
    automaticos[id] = Object.assign({}, auto, { removido: true, automatico: true, removidoEm: Date.now() });
    salvarCacheAuto();
    if(videoLinks[id] && auto.videoId && videoLinks[id].includes(auto.videoId)) delete videoLinks[id];
    try{ await db.collection('videosAutomaticos').doc(id).set(automaticos[id]); }
    catch(e){ if(typeof toast === 'function') toast('Removido neste aparelho. Para valer para todos, publique firestore-regras-rc34-videos.rules.'); }
    if(typeof openVideoAdmin === 'function') openVideoAdmin();
  };
  Object.assign(window, { mt34VideosAutomaticos: ()=> automaticos });
})();
