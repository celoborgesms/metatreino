// ============================================================================================
// RC 32.2 — PERSONAGEM DO VETOR + VOZ MASCULINA
// Personagem aprovado pelo Marcelo: treinador de boné com apito (sem seta na orelha).
// Uniforme acompanha o tema do app; rosto, apito e símbolo V são sempre os mesmos.
// Variantes geradas por fonte/gerar-vetor.py em img/vetor/*.webp (~7 KB cada, cache
// offline no service worker). Na página conheca ele é verde/dourado fixo (marca).
// Voz: masculina por padrão (combina com o personagem), feminina opcional nas
// configurações de som, persistida no aparelho, com teste e aviso honesto quando o
// aparelho não tem voz do gênero escolhido.
// ============================================================================================
(function(){
  'use strict';

  // ---------- lógica pura (testável em Node) ----------
  // Mapa tema -> variante, pelas cores --primary reais de cada tema (index.html):
  // aurora #7c6cff · classico #10b981 · oceano #06b6d4 · zepp #ff6a2b · amoled #b6f23a
  // claro #5b4bdb · rubi #c76b80 · areia #0f766e · ametista #b197fc · coral #d9482b
  // ardosia #86a7c8 · natal #d8bd7c (fundo verde: uniforme verde/dourado da marca)
  // anonovo #e3c77e (champanhe)
  const MAPA_TEMA = {
    aurora: 'roxo', ametista: 'roxo', claro: 'roxo',
    classico: 'verde', areia: 'verde', natal: 'verde',
    oceano: 'azul', ardosia: 'azul',
    zepp: 'laranja',
    rubi: 'vermelho', coral: 'vermelho',
    anonovo: 'dourado',
    amoled: 'lima'
  };
  function varianteDoTema(tema){
    return MAPA_TEMA[String(tema || '').toLowerCase()] || 'verde';
  }
  function caminhoAvatar(tema){
    return 'img/vetor/' + varianteDoTema(tema) + '.webp';
  }

  const VOZES_MASC = ['antônio', 'antonio', 'daniel', 'ricardo', 'felipe', 'thiago',
    'rafael', 'bruno', 'carlos', 'paulo', 'marcos', 'lucas', 'male', 'masculin'];
  const VOZES_FEM = ['francisca', 'maria', 'luciana', 'fernanda', 'camila', 'vitória',
    'vitoria', 'juliana', 'ana', 'beatriz', 'larissa', 'female', 'feminin'];
  function generoDaVoz(nome){
    const n = String(nome || '').toLowerCase();
    if(VOZES_MASC.some(k => n.includes(k))) return 'masculina';
    if(VOZES_FEM.some(k => n.includes(k))) return 'feminina';
    return null; // nome não diz o gênero (ex.: "Google português do Brasil")
  }
  // Escolhe a melhor voz pt-BR para o gênero pedido. Retorna {voz, generoOk}:
  // generoOk=false quando nenhuma voz identificável do gênero existe no aparelho
  // (aí usa a melhor pt-BR qualquer, e a tela de configuração avisa).
  function escolherVoz(vozes, genero){
    const pt = (vozes || []).filter(v => /^pt[-_]BR/i.test((v && v.lang) || ''));
    if(!pt.length) return { voz: null, generoOk: false };
    const nota = v => {
      const n = String(v.name || '').toLowerCase(); let s = 0;
      if(/natural|neural|online/.test(n)) s += 50;
      if(/google/.test(n)) s += 40;
      if(/microsoft/.test(n)) s += 20;
      if(v.default) s += 1;
      const g = generoDaVoz(n);
      if(g === genero) s += 100;
      else if(g) s -= 100;
      return s;
    };
    const ordenadas = pt.slice().sort((a, b) => nota(b) - nota(a));
    const voz = ordenadas[0];
    return { voz, generoOk: generoDaVoz(voz.name) === genero };
  }

  const MT322 = { MAPA_TEMA, varianteDoTema, caminhoAvatar, generoDaVoz, escolherVoz };
  if(typeof module !== 'undefined' && module.exports) module.exports = MT322;
  if(typeof window !== 'undefined') window.MT322 = MT322;
  if(typeof document === 'undefined') return;

  // ---------- preferência de voz (aparelho) ----------
  const VOZ_KEY = 'mt_vetor_voz_genero';
  function generoVoz(){
    try{ return localStorage.getItem(VOZ_KEY) === 'feminina' ? 'feminina' : 'masculina'; }
    catch(e){ return 'masculina'; }
  }
  window.vetor322GeneroVoz = generoVoz;
  window.vetor322EscolherVoz = function(){
    try{
      if(!('speechSynthesis' in window)) return { voz: null, generoOk: false };
      return escolherVoz(window.speechSynthesis.getVoices() || [], generoVoz());
    }catch(e){ return { voz: null, generoOk: false }; }
  };
  window.vetor322DefinirGenero = function(g){
    try{ localStorage.setItem(VOZ_KEY, g === 'feminina' ? 'feminina' : 'masculina'); }catch(e){}
    const bloco = document.getElementById('mt322-voz');
    if(bloco) bloco.outerHTML = blocoVozHTML();
  };
  window.vetor322TestarVoz = function(){
    try{
      if(!('speechSynthesis' in window)){
        if(typeof toast === 'function') toast('Este aparelho não oferece voz para o Vetor.');
        return;
      }
      window.speechSynthesis.cancel();
      const falar = () => {
        const { voz } = window.vetor322EscolherVoz();
        const u = new SpeechSynthesisUtterance(
          'Olá, eu sou o Vetor, seu treinador. Bora treinar com direção e intensidade?');
        u.lang = 'pt-BR'; u.rate = 0.98; u.pitch = 1;
        if(voz) u.voice = voz;
        window.speechSynthesis.speak(u);
      };
      if(!(window.speechSynthesis.getVoices() || []).length){
        let feito = false;
        const aoChegar = () => { if(!feito){ feito = true; falar(); } };
        window.speechSynthesis.addEventListener('voiceschanged', aoChegar, { once: true });
        setTimeout(aoChegar, 400);
      } else falar();
    }catch(e){}
  };

  function blocoVozHTML(){
    const g = generoVoz();
    let aviso = '';
    try{
      if(!('speechSynthesis' in window)){
        aviso = 'Este aparelho não oferece voz: o botão Ouvir do Vetor fica indisponível aqui.';
      } else {
        const vozes = window.speechSynthesis.getVoices() || [];
        if(vozes.length){
          const { voz, generoOk } = escolherVoz(vozes, g);
          aviso = !voz
            ? 'Nenhuma voz em português encontrada neste aparelho. Instale uma voz pt-BR nas configurações de texto para voz do Android.'
            : generoOk
              ? `Voz atual: <b>${String(voz.name).replace(/</g, '&lt;')}</b>.`
              : `Este aparelho não tem uma voz ${g} em português identificável, então o Vetor usa a melhor voz pt-BR disponível (<b>${String(voz.name).replace(/</g, '&lt;')}</b>). Instalar uma voz ${g} nas configurações de texto para voz do Android resolve.`;
        } else {
          aviso = 'Toque em "Testar a voz" para carregar as vozes do aparelho.';
        }
      }
    }catch(e){}
    const seg = (valor, rotulo) =>
      `<button type="button" class="seg${g === valor ? ' on' : ''}" aria-pressed="${g === valor}"
        onclick="vetor322DefinirGenero('${valor}')">${rotulo}</button>`;
    return `<div id="mt322-voz" style="margin:14px 0 4px">
      <div class="section-lbl" style="margin:0 0 6px">Voz do Vetor</div>
      <div class="seg-row" role="group" aria-label="Voz do Vetor" style="display:flex;gap:8px">
        ${seg('masculina', 'Masculina')}${seg('feminina', 'Feminina')}
      </div>
      <button type="button" class="btn btn-ghost btn-block" style="margin-top:8px"
        onclick="vetor322TestarVoz()">Testar a voz</button>
      <p class="mt-muted" style="font-size:12.5px;line-height:1.5;margin:8px 0 0">${aviso}</p>
    </div>`;
  }
  if(typeof mtGancho === 'function') mtGancho('openSomFim', { depois(){
    try{
      const mi = document.getElementById('modal-inner');
      if(!mi || document.getElementById('mt322-voz')) return;
      const extra = document.getElementById('mt32-som-extra');
      if(extra) extra.insertAdjacentHTML('afterend', blocoVozHTML());
      else {
        const fechar = [...mi.querySelectorAll('button')].find(b => /^\s*Fechar\s*$/.test(b.textContent));
        if(fechar) fechar.insertAdjacentHTML('beforebegin', blocoVozHTML());
        else mi.insertAdjacentHTML('beforeend', blocoVozHTML());
      }
      // a lista de vozes pode chegar depois da abertura da tela: atualiza o aviso
      if('speechSynthesis' in window && !(window.speechSynthesis.getVoices() || []).length){
        window.speechSynthesis.addEventListener('voiceschanged', () => {
          const bloco = document.getElementById('mt322-voz');
          if(bloco) bloco.outerHTML = blocoVozHTML();
        }, { once: true });
      }
    }catch(e){ console.log('rc322 voz:', e); }
  }});

  // ---------- avatar do personagem ----------
  function temaAtual(){
    return document.documentElement.getAttribute('data-theme') || 'zepp';
  }
  function imgAvatar(classe){
    const img = document.createElement('img');
    img.className = classe;
    img.src = caminhoAvatar(temaAtual());
    img.alt = '';
    img.setAttribute('aria-hidden', 'true');
    img.loading = 'lazy';
    img.decoding = 'async';
    return img;
  }
  function aplicarAvatares(){
    try{
      const caminho = caminhoAvatar(temaAtual());
      // cartões da Home (e qualquer .vetor-avatar): o "V" vira o personagem
      document.querySelectorAll('.vetor-avatar').forEach(el => {
        let img = el.querySelector('img.mt322-avatar');
        if(!img){
          el.textContent = '';
          img = imgAvatar('mt322-avatar');
          el.appendChild(img);
        }
        if(img.getAttribute('src') !== caminho) img.src = caminho;
      });
      // botão flutuante: personagem em círculo, anel do tema continua no CSS
      const fab = document.getElementById('ma-fab');
      if(fab){
        let img = fab.querySelector('img.mt322-fab-img');
        if(!img){
          fab.textContent = '';
          img = imgAvatar('mt322-fab-img');
          fab.appendChild(img);
        }
        if(img.getAttribute('src') !== caminho) img.src = caminho;
        fab.setAttribute('aria-label', 'Vetor');
        fab.setAttribute('title', 'Vetor');
      }
      // respostas do chat: avatar pequeno no início da bolha do Vetor
      const th = document.getElementById('ma-thread');
      if(th){
        th.querySelectorAll('div[style*="tint-primary"]').forEach(bolha => {
          let img = bolha.querySelector(':scope > img.mt322-chat-avatar');
          if(!img){
            img = imgAvatar('mt322-chat-avatar');
            bolha.insertBefore(img, bolha.firstChild);
          }
          if(img.getAttribute('src') !== caminho) img.src = caminho;
        });
      }
    }catch(e){}
  }

  const css = document.createElement('style'); css.id = 'rc322-personagem-css';
  css.textContent = `
.vetor-avatar{overflow:hidden;padding:0}
.vetor-avatar .mt322-avatar{width:100%;height:100%;object-fit:cover;display:block;border-radius:50%}
#ma-fab{overflow:hidden;padding:0}
#ma-fab .mt322-fab-img{width:100%;height:100%;object-fit:cover;display:block;border-radius:50%}
.mt322-chat-avatar{width:28px;height:28px;border-radius:50%;object-fit:cover;
  vertical-align:-8px;margin-right:8px;border:1.5px solid var(--primary)}`;
  document.head.appendChild(css);

  // troca de tema troca o uniforme na hora; cartões/bolhas novos ganham avatar
  let pendente = false;
  const agendar = () => {
    if(pendente) return; pendente = true;
    requestAnimationFrame(() => { pendente = false; aplicarAvatares(); });
  };
  new MutationObserver(agendar).observe(document.documentElement,
    { attributes: true, attributeFilter: ['data-theme'] });
  new MutationObserver(agendar).observe(document.body, { childList: true, subtree: true });
  aplicarAvatares();
  window.vetor322AplicarAvatares = aplicarAvatares;
})();
