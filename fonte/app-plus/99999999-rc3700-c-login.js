// =====================================================================
// 2027.2 — LOGIN enxuto: Google primeiro; e-mail e senha abrem no toque (e já vêm abertos para quem usa esse caminho neste aparelho).
// Também acerta a cor da barra do celular nas telas de fundo liso (conversa e Configurações).
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const $i = id => document.getElementById(id), USA = 'mt_login_email';
  const f = $i('auth-form'), b = $i('auth-abre');
  function abre(foco){ if(!f || !f.hidden) return; f.hidden = false; if(b){ b.hidden = true; b.setAttribute('aria-expanded', 'true'); } if(foco){ const e = $i('auth-email'); if(e) e.focus({ preventScroll:true }); f.scrollIntoView({ block:'nearest' }); } }
  window.mtLoginEmail = () => abre(true);
  try{ if(localStorage.getItem(USA) === '1') abre(false); }catch(e){}
  if(typeof mtGancho === 'function'){
    mtGancho('doEmailAuth', { antes(){ try{ localStorage.setItem(USA, '1'); }catch(e){} } });
    ['toggleAuthMode', 'doResetPassword'].forEach(n => mtGancho(n, { antes(){ abre(false); } }));
  }
  const a = $i('auth-conhecer'), n = $i('auth-links'); if(a && n){ a.className = ''; a.removeAttribute('style'); a.textContent = 'Conhecer o app'; n.insertBefore(a, n.lastElementChild); }

  // ---------- barra do celular ----------
  const meta = document.querySelector('meta[name="theme-color"]'), R = document.documentElement;
  function barra(){
    if(!meta || R.hasAttribute('data-foco')) return; const t = (typeof THEMES !== 'undefined' && THEMES[R.getAttribute('data-theme')]) || null; if(!t) return;
    const mb = $i('modal-back'), p = $i('scr-profile'), liso = (mb && mb.classList.contains('on') && mb.classList.contains('mt367-tela-chat')) || (p && p.classList.contains('active') && p.dataset.vista === 'cfg');
    const cor = liso ? getComputedStyle(R).getPropertyValue(mb && mb.classList.contains('mt367-tela-chat') && mb.classList.contains('on') ? '--bg-2' : '--bg').trim() : t.bar; if(cor && meta.content !== cor) meta.content = cor;
  }
  const ob = new MutationObserver(barra); [['modal-back', ['class']], ['scr-profile', ['class', 'data-vista']]].forEach(([id, at]) => { const e = $i(id); if(e) ob.observe(e, { attributes:true, attributeFilter:at }); });

  const s = document.createElement('style'); s.id = 'rc3700-login'; s.textContent = `
#scr-auth #google-btn{min-height:54px}#scr-auth #auth-abre{min-height:50px;margin-top:10px}#scr-auth [hidden]{display:none!important}
#scr-auth #auth-err:not(:empty){margin-top:12px}#scr-auth #auth-form{margin-top:14px}
#scr-auth p.auth-teste{display:block;margin:16px 0 0;padding:0!important;border:0;background:none;text-align:center;font-size:14px;line-height:1.45;color:var(--text-dim)}#scr-auth p.auth-teste b{color:var(--text)}#scr-auth p.auth-teste a{color:var(--accent-2);font-weight:650;white-space:nowrap}
html:not(.mt-desk) #scr-auth:has(#auth-form[hidden]) .ent-cena{height:max(392px,53dvh)}html:not(.mt-desk) #scr-auth:has(#auth-form[hidden]) .auth-hero{margin-bottom:clamp(140px,calc(53dvh - 218px),300px)}
#scr-auth:has(#auth-form:not([hidden])) #google-btn{background:var(--surface-2)!important;border:1px solid var(--border)!important;color:var(--text)!important;box-shadow:none!important}#scr-auth #auth-conhecer{margin:0;min-height:44px;font-size:14px;gap:0}
.auth-pe{margin-top:18px;text-align:center}.auth-pe nav{display:flex;flex-wrap:wrap;justify-content:center;column-gap:18px}.auth-pe nav :is(a,button){display:inline-flex;align-items:center;min-height:44px;padding:0;border:0;background:none;color:var(--text);font:inherit;font-size:14px;font-weight:600;text-decoration:none;cursor:pointer}
.auth-pe>p{max-width:36em;margin:4px auto 0;font-size:12.5px;line-height:1.45;color:var(--text-dim)}#auth-contact{margin:8px 0 12px}
.sd-ico{display:inline-grid;place-items:center}`;
  document.head.appendChild(s);
})();
