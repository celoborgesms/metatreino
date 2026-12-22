// Espelho em JavaScript das regras de firestore.rules.cupons-rc19 (SÓ PARA TESTE, no Firebase simulado).
// Não substitui o emulador: confere que o app grava exatamente o que as regras pedem e que tentativas de
// manipulação (pelo console) seriam recusadas pela MESMA lógica. Cada função aqui = uma condição das regras.
(function(){
  const DIA = 86400000;
  const ms = v => v == null ? 0 : (typeof v === 'number' ? v : (v.toMillis ? v.toMillis() : (v.seconds != null ? v.seconds*1000 : 0)));
  const ehTs = v => !!(v && (v.toMillis || v.__ts));
  const auth = ()=>{ const u = window.__MOCK_USER; if(!u || window.__MOCK_LOGGED_OUT) return null; return { uid:u.uid, email:String(u.email||'').toLowerCase(), verificado: u.emailVerified !== false && window.__MOCK_TOKEN_VERIFICADO !== false }; };
  const logado = ()=>{ const a = auth(); return !!(a && a.email && a.verificado); };
  const admin = (get)=>{ const a = auth(); if(!logado()) return false; if(a.email === String(window.__MOCK_PRINCIPAL||'').toLowerCase()) return true; const d = get('admins/' + a.email); return !!(d && d.ativo === true); };
  const agoraOk = t => ehTs(t) && Math.abs(ms(t) - Date.now()) < 3000;   // == request.time (serverTimestamp)
  const valido = c => c && c.status === 'ativo' && Date.now() >= c.inicio && (c.fim == null || Date.now() <= c.fim);
  const soChaves = (o, ks) => Object.keys(o||{}).every(k=>ks.includes(k));
  const mudou = (a, b) => { const ks = new Set([...Object.keys(a||{}), ...Object.keys(b||{})]); return [...ks].filter(k=>JSON.stringify((a||{})[k]) !== JSON.stringify((b||{})[k])); };
  function base(a){ a = a || {}; const agora = Date.now();
    const prem = a.plano === 'premium' && a.premiumAte != null ? ms(a.premiumAte) : 0;
    const ini = a.testeInicio != null ? ms(a.testeInicio) : (a.addedAt != null ? ms(a.addedAt) : 0);
    const teste = a.plano === 'teste' && ini > 0 ? ini + 30*DIA : 0;
    return Math.max(agora, prem, teste); }
  const impede = a => (a||{}).bloqueado === true || (a && a.plano === 'premium' && a.premiumAte == null) || (a && a.plano == null && a.active === true && a.expiresAt == null);
  function beneficioOk(email, a, nova, X){
    const cod = nova.cupomPromo; if(typeof cod !== 'string') return 'conta: sem cupomPromo';
    const c = X.antes('cuponsPromo/' + cod); if(!c) return 'conta: cupom inexistente';
    if(nova.plano !== 'premium') return 'conta: plano';
    if(!agoraOk(nova.cupomPromoEm)) return 'conta: cupomPromoEm != request.time';
    if(!Number.isInteger(nova.premiumAte)) return 'conta: premiumAte não é int';
    if(!(nova.premiumAte > Date.now())) return 'conta: premiumAte no passado';
    if(nova.premiumAte > base(a) + c.dias*DIA + 300000) return 'conta: premiumAte maior que o permitido';
    if(X.antes(`cuponsPromo/${cod}/usos/${email}`)) return 'conta: já usou';
    if(!X.depois(`cuponsPromo/${cod}/usos/${email}`)) return 'conta: sem registro de uso';
    if(impede(a)) return 'conta: vitalício ou bloqueada';
    if(/@aluno[.]metatreino[.]app$/.test(email)) return 'conta: conta do treinador';
    return '';
  }
  window.__mockRegras = function(lista, X){
    for(const it of lista){
      const ps = it.path.split('/'); const a = auth();
      // ---- cuponsPromo/{cod}
      if(ps[0] === 'cuponsPromo' && ps.length === 2){
        const cod = ps[1], r = it.antes, n = it.depois;
        if(!r && n){   // create
          if(!admin(X.antes)) return 'cupom: criar sem ser admin';
          if(!/^[A-Z0-9]{3,20}$/.test(cod)) return 'cupom: código inválido';
          if(!soChaves(n, ['codigo','dias','limite','usos','inicio','fim','status','criadoEm'])) return 'cupom: campos extras';
          if(n.codigo !== cod || !Number.isInteger(n.dias) || n.dias < 1 || n.dias > 365) return 'cupom: dias/código';
          if(!(n.limite == null || (Number.isInteger(n.limite) && n.limite >= 1 && n.limite <= 100000))) return 'cupom: limite';
          if(n.usos !== 0 || !Number.isInteger(n.inicio) || !(n.fim == null || (Number.isInteger(n.fim) && n.fim > n.inicio)) || n.status !== 'ativo' || !agoraOk(n.criadoEm)) return 'cupom: dados iniciais';
          continue;
        }
        if(r && !n){ if(!(admin(X.antes) && r.usos === 0)) return 'cupom: apagar'; continue; }
        if(r && n){
          const m = mudou(r, n);
          const okAdmin = admin(X.antes) && r.status !== 'arquivado' && m.every(k=>['status','fim','limite','atualizadoEm','arquivadoEm'].includes(k))
            && ['ativo','cancelado','arquivado'].includes(n.status) && (n.fim == null || (Number.isInteger(n.fim) && n.fim > r.inicio))
            && (n.limite == null || (Number.isInteger(n.limite) && n.limite >= r.usos && n.limite <= 100000));
          const okAluno = logado() && m.every(k=>k === 'usos') && n.usos === r.usos + 1 && valido(r) && (r.limite == null || n.usos <= r.limite)
            && !X.antes(`cuponsPromo/${cod}/usos/${a.email}`) && !!X.depois(`cuponsPromo/${cod}/usos/${a.email}`)
            && ((X.depois('usuariosAutorizados/' + a.email)||{}).cupomPromo === cod);
          if(!okAdmin && !okAluno) return 'cupom: atualização recusada';
          continue;
        }
      }
      // ---- cuponsPromo/{cod}/usos/{email}
      if(ps[0] === 'cuponsPromo' && ps.length === 4 && ps[2] === 'usos'){
        const cod = ps[1], email = ps[3], r = it.antes, n = it.depois;
        if(r) return 'uso: registro é permanente';
        if(!n) continue;
        const c0 = X.antes('cuponsPromo/' + cod), c1 = X.depois('cuponsPromo/' + cod), conta = X.depois('usuariosAutorizados/' + email) || {};
        if(!logado() || email !== a.email) return 'uso: e-mail diferente do login';
        if(!soChaves(n, ['email','uid','codigo','dias','premiumAte','em'])) return 'uso: campos extras';
        if(n.email !== email || n.uid !== a.uid || n.codigo !== cod || !c0 || n.dias !== c0.dias || !agoraOk(n.em)) return 'uso: dados';
        if(!valido(c0)) return 'uso: cupom inválido agora';
        if(!c1 || c1.usos !== c0.usos + 1) return 'uso: contador';
        if(conta.cupomPromo !== cod || conta.premiumAte !== n.premiumAte) return 'uso: conta não confere';
        continue;
      }
      // ---- usuariosAutorizados/{email}: só o caso do cupom promocional (o resto segue as regras atuais)
      if(ps[0] === 'usuariosAutorizados' && ps.length === 2){
        const email = ps[1], r = it.antes, n = it.depois;
        if(admin(X.antes)) continue;
        const toca = mudou(r, n).some(k=>k === 'cupomPromo' || k === 'cupomPromoEm');
        if(!toca) continue;   // fluxos antigos (cupom da Beta 48, teste...) não são simulados aqui
        if(!logado() || email !== a.email) return 'conta: outra pessoa';
        if(r){ if(!mudou(r, n).every(k=>['plano','premiumAte','cupomPromo','cupomPromoEm'].includes(k))) return 'conta: campos extras'; const e = beneficioOk(email, r, n, X); if(e) return e; }
        else { if(!soChaves(n, ['name','plano','premiumAte','cupomPromo','cupomPromoEm'])) return 'conta: campos extras (criar)'; const e = beneficioOk(email, {}, n, X); if(e) return e; }
      }
    }
    return '';
  };
  window.__mockRegrasLeitura = function(tipo, path){
    const ps = path.split('/'); const a = auth(); const get = k=>(window.__mockFS[k]);
    if(ps[0] === 'cuponsPromo'){
      if(ps.length === 1) return admin(get) ? '' : 'listar cupons: só admin';
      if(ps.length === 2) return logado() ? '' : 'ler cupom: precisa login verificado';
      if(ps.length === 3) return admin(get) ? '' : 'listar usos: só admin';
      if(ps.length === 4) return admin(get) || (logado() && ps[3] === a.email) ? '' : 'ler uso de outra pessoa';
    }
    return '';
  };
})();
