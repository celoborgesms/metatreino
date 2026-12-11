// RC 30 — modelo em JavaScript das regras de firestore.rules.social-rc30, para o Firebase SIMULADO.
// NÃO valida as regras de verdade (isso é o emulador: testes/rc30-regras-social.emulador.test.js). Serve para os
// testes do app exercitarem os fluxos com vários usuários e conferirem que o app nunca depende de uma permissão
// que as regras não dão. Só vale para os caminhos da comunidade; o resto continua como antes.
// LISTA: como no Firestore, a consulta inteira é negada se as restrições dela não garantirem a regra.
// "request.time" = o carimbo do servidor que o lote gravou (FieldValue.serverTimestamp no simulado).
(function(){
  const eu = ()=>{ const u = firebase.auth().currentUser; return u ? { uid:u.uid, email:String(u.email||'').toLowerCase() } : null; };
  const G = p=>window.__mockGet(p);
  function aut(){ const u = eu(); return !!u && !!u.email && (G('usuariosAutorizados/' + u.email) !== undefined || G('admins/' + u.email) !== undefined); }
  const txt = (v, max)=>typeof v === 'string' && v.length <= max;
  const bloqueou = (autor, uid)=>G(`perfis/${autor}/bloqueados/${uid}`) !== undefined;
  const podeLer = (p, uid)=>!!p && (p.autor === uid || (p.leitores||[]).includes(uid) || (p.publico === true && !bloqueou(p.autor, uid)));
  const keysOnly = (o, ks)=>Object.keys(o||{}).every(k=>ks.includes(k));
  const mudou = (a, d)=>{ const ks = new Set(Object.keys(a||{}).concat(Object.keys(d||{}))); return [...ks].filter(k=>JSON.stringify((a||{})[k]) !== JSON.stringify((d||{})[k])); };
  const seteq = (a, b)=>{ const A = [...new Set(a)].sort(), B = [...new Set(b)].sort(); return JSON.stringify(A) === JSON.stringify(B); };
  const ehInt = v=>Number.isInteger(v);
  const nomeOk = n=>typeof n === 'string' && /^[a-z0-9_.]{3,20}$/.test(n) && !/^[.]|[.]$|[.][.]/.test(n) && !/^(admin|administrador|adm|metatreino|meta_treino|suporte|oficial|moderador|moderacao|root|sistema|staff|equipe|treinador_oficial)/.test(n);
  const ms = t=>t && t.toMillis ? t.toMillis() : (t && t.seconds != null ? t.seconds * 1000 : null);
  const agoraServ = v=>{ const m = ms(v); return m != null && Math.abs(m - Date.now()) < 3000; };   // "== request.time"
  function noLimite(ctx, uid, campo, seg){
    const dep = ctx.depois('limites/' + uid) || {}; const ant = ctx.antes('limites/' + uid);
    if(!agoraServ(dep[campo])) return false;
    if(!ant || ant[campo] == null) return true;
    return ms(ant[campo]) < Date.now() - seg * 1000;
  }
  const _antesL = window.__mockRegrasLeitura, _antesW = window.__mockRegras;
  const SOCIAL = ['perfis','nomesUsuario','posts','limites'];
  // ---------------- leitura ----------------
  window.__mockRegrasLeitura = function(tipo, path, q, ctx){
    const p = path.split('/'); const u = eu();
    if(!SOCIAL.includes(p[0])) return typeof _antesL === 'function' ? _antesL(tipo, path, q, ctx) : null;
    if(!aut()) return 'leitura social sem conta autorizada: ' + path;
    const uid = u.uid; const lim = q && q.lim;
    if(tipo === 'get'){
      if(p[0] === 'nomesUsuario') return null;
      if(p[0] === 'limites') return p[1] === uid ? null : 'limites de outro';
      if(p[0] === 'perfis' && p.length === 2) return (p[1] === uid || !bloqueou(p[1], uid)) ? null : 'perfil de quem te bloqueou';
      if(p[0] === 'perfis' && p[2] === 'seguidores') return (uid === p[1] || uid === p[3]) ? null : 'ler seguidor de outro';
      if(p[0] === 'perfis' && p[2] === 'vitrine'){ if(uid === p[1]) return null; const P = G('perfis/' + p[1]); return (P && P.privado === false && !bloqueou(p[1], uid)) ? null : 'vitrine sem permissão'; }
      if(p[0] === 'perfis' && p.length >= 4) return uid === p[1] ? null : 'ler lista de outro';
      if(p[0] === 'posts' && p.length === 2){ const d = G(path); if(d === undefined) return 'post inexistente (no Firestore real a regra usa resource.data, que é nulo → negado)'; return podeLer(d, uid) ? null : 'post sem permissão'; }
      if(p[0] === 'posts' && p[2] === 'comentarios') return podeLer(G('posts/' + p[1]), uid) ? null : 'comentário sem permissão';
      return null;
    }
    const wh = (q && q.wh) || []; const tem = (c, op, v)=>wh.some(w=>w[0] === c && w[1] === op && JSON.stringify(w[2]) === JSON.stringify(v));
    if(p[0] === 'nomesUsuario' || p[0] === 'limites') return 'listar ' + p[0];
    if(p[0] === 'perfis' && p.length === 1) return 'listar perfis (a busca é pelo @ exato)';
    if(p[0] === 'perfis'){
      if(uid !== p[1]) return 'listar lista de outro';
      const max = p[2] === 'vitrine' ? 5 : 500; return lim && lim <= max ? null : 'lista sem limite';
    }
    if(p[0] === 'posts' && p.length === 1){
      if(!(lim && lim <= 30)) return 'consulta de posts sem limite <= 30';
      return (tem('autor','==',uid) || tem('leitores','array-contains',uid)) ? null : 'consulta de posts que as regras não garantem';
    }
    if(p[0] === 'posts' && p[2] === 'comentarios') return (lim && lim <= 100 && podeLer(G('posts/' + p[1]), uid)) ? null : 'listar comentários sem permissão';
    return null;
  };
  // ---------------- gravação ----------------
  window.__mockRegras = function(lista, ctx){
    const u = eu();
    for(const it of lista){
      const p = it.path.split('/'); if(!SOCIAL.includes(p[0])) continue;
      if(!aut()) return 'gravação social sem conta autorizada: ' + it.path;
      const uid = u.uid; const d = it.depois; let a = it.antes;
      if(a === undefined && d === undefined) a = {};   // apagar o que já não existe: vale a regra de apagar
      const cria = a === undefined && d !== undefined, apaga = d === undefined && a !== undefined, muda = a !== undefined && d !== undefined;
      const r = (ok, msg)=>ok ? null : msg + ' (' + it.path + ')';
      let e = null;
      if(p[0] === 'limites'){
        if(apaga) e = r(p[1] === uid, 'apagar limites de outro');
        else { const ks = cria ? Object.keys(d) : mudou(a, d); e = r(p[1] === uid && keysOnly(d, ['post','com']) && ks.every(k=>agoraServ(d[k])), 'limites forjados'); }
      } else if(p[0] === 'nomesUsuario'){
        if(cria) e = r(nomeOk(p[1]) && keysOnly(d, ['uid']) && d.uid === uid, 'criar @');
        else if(apaga) e = r(a.uid === uid, 'apagar @ de outro');
        else e = 'mudar @';
      } else if(p[0] === 'perfis' && p.length === 2){
        if(apaga) e = r(p[1] === uid, 'apagar perfil de outro');
        else e = r(p[1] === uid && keysOnly(d, ['nome','usuario','usuarioMin','privado','nivel','titulo','criadoEm','atualizadoEm'])
          && txt(d.nome, 40) && d.nome.length > 0 && nomeOk(d.usuario) && d.usuarioMin === d.usuario && typeof d.privado === 'boolean'
          && ehInt(d.nivel) && d.nivel >= 1 && txt(d.titulo, 30) && ((ctx.depois('nomesUsuario/' + d.usuario)||{}).uid === uid), 'gravar perfil');
      } else if(p[0] === 'perfis' && p[2] === 'seguidores'){
        const dono = p[1], fid = p[3];
        if(cria){
          const alvo = ctx.antes('perfis/' + dono);
          e = r(uid === fid && fid !== dono && !bloqueou(dono, fid) && ctx.antes('perfis/' + fid) !== undefined && !!alvo
            && keysOnly(d, ['fid','status','em','nome','usuario']) && d.fid === fid && ehInt(d.em) && txt(d.nome, 40) && txt(d.usuario, 20)
            && d.status === (alvo.privado ? 'pendente' : 'aceito'), 'pedir para seguir');
        } else if(muda) e = r(uid === dono && mudou(a, d).every(k=>k === 'status') && a.status === 'pendente' && d.status === 'aceito', 'aprovar seguidor');
        else e = r(uid === dono || uid === fid, 'apagar seguidor');
      } else if(p[0] === 'perfis' && p[2] === 'seguindo'){
        if(apaga) e = r(uid === p[1], 'apagar seguindo de outro');
        else e = r(uid === p[1] && keysOnly(d, ['alvo','em','nome','usuario']) && d.alvo === p[3] && txt(d.nome, 40) && txt(d.usuario, 20), 'gravar seguindo');
      } else if(p[0] === 'perfis' && p[2] === 'bloqueados'){
        if(apaga) e = r(uid === p[1], 'desbloquear por outro');
        else e = r(cria && uid === p[1] && p[3] !== uid && keysOnly(d, ['em']), 'bloquear');
      } else if(p[0] === 'perfis' && p[2] === 'vitrine'){
        if(apaga) e = r(uid === p[1], 'apagar vitrine de outro');
        else e = r(uid === p[1] && p[3] === 'ids' && keysOnly(d, ['ids','em']) && Array.isArray(d.ids) && d.ids.length <= 30, 'gravar vitrine');
      } else if(p[0] === 'perfis' && p[2] === 'meusComentarios'){
        if(apaga) e = r(uid === p[1], 'apagar índice de outro');
        else e = r(cria && uid === p[1] && keysOnly(d, ['post','com']) && txt(d.post, 80) && txt(d.com, 80), 'gravar índice');
      } else if(p[0] === 'posts' && p.length === 2){
        if(cria){
          const perf = ctx.antes('perfis/' + uid) || {};
          e = r(d.autor === uid && keysOnly(d, ['autor','nome','usuario','tipo','titulo','resumo','legenda','em','criadoEm','leitores','publico','curtidas'])
            && ['musculacao','corrida','caminhada','bike'].includes(d.tipo) && txt(d.titulo, 80) && txt(d.legenda, 280) && txt(d.nome, 40) && txt(d.usuario, 20)
            && d.resumo && typeof d.resumo === 'object' && keysOnly(d.resumo, ['min','series','exercicios','nomes','km','ritmo','vel','rota'])
            && (d.resumo.rota === undefined || (Array.isArray(d.resumo.rota) && d.resumo.rota.length <= 400))
            && Array.isArray(d.leitores) && d.leitores.length <= 500 && Array.isArray(d.curtidas) && d.curtidas.length === 0
            && typeof d.publico === 'boolean' && d.publico === !perf.privado && ehInt(d.em) && ehInt(d.criadoEm), 'criar post')
            || r(noLimite(ctx, uid, 'post', 60), 'limite de publicações (servidor)');
        } else if(apaga) e = r(uid === a.autor, 'apagar post de outro');
        else {
          const ks = mudou(a, d); const L0 = a.leitores||[], L1 = d.leitores||[], C0 = a.curtidas||[], C1 = d.curtidas||[];
          const autor = uid === a.autor && ks.every(k=>['leitores','legenda','publico','nome','usuario'].includes(k)) && L1.length <= 500 && txt(d.legenda, 280);
          const nada = ks.length === 0 && podeLer(a, uid);
          const curte = podeLer(a, uid) && ks.every(k=>k === 'curtidas') && (
            (!C0.includes(uid) && seteq(C1, C0.concat([uid])) && C1.length === C0.length + 1) ||
            (C0.includes(uid) && seteq(C1, C0.filter(x=>x !== uid)) && C1.length === C0.length - 1));
          const sai = L0.includes(uid) && ks.every(k=>k === 'leitores') && seteq(L1, L0.filter(x=>x !== uid));
          const segueOk = (G(`perfis/${a.autor}/seguidores/${uid}`)||{}).status === 'aceito' && !bloqueou(a.autor, uid);
          const entra = !L0.includes(uid) && segueOk && ks.every(k=>k === 'leitores') && seteq(L1, L0.concat([uid])) && L1.length === L0.length + 1;
          e = r(nada || autor || curte || sai || entra, 'alterar post');
        }
      } else if(p[0] === 'posts' && p[2] === 'comentarios'){
        const post = ctx.antes('posts/' + p[1]);
        if(cria) e = r(d.autor === uid && podeLer(post, uid) && keysOnly(d, ['autor','nome','usuario','texto','em']) && typeof d.texto === 'string' && d.texto.length >= 1 && d.texto.length <= 300 && txt(d.nome, 40) && txt(d.usuario, 20) && ehInt(d.em), 'comentar')
          || r(noLimite(ctx, uid, 'com', 5), 'limite de comentários (servidor)');
        else if(apaga) e = r(uid === a.autor || (post && uid === post.autor), 'apagar comentário');
        else e = 'editar comentário';
      }
      if(e) return e;
    }
    return typeof _antesW === 'function' ? _antesW(lista, ctx) : null;
  };
})();
