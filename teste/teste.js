// MetaTreino — ENDEREÇO DE TESTE. Separa tudo que fica no aparelho (login, dados locais, chave de IA, cache) do app publicado,
// que mora no mesmo domínio. Carregado antes de qualquer outro código da página.
(function(){
  'use strict';
  var P = 'teste:', base = new URL('./', document.currentScript.src).pathname;
  // localStorage e sessionStorage: as chaves ganham o prefixo "teste:"; as do app publicado nem aparecem aqui
  ['localStorage', 'sessionStorage'].forEach(function(nome){
    var s; try{ s = window[nome]; }catch(e){ return; } if(!s) return;
    var ks = function(){ var o = []; for(var i = 0; i < s.length; i++){ var k = s.key(i); if(k.indexOf(P) === 0) o.push(k.slice(P.length)); } return o; };
    var api = {
      getItem:function(k){ return s.getItem(P + k); }, setItem:function(k, v){ s.setItem(P + k, v); }, removeItem:function(k){ s.removeItem(P + k); },
      key:function(i){ var k = ks()[i]; return k === undefined ? null : k; }, clear:function(){ ks().forEach(function(k){ s.removeItem(P + k); }); }
    };
    var px = new Proxy({}, {
      get:function(_, k){ if(k === 'length') return ks().length; if(typeof k !== 'string') return undefined; if(api[k]) return api[k]; var v = s.getItem(P + k); return v === null ? undefined : v; },
      set:function(_, k, v){ s.setItem(P + String(k), v); return true; },
      deleteProperty:function(_, k){ s.removeItem(P + String(k)); return true; },
      has:function(_, k){ return k === 'length' || k in api || s.getItem(P + String(k)) !== null; },
      ownKeys:function(){ return ks(); },
      getOwnPropertyDescriptor:function(_, k){ var v = typeof k === 'string' ? s.getItem(P + k) : null; return v === null ? undefined : { value:v, writable:true, enumerable:true, configurable:true }; }
    });
    Object.defineProperty(window, nome, { configurable:true, get:function(){ return px; } });
  });
  // bancos do navegador: é onde o Firebase guarda o login
  if(window.IDBFactory){
    var F = IDBFactory.prototype, ab = F.open, ap = F.deleteDatabase;
    F.open = function(n, v){ return v === undefined ? ab.call(this, P + n) : ab.call(this, P + n, v); };
    F.deleteDatabase = function(n){ return ap.call(this, P + n); };
  }
  // o app de teste só enxerga o próprio modo offline e o próprio cache
  if(navigator.serviceWorker){
    var SW = navigator.serviceWorker, gr = SW.getRegistrations.bind(SW);
    SW.getRegistrations = function(){ return gr().then(function(l){ return l.filter(function(r){ return new URL(r.scope).pathname.indexOf(base) === 0; }); }); };
  }
  if(window.caches){ var ck = caches.keys.bind(caches); caches.keys = function(){ return ck().then(function(l){ return l.filter(function(n){ return n.indexOf('mtteste') === 0; }); }); }; }
  document.addEventListener('DOMContentLoaded', function(){
    var b = document.createElement('div'); b.id = 'mt-selo-teste'; b.textContent = 'TESTE';
    b.setAttribute('style', 'position:fixed;z-index:2147483000;left:0;top:42%;transform:rotate(180deg);writing-mode:vertical-rl;padding:8px 2px;border-radius:8px 0 0 8px;background:#f3a22c;color:#1d1303;font:700 9px/1.2 system-ui,sans-serif;letter-spacing:.08em;pointer-events:none;opacity:.9');
    document.body.appendChild(b);
    var g = document.getElementById('google-btn'); if(!g) return;
    var n = document.createElement('p'); n.setAttribute('role', 'note'); n.setAttribute('style', 'margin:0 0 14px;padding:12px 14px;border-radius:14px;border:1.5px solid #f3a22c;font-size:14px;line-height:1.45');
    n.textContent = 'Versão de teste. Crie uma conta separada: o que você faz aqui é salvo no mesmo servidor do app publicado.'; g.parentNode.insertBefore(n, g);
  });
})();
