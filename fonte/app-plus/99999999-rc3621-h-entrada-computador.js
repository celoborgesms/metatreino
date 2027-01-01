// =====================================================================
// RC 36.21 — ENTRADA (login) com a paisagem do app, no celular e no computador. Só aparência: o login não muda.
// Computador: Início em duas colunas cheias e Treinos em uma coluna centralizada (a lateral ficava vazia).
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || !document.getElementById) return;
  const t = document.getElementById('scr-auth'); if(!t || !t.querySelector('.auth-hero')) return;
  const cena = document.createElement('div'); cena.className = 'ent-cena'; cena.setAttribute('aria-hidden', 'true');
  cena.innerHTML = '<i></i>'; t.prepend(cena);
  const l = t.querySelector('.auth-logo'); if(l){ l.removeAttribute('style'); l.innerHTML = '<svg viewBox="0 0 30 24" role="img" aria-label="MetaTreino"><path d="M2 21 10 8l5 7 5-12 8 18" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round"/></svg>'; }
  const s = document.createElement('style'); s.id = 'mt3621h-css'; s.textContent = `
#scr-auth.active{position:relative;min-height:100dvh}
.ent-cena{position:absolute;inset:0 0 auto;height:392px;overflow:hidden;z-index:0;background:#182441}
.ent-cena i{position:absolute;inset:0;background:linear-gradient(180deg,rgba(8,20,34,.5),rgba(8,20,34,.12) 58%,transparent 76%,var(--bg) 100%),url('./cena/vale-cartao2-noite.webp') 50% 72%/cover no-repeat}
html[data-theme="areia"] .ent-cena i{background-image:linear-gradient(180deg,rgba(8,40,66,.5),rgba(8,40,66,.1) 58%,transparent 76%,var(--bg) 100%),url('./cena/vale-cartao2-dia.webp')}html[data-theme="ardosia"] .ent-cena i{background-image:linear-gradient(180deg,rgba(40,24,14,.5),rgba(40,24,14,.1) 58%,transparent 76%,var(--bg) 100%),url('./cena/vale-cartao2-tarde.webp')}html[data-theme="natal"] .ent-cena i{background-image:linear-gradient(180deg,rgba(8,20,34,.5),rgba(8,20,34,.12) 58%,transparent 76%,var(--bg) 100%),url('./cena/vale-cartao2-natal.webp')}html[data-theme="anonovo"] .ent-cena i{background-image:linear-gradient(180deg,rgba(8,14,40,.5),rgba(8,14,40,.12) 58%,transparent 76%,var(--bg) 100%),url('./cena/vale-cartao2-ano.webp')}
html[data-foco] .ent-cena i{filter:grayscale(.88) brightness(.7)}
body:has(#scr-auth.active) #mt-cena{display:none!important}
#scr-auth .auth-wrap{position:relative;z-index:1;justify-content:flex-start;padding-top:calc(44px + env(safe-area-inset-top,0px))}
#scr-auth .auth-hero{margin:0 0 172px;color:#fff}
#scr-auth .auth-logo{width:68px;height:54px;flex-basis:54px;aspect-ratio:auto;margin:0 auto 14px;background:none!important;border-radius:0;box-shadow:none!important;color:#fff;filter:drop-shadow(0 3px 14px rgba(0,0,0,.35))}#scr-auth .auth-logo svg{width:100%;height:100%;overflow:visible}
#scr-auth .auth-hero h1{font:800 25px/1.1 Archivo,system-ui,sans-serif;font-stretch:112%;letter-spacing:.14em;text-transform:uppercase;color:#fff!important;text-shadow:0 2px 12px rgba(0,0,0,.35)}
#scr-auth .auth-hero>p{color:#fff!important;opacity:.94;font-size:16px;text-shadow:0 1px 8px rgba(0,0,0,.45)}
#scr-auth .auth-restoring{color:#fff}
#scr-auth .auth-google-sub{font-size:14px;color:var(--text-dim);margin:8px 0 6px}#scr-auth .auth-teste{font-size:14px;padding:12px 14px}
#scr-auth #auth-toggle-lbl,#scr-auth #auth-forgot{font-size:14.5px}#scr-auth #auth-form .btn-ghost{min-height:46px;padding:8px 14px!important}
@media (max-height:500px){.ent-cena{height:230px}#scr-auth .auth-hero{margin-bottom:70px}}
html.mt-desk .ent-cena{height:auto;bottom:0;right:min(46%,620px)}
html.mt-desk #scr-auth .auth-wrap{max-width:none;min-height:100vh;margin:0;padding:40px 0;grid-template-columns:minmax(0,1fr) min(46%,620px);column-gap:0;align-content:center}
html.mt-desk #scr-auth .auth-wrap>*{width:400px;max-width:calc(100% - 64px);justify-self:center}
html.mt-desk #scr-auth .auth-wrap>.auth-hero{grid-column:auto;grid-row:auto;justify-self:start;align-self:start;width:auto;max-width:480px;position:absolute;left:56px;top:52px;padding:0;margin:0;background:none!important;border:0!important;box-shadow:none!important}
html.mt-desk #scr-auth .auth-hero .auth-logo{width:76px;height:60px;margin:0 0 16px}html.mt-desk #scr-auth .auth-hero h1{font-size:30px}html.mt-desk #scr-auth .auth-hero>p{font-size:19px}
html.mt-desk #scr-auth .auth-desk{display:none}
html.mt-desk.restaurando .ent-cena{right:0}
/* Início e Treinos no computador: as duas colunas voltam a ser usadas */
html.mt-desk #desk-kpis{grid-template-columns:repeat(auto-fit,minmax(170px,1fr))!important}
html.mt-desk #scr-home .wrap.dk-grade{grid-template-columns:minmax(0,1.25fr) minmax(0,1fr)!important}
html.mt-desk #scr-sessions .wrap.dk-grade{grid-template-columns:minmax(0,1fr)!important;max-width:900px}
html.mt-desk #scr-sessions .wrap.dk-grade>*{grid-column:1!important}`;
  document.head.appendChild(s);
})();
