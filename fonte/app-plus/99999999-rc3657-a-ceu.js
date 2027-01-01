// =====================================================================
// RC 36.57 — O CÉU ACOMPANHA O TEMPO DE AGORA
// Antes o clima ficava guardado por 2 horas e só era buscado ao entrar. Agora vale 40 minutos e é conferido quando a pessoa volta para o app
// ou deixa o Início aberto. Não pede localização a quem ainda não autorizou. (O sol e o "sol entre nuvens" ficam em rc3630-a e no 01-94.)
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;
  const VALE = 40*60000; let ultima = 0;
  function confere(){
    try{
      if(document.hidden || navigator.onLine === false || typeof weatherData === 'undefined' || !weatherData || !weatherData.at) return false;
      if(Date.now() - weatherData.at < VALE || Date.now() - ultima < 5*60000) return false;
      ultima = Date.now(); loadWeather(); return true;
    }catch(e){ return false; }
  }
  window.mtCeuConfere = confere;
  document.addEventListener('visibilitychange', () => { if(!document.hidden) setTimeout(confere, 1200); });
  setInterval(confere, 10*60000);
})();
