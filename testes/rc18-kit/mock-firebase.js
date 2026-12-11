// Firebase simulado para os testes do MetaTreino (RC 18).
// Recriado porque o ZIP incremental da RC 17 não trazia o testes/mock-firebase.js.
// Mesma interface usada pelos testes antigos: window.__MOCK_USER, __MOCK_SEM_DOC, __MOCK_LOGGED_OUT, __mockFS.
// Fiel ao Firestore onde importa para achar erro de verdade:
//  - recusa array dentro de array ("Nested arrays are not supported") e undefined, como o SDK real;
//  - devolve sempre uma CÓPIA dos dados (nunca o mesmo objeto do app);
//  - FieldValue.delete / serverTimestamp / arrayUnion / arrayRemove / increment; update com caminho "a.b".
// A "nuvem" fica em localStorage (__mockFS) para sobreviver a recarregar a página, como a nuvem real.
(function(){
  const LS = '__mockFS';
  let FS = {};
  try{ FS = JSON.parse(localStorage.getItem(LS) || '{}'); }catch(e){ FS = {}; }
  const persist = ()=>{ try{ localStorage.setItem(LS, JSON.stringify(FS, (k,v)=> v && v.__ts ? v : v)); }catch(e){} };
  window.__mockFS = new Proxy(FS, { set(o,k,v){ o[k]=v; persist(); return true; }, deleteProperty(o,k){ delete o[k]; persist(); return true; } });
  window.__mockLog = [];
  const ouvintes = [];   // {tipo:'doc'|'col', path, cb}
  class Timestamp {
    constructor(s, ns){ this.seconds = s; this.nanoseconds = ns||0; this.__ts = 1; }
    toMillis(){ return this.seconds*1000 + Math.round(this.nanoseconds/1e6); }
    toDate(){ return new Date(this.toMillis()); }
    static now(){ return Timestamp.fromMillis(Date.now()); }
    static fromMillis(ms){ return new Timestamp(Math.floor(ms/1000), (ms%1000)*1e6); }
    static fromDate(d){ return Timestamp.fromMillis(d.getTime()); }
  }
  const S = (t, v)=>({ __sent:t, v });
  const FieldValue = { delete:()=>S('del'), serverTimestamp:()=>S('ts'), arrayUnion:(...v)=>S('au', v), arrayRemove:(...v)=>S('ar', v), increment:n=>S('inc', n) };
  function valida(v, caminho, dentroArray){
    if(v === undefined) throw new Error(`Function setDoc() called with invalid data. Unsupported field value: undefined (found in field ${caminho})`);
    if(Array.isArray(v)){ if(dentroArray) throw new Error(`Function setDoc() called with invalid data. Nested arrays are not supported (found in field ${caminho})`); v.forEach((x,i)=>valida(x, caminho, true)); return; }
    if(v && typeof v === 'object' && !v.__sent && !(v instanceof Timestamp)) Object.keys(v).forEach(k=>valida(v[k], caminho ? caminho+'.'+k : k, false));
    if(typeof v === 'number' && !isFinite(v)) return;   // NaN é aceito pelo Firestore
  }
  function clona(v){
    if(v instanceof Timestamp) return new Timestamp(v.seconds, v.nanoseconds);
    if(v && v.__ts) return new Timestamp(v.seconds, v.nanoseconds);
    if(Array.isArray(v)) return v.map(clona);
    if(v && typeof v === 'object'){ const o = {}; Object.keys(v).forEach(k=>o[k]=clona(v[k])); return o; }
    return v;
  }
  function aplicaSent(atual, v){
    if(v && v.__sent){
      if(v.__sent === 'ts') return Timestamp.now();
      if(v.__sent === 'au'){ const a = Array.isArray(atual) ? atual.slice() : []; v.v.forEach(x=>{ if(!a.some(y=>JSON.stringify(y)===JSON.stringify(x))) a.push(x); }); return a; }
      if(v.__sent === 'ar'){ const a = Array.isArray(atual) ? atual.slice() : []; return a.filter(y=>!v.v.some(x=>JSON.stringify(y)===JSON.stringify(x))); }
      if(v.__sent === 'inc') return (typeof atual === 'number' ? atual : 0) + v.v;
    }
    if(v && typeof v === 'object' && !Array.isArray(v) && !(v instanceof Timestamp)){
      const o = {}; Object.keys(v).forEach(k=>{ const r = aplicaSent(atual && atual[k], v[k]); if(!(v[k] && v[k].__sent === 'del')) o[k] = r; }); return o;
    }
    return clona(v);
  }
  function mescla(base, novo){
    const o = Object.assign({}, base||{});
    Object.keys(novo).forEach(k=>{
      const v = novo[k];
      if(v && v.__sent === 'del'){ delete o[k]; return; }
      if(v && typeof v === 'object' && !Array.isArray(v) && !v.__sent && !(v instanceof Timestamp) && o[k] && typeof o[k] === 'object' && !Array.isArray(o[k])) o[k] = mescla(o[k], v);
      else o[k] = aplicaSent(o[k], v);
    });
    return o;
  }
  function avisa(path){
    const pai = path.split('/').slice(0,-1).join('/');
    setTimeout(()=>ouvintes.slice().forEach(l=>{
      try{ if(l.tipo === 'doc' && l.path === path) l.cb(snapDoc(path)); else if(l.tipo === 'col' && l.path === pai) l.cb(snapCol(l.q)); }catch(e){ console.log('mock ouvinte', e); }
    }), 0);
  }
  window.__mockAvisa = function(path){ persist(); avisa(path); };
  function snapDoc(path){
    const d = FS[path]; const id = path.split('/').pop();
    return { id, exists: d !== undefined, ref: new DocRef(path), data: ()=> d === undefined ? undefined : clona(d), get: k=> d === undefined ? undefined : clona(k.split('.').reduce((o,p)=>o==null?o:o[p], d)), metadata:{ fromCache:false, hasPendingWrites:false } };
  }
  function filhos(col){ const n = col.split('/').length + 1; return Object.keys(FS).filter(k=>k.startsWith(col + '/') && k.split('/').length === n); }
  function snapCol(q){
    let docs = filhos(q.path).map(snapDoc);
    (q.wh||[]).forEach(([c, op, v])=>{ docs = docs.filter(d=>{ const x = d.get(c); if(op==='=='||op==='===') return JSON.stringify(x)===JSON.stringify(v); if(op==='>=') return x>=v; if(op==='<=') return x<=v; if(op==='>') return x>v; if(op==='<') return x<v; if(op==='array-contains') return Array.isArray(x)&&x.includes(v); if(op==='in') return v.includes(x); return true; }); });
    // RC 30: sem orderBy, o Firestore devolve na ordem do id do documento; startAfter(documento) continua dali
    if(!q.ob) docs.sort((a,b)=>a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
    if(q.depoisDe != null && !q.ob) docs = docs.filter(d=>d.id > q.depoisDe);
    if(q.ob){ const [c, dir] = q.ob; const val = d=>{ const x = d.get(c); return x && x.toMillis ? x.toMillis() : x; }; docs.sort((a,b)=>(val(a)>val(b)?1:val(a)<val(b)?-1:0)*(dir==='desc'?-1:1)); }
    if(q.lim) docs = docs.slice(0, q.lim);
    return { docs, size: docs.length, empty: !docs.length, forEach: f=>docs.forEach(f), docChanges: ()=>docs.map(d=>({ type:'added', doc:d })), metadata:{ fromCache:false } };
  }
  const atraso = ()=>new Promise(r=>setTimeout(r, window.__mockAtraso || 5));
  // RC 19: gravações aplicadas de forma ATÔMICA (lote/transação inteira ou nada) e, se o teste instalar
  // window.__mockRegras(lista), conferidas como as regras do Firestore: devolve texto => permission-denied.
  function _upd(path, d){
    if(FS[path] === undefined) throw Object.assign(new Error('No document to update: ' + path), { code:'not-found' });
    const plano = {}; Object.keys(d).forEach(k=>{ const ps = k.split('.'); let o = plano; ps.slice(0,-1).forEach(p=>{ o[p] = o[p] && typeof o[p]==='object' && !o[p].__sent ? o[p] : {}; o = o[p]; }); o[ps[ps.length-1]] = d[k]; });
    valida(plano, '', false);
    const base = clona(FS[path]);
    Object.keys(d).forEach(k=>{ const ps = k.split('.'); let o = base; ps.slice(0,-1).forEach(p=>{ if(!o[p] || typeof o[p] !== 'object') o[p] = {}; o = o[p]; }); const ult = ps[ps.length-1]; const v = d[k]; if(v && v.__sent === 'del') delete o[ult]; else o[ult] = aplicaSent(o[ult], v); });
    FS[path] = base;
  }
  function aplicaAtomico(ops){   // ops: [{tipo:'set'|'update'|'delete', path, d, o}]
    const antes = {}; ops.forEach(op=>{ if(!(op.path in antes)) antes[op.path] = FS[op.path] === undefined ? undefined : clona(FS[op.path]); });
    const volta = ()=>{ Object.keys(antes).forEach(k=>{ if(antes[k] === undefined) delete FS[k]; else FS[k] = antes[k]; }); };
    try{
      ops.forEach(op=>{
        window.__mockLog.push([op.tipo, op.path]);
        if(op.tipo === 'set'){ valida(op.d, '', false); FS[op.path] = op.o && op.o.merge ? mescla(FS[op.path], op.d) : aplicaSent(undefined, op.d); }
        else if(op.tipo === 'update') _upd(op.path, op.d);
        else delete FS[op.path];
      });
      if(typeof window.__mockRegras === 'function'){
        const lista = Object.keys(antes).map(k=>({ path:k, antes:antes[k], depois: FS[k] === undefined ? undefined : clona(FS[k]), tipos: ops.filter(o=>o.path===k).map(o=>o.tipo) }));
        const r = window.__mockRegras(lista, { antes:k=>(k in antes ? antes[k] : (FS[k] === undefined ? undefined : clona(FS[k]))), depois:k=>(FS[k] === undefined ? undefined : clona(FS[k])) });
        if(r){ (window.__mockNegados = window.__mockNegados || []).push(r); throw Object.assign(new Error('Missing or insufficient permissions. (' + r + ')'), { code:'permission-denied' }); }
      }
    }catch(e){ volta(); throw e; }
    persist(); Object.keys(antes).forEach(avisa);
  }
  window.__mockAplicaAtomico = aplicaAtomico;
  function _leit(tipo, path, q){ if(typeof window.__mockRegrasLeitura !== 'function') return; const r = window.__mockRegrasLeitura(tipo, path, q, { doc:p=>FS[p] === undefined ? undefined : clona(FS[p]), resultado:()=>snapCol(q).docs.map(d=>({ path:q.path + '/' + d.id, data:d.data() })) }); if(r){ (window.__mockNegados = window.__mockNegados || []).push(r); throw Object.assign(new Error('Missing or insufficient permissions. (' + r + ')'), { code:'permission-denied' }); } }
  class DocRef {
    constructor(path){ this.path = path; this.id = path.split('/').pop(); }
    collection(n){ return new ColRef(this.path + '/' + n); }
    get parent(){ return new ColRef(this.path.split('/').slice(0,-1).join('/')); }
    async get(){ await atraso(); if(window.__MOCK_OFFLINE) throw Object.assign(new Error('offline'), { code:'unavailable' }); _leit('get', this.path); return snapDoc(this.path); }
    async set(d, op){ valida(d, '', false); await atraso(); aplicaAtomico([{ tipo:'set', path:this.path, d, o:op }]); }
    // update troca o valor do caminho inteiro (não mescla objetos internos, como o Firestore)
    async update(d){ await atraso(); aplicaAtomico([{ tipo:'update', path:this.path, d }]); }
    async delete(){ await atraso(); aplicaAtomico([{ tipo:'delete', path:this.path }]); }
    onSnapshot(a, b, c){ const cb = typeof a === 'function' ? a : b; const l = { tipo:'doc', path:this.path, cb }; ouvintes.push(l); setTimeout(()=>{ try{ cb(snapDoc(this.path)); }catch(e){ console.log(e); } }, 10); return ()=>{ const i = ouvintes.indexOf(l); if(i>=0) ouvintes.splice(i,1); }; }
  }
  class ColRef {
    constructor(path, q){ this.path = path; this.id = path.split('/').pop(); this.q = Object.assign({ path }, q||{}); }
    doc(id){ return new DocRef(this.path + '/' + (id || ('auto' + Math.random().toString(36).slice(2,12)))); }
    async add(d){ const r = this.doc(); await r.set(d); return r; }
    where(c, op, v){ return new ColRef(this.path, Object.assign({}, this.q, { wh:(this.q.wh||[]).concat([[c,op,v]]) })); }
    orderBy(c, dir){ return new ColRef(this.path, Object.assign({}, this.q, { ob:[c, dir] })); }
    limit(n){ return new ColRef(this.path, Object.assign({}, this.q, { lim:n })); }
    startAfter(x){ const id = x && (x.id != null ? x.id : x); return new ColRef(this.path, Object.assign({}, this.q, { depoisDe:id })); }
    async get(){ await atraso(); _leit('list', this.path, this.q); return snapCol(this.q); }
    onSnapshot(a, b){ const cb = typeof a === 'function' ? a : b; const l = { tipo:'col', path:this.path, q:this.q, cb }; ouvintes.push(l); setTimeout(()=>cb(snapCol(this.q)), 10); return ()=>{ const i = ouvintes.indexOf(l); if(i>=0) ouvintes.splice(i,1); }; }
  }
  const fsInst = {
    collection: p=>new ColRef(p), doc: p=>new DocRef(p),
    enablePersistence: ()=>Promise.resolve(),
    batch(){ const ops = []; return { set:(r,d,o)=>{ ops.push({ tipo:'set', path:r.path, d, o }); }, update:(r,d)=>{ ops.push({ tipo:'update', path:r.path, d }); }, delete:r=>{ ops.push({ tipo:'delete', path:r.path }); }, commit: async ()=>{ await atraso(); if(window.__MOCK_OFFLINE) throw Object.assign(new Error('offline'), { code:'unavailable' }); aplicaAtomico(ops); } }; },
    // transação como a do SDK: lê, junta as gravações, confere se o que foi lido mudou (se mudou, roda de novo, até 5x)
    runTransaction: async f=>{
      for(let tent = 0; tent < 5; tent++){
        const lidos = {}, ops = [];
        const tx = { get: async r=>{ const s = await r.get(); lidos[r.path] = JSON.stringify(FS[r.path] === undefined ? null : FS[r.path]); return s; },
          set:(r,d,o)=>{ ops.push({ tipo:'set', path:r.path, d, o }); return tx; }, update:(r,d)=>{ ops.push({ tipo:'update', path:r.path, d }); return tx; }, delete:r=>{ ops.push({ tipo:'delete', path:r.path }); return tx; } };
        const res = await f(tx);
        await atraso();
        if(Object.keys(lidos).some(k=>JSON.stringify(FS[k] === undefined ? null : FS[k]) !== lidos[k])){ window.__mockRetentativas = (window.__mockRetentativas||0) + 1; continue; }
        if(ops.length) aplicaAtomico(ops);
        return res;
      }
      throw Object.assign(new Error('Transaction failed: too much contention'), { code:'aborted' });
    },
    settings(){}, clearPersistence: ()=>Promise.resolve(), terminate: ()=>Promise.resolve()
  };
  // ---------- auth ----------
  const authOuvintes = [];
  function mkUser(u){
    if(!u) return null;
    return Object.assign({ providerData:[{ providerId:'google.com', email:u.email }], isAnonymous:false, metadata:{ creationTime: new Date(Date.now()-30*864e5).toUTCString(), lastSignInTime: new Date().toUTCString() } }, u, {
      getIdToken: async ()=> 'token-' + u.uid,
      getIdTokenResult: async ()=>({ claims:{ email_verified: window.__MOCK_TOKEN_VERIFICADO !== false && u.emailVerified !== false, email:u.email }, token:'token-'+u.uid }),
      reload: async ()=>{},
      // RC 27 (complemento): exclusão do login de verdade no simulado — o uid excluído não entra mais
      // (a não ser que o teste crie a conta de novo com __MOCK_RECRIA). Falhas simuláveis:
      // __MOCK_AUTH_DELETE_ERRO = 'auth/requires-recent-login' | 'auth/network-request-failed'; __MOCK_REAUTH_ERRO = código.
      delete: async ()=>{
        window.__mockLog.push({ op:'auth.delete', uid:u.uid });
        if(window.__MOCK_AUTH_DELETE_ERRO){ const c = window.__MOCK_AUTH_DELETE_ERRO; if(window.__MOCK_AUTH_DELETE_UMA) window.__MOCK_AUTH_DELETE_ERRO = null; throw Object.assign(new Error(c), { code:c }); }
        try{ const L = JSON.parse(localStorage.getItem('__mockAuthExcluidos') || '[]'); L.push(u.uid); localStorage.setItem('__mockAuthExcluidos', JSON.stringify(L)); }catch(e){}
        authInst.currentUser = null; authOuvintes.forEach(cb=>setTimeout(()=>cb(null), 0));
      },
      reauthenticateWithPopup: async ()=>{ window.__mockLog.push({ op:'auth.reauth', tipo:'popup' }); if(window.__MOCK_REAUTH_ERRO) throw Object.assign(new Error(window.__MOCK_REAUTH_ERRO), { code:window.__MOCK_REAUTH_ERRO }); return { user: authInst.currentUser }; },
      reauthenticateWithCredential: async ()=>{ window.__mockLog.push({ op:'auth.reauth', tipo:'senha' }); if(window.__MOCK_REAUTH_ERRO) throw Object.assign(new Error(window.__MOCK_REAUTH_ERRO), { code:window.__MOCK_REAUTH_ERRO }); return { user: authInst.currentUser }; },
      linkWithCredential: async ()=>({ user: authInst.currentUser }), linkWithPopup: async ()=>({ user: authInst.currentUser }),
      sendEmailVerification: async ()=>{}, updateProfile: async ()=>{}
    });
  }
  const authInst = {
    currentUser: null,
    onAuthStateChanged(cb){ authOuvintes.push(cb); setTimeout(()=>cb(this.currentUser), 30); return ()=>{}; },
    onIdTokenChanged(cb){ return ()=>{}; },
    setPersistence: ()=>Promise.resolve(),
    getRedirectResult: ()=>Promise.resolve({ user:null }),
    signInWithPopup: async ()=>({ user: authInst.currentUser }),
    signInWithRedirect: async ()=>{},
    signInWithCredential: async ()=>({ user: authInst.currentUser }),
    signInWithEmailAndPassword: async ()=>({ user: authInst.currentUser }),
    createUserWithEmailAndPassword: async ()=>({ user: authInst.currentUser }),
    sendPasswordResetEmail: async ()=>{},
    fetchSignInMethodsForEmail: async ()=>['google.com'],
    useDeviceLanguage(){}, languageCode:'pt-BR',
    __reemitir(){ authOuvintes.forEach(cb=>setTimeout(()=>cb(this.currentUser), 0)); },
    async signOut(){ this.currentUser = null; authOuvintes.forEach(cb=>setTimeout(()=>cb(null), 0)); }
  };
  function Provider(){ this.addScope = ()=>{}; this.setCustomParameters = ()=>{}; }
  Provider.credential = ()=>({}); Provider.credentialFromError = ()=>null; Provider.PROVIDER_ID = 'google.com';
  const authFn = ()=>authInst;
  authFn.GoogleAuthProvider = Provider; authFn.EmailAuthProvider = { credential:()=>({}) }; authFn.Auth = { Persistence:{ LOCAL:'local', SESSION:'session', NONE:'none' } };
  const fsFn = ()=>fsInst; fsFn.FieldValue = FieldValue; fsFn.Timestamp = Timestamp; fsFn.FieldPath = { documentId:()=>'__id' };
  window.firebase = { initializeApp(){ return {}; }, apps:[], auth: authFn, firestore: fsFn,
    functions: ()=>({ httpsCallable: ()=>async ()=>{ throw Object.assign(new Error('sem função'), { code:'not-found' }); } }) };
  // usuário de teste: o padrão é uma conta comum já logada
  setTimeout(()=>{}, 0);
  const u = window.__MOCK_LOGGED_OUT ? null : (window.__MOCK_USER || { uid:'aluno1', displayName:'Aluno Teste', email:'aluno1@example.com', emailVerified:true });
  let _excluido = false;
  try{ _excluido = !!u && JSON.parse(localStorage.getItem('__mockAuthExcluidos') || '[]').includes(u.uid); }catch(e){}
  if(_excluido && window.__MOCK_RECRIA){ try{ localStorage.setItem('__mockAuthExcluidos', JSON.stringify(JSON.parse(localStorage.getItem('__mockAuthExcluidos')||'[]').filter(x=>x!==u.uid))); }catch(e){} _excluido = false; }
  authInst.currentUser = _excluido ? null : mkUser(u);
  // RC 29.2: trocar de usuário no meio do teste (vários alunos na mesma nuvem simulada)
  window.__mockTrocaUsuario = function(nu){ authInst.currentUser = nu ? mkUser(nu) : null; };
  window.__mockGet = p=>FS[p] === undefined ? undefined : clona(FS[p]);
  window.__mockSet = (p, d)=>{ if(d === undefined) delete FS[p]; else FS[p] = d; persist(); };
  if(u && window.__MOCK_DOCS) Object.keys(window.__MOCK_DOCS).forEach(k=>{ FS[k] = window.__MOCK_DOCS[k]; });
  // acesso liberado (o app confere usuariosAutorizados)
  if(u && !window.__MOCK_SEM_DOC && !window.__MOCK_NEGA_AUTORIZACAO && !FS['usuariosAutorizados/' + u.email]) FS['usuariosAutorizados/' + u.email] = { plano:'premium', active:true, premiumAte: Date.now() + 365*864e5 };
  persist();
})();
