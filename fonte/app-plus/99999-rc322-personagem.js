// ============================================================================================
// RC 32.2 — PERSONAGEM DO META ASSISTENTE (RC33: sem voz; símbolo do boné/peito = M dourado)
// Personagem aprovado pelo Marcelo: treinador de boné com apito (sem seta na orelha).
// Uniforme acompanha o tema do app; rosto, apito e símbolo M são sempre os mesmos.
// Variantes geradas por fonte/gerar-vetor.py em img/vetor/*.webp (~7 KB cada, cache
// offline no service worker). Na página conheca ele é verde/dourado fixo (marca).
// RC33: a voz (botão Ouvir + configuração) foi removida a pedido do Marcelo; a
// preferência antiga mt_vetor_voz_genero, se existir no aparelho, é só ignorada.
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

  const MT322 = { MAPA_TEMA, varianteDoTema, caminhoAvatar };
  if(typeof module !== 'undefined' && module.exports) module.exports = MT322;
  if(typeof window !== 'undefined') window.MT322 = MT322;
  if(typeof document === 'undefined') return;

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
        fab.setAttribute('aria-label', 'Meta Assistente');
        fab.setAttribute('title', 'Meta Assistente');
      }
      // chat (cabeçalho e bolhas): o maAvatar do app.js já é a imagem do
      // personagem; aqui só o uniforme acompanha o tema, sem duplicar avatar
      // dentro da bolha (era o que acontecia até a RC32.2).
      document.querySelectorAll('img[data-ma-avatar]').forEach(img => {
        if(img.getAttribute('src') !== caminho) img.src = caminho;
      });
    }catch(e){}
  }

  const css = document.createElement('style'); css.id = 'rc322-personagem-css';
  css.textContent = `
.vetor-avatar{overflow:hidden;padding:0}
.vetor-avatar .mt322-avatar{width:100%;height:100%;object-fit:cover;display:block;border-radius:50%}
#ma-fab{overflow:hidden;padding:0}
#ma-fab .mt322-fab-img{width:100%;height:100%;object-fit:cover;display:block;border-radius:50%}
.ma-avatar-img{object-fit:cover;display:block;border:1.5px solid var(--primary)}`;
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
