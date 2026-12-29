// RC 36.61 teste 2: só para notificações. Entra em cena quando o service worker principal (o do modo sem internet) não está ativo.
// Não guarda nada, não intercepta nada e não recebe nada de servidor. Fica num escopo próprio (./avisos/), que nenhuma página usa.
self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('notificationclick', e => {
  const d = (e.notification && e.notification.data) || {}; e.notification.close();
  const raiz = new URL('./', self.location.href), alvo = new URL(raiz), ok = ['treino', 'comunidade', 'conquistas', 'progresso', 'checkin', 'assistente', 'retomada', 'proposta'].includes(d.destino);
  if (ok) alvo.searchParams.set('mt359', d.destino);
  e.waitUntil(self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then(l => {
    const c = l.find(x => { const u = new URL(x.url); return u.origin === self.location.origin && !/^\/(?:recursos|conheca)(\/|$)/.test(u.pathname); });
    if (!c) return self.clients.openWindow(alvo.href);
    if (ok) c.postMessage({ type: 'mt359-abrir', destino: d.destino }); return c.focus();
  }));
});
