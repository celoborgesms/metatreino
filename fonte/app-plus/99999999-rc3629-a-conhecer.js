// RC 36.29 — na tela de entrada, um caminho para a página de apresentação (quem recebeu só o endereço do app não sabia o que ele faz)
(function(){
  if(typeof document === 'undefined') return;
  const f = document.getElementById('auth-form'); if(!f || document.getElementById('auth-conhecer')) return;
  const a = document.createElement('a'); a.id = 'auth-conhecer'; a.href = './recursos/'; a.className = 'btn btn-ghost btn-block';
  a.innerHTML = '<svg viewBox="0 0 30 24" width="20" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M2 21L10 8l5 6 5-11 8 18"/></svg><span>Conhecer o MetaTreino</span>';
  f.insertAdjacentElement('afterend', a);
  const s = document.createElement('style'); s.textContent = '#auth-conhecer{display:flex;align-items:center;justify-content:center;gap:9px;margin-top:14px;min-height:48px;text-decoration:none;font-size:15px}.restaurando #auth-conhecer{display:none}'; document.head.appendChild(s);
})();
