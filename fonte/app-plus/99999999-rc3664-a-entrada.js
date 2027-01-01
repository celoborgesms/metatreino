// =====================================================================
// RC 36.64 — ENTRADA NA CONTA sem troca de cenário e sem rolar
//  • Enquanto a conta carrega (html.restaurando), o app não sabe se a pessoa recusou o tema da temporada. Um "Ano Novo" antigo anotado no
//    aparelho entrava por um instante, no meio do dia. Agora vale o tema com que a página abriu, até a conta responder.
//  • "Entrando na sua conta…" fica parada: a página era mais alta que a tela e rolava, com um vazio embaixo.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || !document.documentElement) return;
  const R = document.documentElement, s = document.createElement('style');
  s.textContent = `html.restaurando:not(.mt-desk),html.restaurando:not(.mt-desk) body:has(#scr-auth.active){overflow:hidden!important;overscroll-behavior:none}
html.restaurando:not(.mt-desk) #scr-auth.active{position:fixed;inset:0;height:100dvh;min-height:0;overflow:hidden;touch-action:none;z-index:1}
.ab-ent{position:absolute;left:0;right:0;bottom:calc(64px + env(safe-area-inset-bottom,0px));display:flex;align-items:center;justify-content:center;gap:10px;font-size:15px;color:#fff;text-shadow:0 1px 8px rgba(0,0,0,.55);animation:abEnt .5s ease-out both}@keyframes abEnt{from{opacity:0}}`;
  document.head.appendChild(s);
  const entrando = () => R.classList.contains('restaurando'), ini = window.__mtTemaIni; if(!entrando() || !ini || typeof applyTheme !== 'function') return;
  const base = applyTheme; let pedido = null;
  if(R.getAttribute('data-theme') !== ini){ pedido = R.getAttribute('data-theme'); base.call(window, ini, true); }
  const guarda = function(t){ if(entrando() && t !== ini){ pedido = t; return; } return base.apply(this, arguments); };
  applyTheme = guarda; window.applyTheme = guarda;
  const o = new MutationObserver(() => { if(entrando()) return; o.disconnect();
    try{ if(state && state.user){ if(typeof mtTemaResolve === 'function') mtTemaResolve(); if(window.mt3623TemaAuto) mt3623TemaAuto.aplica(); } else if(pedido) base.call(window, pedido, true); }catch(e){ console.log('tema (entrada):', e); } });
  o.observe(R, { attributes:true, attributeFilter:['class'] });
})();

;// Virada local. A hora civil, e não o número de callbacks, determina cada fase.
(function(){
  if(typeof document==='undefined'||!document.body)return;
  const by=id=>document.getElementById(id), vistos=new Set();
  let timer, inicio=0, chave='', painel='';
  function fase(d){
    const ano=d.getFullYear(), dez=d.getMonth()===11&&d.getDate()===31;
    if(!dez && !(d.getMonth()===0&&d.getDate()===1))return null;
    const y=ano+Number(dez), t=Math.floor((+d-new Date(y,0,1))/1000);
    return {y,t,ritmo:t<0?'antes':t<120?'show':t<900?'curto':t<3600?'longo':d.getHours()>=5&&d.getHours()<19?'dia':'noite'};
  }
  function hora(s){
    const dois=n=>String(Math.floor(n)).padStart(2,'0');
    return dois(s/3600)+'h '+dois(s/60%60)+'min '+dois(s%60)+'s';
  }
  const css=document.createElement('style');
  css.textContent=`
html.com-cena #scr-home #home-goal .mt-relogio{color:#ffdb94!important;font-size:clamp(15px,4.3vw,18px);font-weight:750;font-variant-numeric:tabular-nums;display:block;line-height:1.35}
#mt-cena[data-virada] .vl-fogo{display:none}
#mt-virada{inset:0;overflow:hidden;pointer-events:none;z-index:2;color:white;text-align:center}
#mt-virada .vr-painel{position:absolute;bottom:65px;left:0;right:0;display:grid;justify-items:center;align-content:center;padding:6px 12px;box-sizing:border-box;background:radial-gradient(ellipse,#06132fdf,transparent 74%);text-shadow:0 2px 8px #041125;line-height:1.15}
#mt-virada .vr-ano{font-size:clamp(42px,14vw,72px);font-weight:850;letter-spacing:-.04em;font-variant-numeric:tabular-nums;color:#ffdb92}
#mt-virada .vr-ano span{display:inline-grid;overflow:hidden;vertical-align:bottom}
#mt-virada .vr-ano i{grid-area:1/1;font-style:normal}
#mt-virada .vr-ano i:first-child{animation:vr-sai 1.15s ease-in-out both}
#mt-virada .vr-ano i:last-child{animation:vr-entra 1.15s ease-in-out both}
@keyframes vr-sai{to{transform:translateY(-105%);opacity:0}}
@keyframes vr-entra{from{transform:translateY(105%);opacity:0}}
#mt-virada strong{font-size:18px;max-width:100%;overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
#mt-virada small{font-size:14px;max-width:340px;margin-top:4px;line-height:1.25}
`;
  css.textContent+=`#mt-cinema{position:fixed;inset:0;margin:0;padding:0;border:0;max-width:none;max-height:none;width:100%;height:100%;background:transparent;touch-action:none;outline:none}
#mt-cinema::backdrop{background:transparent}
@keyframes vr-abre{from{opacity:0}to{opacity:1}}
#mt-cena.vr-cinema{position:fixed!important;z-index:2147483646!important;inset:0!important;height:100%!important;width:100%!important;background:linear-gradient(#030917,#10243e 61%,#081425)!important;--vy:calc(100vh - var(--u)*1178);--vh:100vh;--agua:calc(var(--vy) + var(--u)*880)}
#mt-cena.vr-cinema[data-vista="p"]{--vy:calc(100vh - var(--u)*1000);--agua:calc(var(--vy) + var(--u)*710)}
@supports(height:100dvh){
 #mt-cena.vr-cinema{--vh:100dvh;--vy:calc(100dvh - var(--u)*1178)}
 #mt-cena.vr-cinema[data-vista="p"]{--vy:calc(100dvh - var(--u)*1000)}
}
#mt-cena.vr-cinema .vl-tx{background:linear-gradient(#040d2055,transparent 55%)!important}
#mt-cena.vr-cinema .vl-q>i:first-child,#mt-cena.vr-cinema .vl-q>i:first-child+.vl-veu{top:min(calc(-1 * var(--vy)),calc(var(--u)*-40))!important;height:calc(max(var(--vy),var(--u)*40) + var(--u)*760)!important}
@media(max-width:600px) and (max-aspect-ratio:3/5){
 #mt-cena.vr-cinema:not([data-vista="p"]) .vl{transform:scale(1.18);transform-origin:50% 100%}
}
#mt-cena.vr-cinema .vl-num,#mt-cena.vr-cinema .vl-letra,#mt-cena.vr-cinema .vl-q text,#mt-cena.vr-cinema .vl-fim{display:none}
#mt-cena.vr-cinema #mt-virada .vr-painel{inset:50% 0 auto;transform:translateY(-50%);background:radial-gradient(ellipse,#0309178c,transparent 72%)}
#mt-cena.vr-cinema #mt-virada .vr-ano{font-size:clamp(68px,20vmin,130px)!important;line-height:1.15}
#mt-cena.vr-cinema #mt-virada .vr-troca{animation:vr-ano-fim 2.95s ease both}
@keyframes vr-ano-fim{0%,78%{opacity:1}100%{opacity:0}}
#mt-cena.vr-cinema #mt-virada .vr-msg{animation:vr-abre .65s ease both}
#mt-cena.vr-cinema #mt-virada strong{font-size:clamp(22px,6vw,36px);white-space:normal;overflow-wrap:anywhere}
#mt-cena.vr-cinema #mt-virada small{font-size:clamp(16px,4vw,21px);line-height:1.4}
`;
  document.head.appendChild(css);
  // O diálogo transparente recebe os toques. A paisagem permanece no mesmo nó.
  let tela=null, dispensado='', direto='';
  function fechar(){
    if(!tela)return;
    const dlg=tela;tela=null;
    by('mt-cena')?.classList.remove('vr-cinema');
    if(dlg.open)dlg.close();
    dlg.remove();
  }
  function abrir(c,id){
    if(tela)return true;
    const dlg=document.createElement('dialog');
    if(!dlg.showModal)return false;
    dlg.id='mt-cinema';dlg.setAttribute('aria-label','Virada do ano. Toque ou pressione Escape para sair.');
    function sair(e){
      e.preventDefault();e.stopPropagation();dispensado=id;inicio=0;vistos.add(id);
      try{localStorage.setItem(id,'1')}catch(err){}
      fechar();painel='';tick();
    }
    dlg.addEventListener('click',sair);
    dlg.addEventListener('wheel',e=>e.preventDefault(),{passive:false});
    dlg.addEventListener('cancel',sair);
    dlg.addEventListener('keydown',e=>{if(['Escape','Enter',' '].includes(e.key))sair(e)});
    dlg.addEventListener('close',()=>{if(tela===dlg)sair(new Event('cancel'))});
    document.body.appendChild(dlg);
    try{dlg.showModal()}catch(e){dlg.remove();return false}
    tela=dlg;c.classList.add('vr-cinema');
    return true;
  }

  // Coordenadas do próprio vale. A serra e as nuvens recortam os rastros.
  let motor;
  function parar(){
    if(!motor)return;
    cancelAnimationFrame(motor.frame);clearTimeout(motor.pausa);
    motor.ceu.remove();motor.agua?.remove();motor=null;
  }
  function fogos(c,modo,leve){
    const marca=c?.querySelector('.vl-q .vr-horizonte');
    if(!modo||!marca||c.classList.contains('espera')){parar();return}
    const cheia=c.classList.contains('vr-cinema');
    if(motor?.marca===marca&&motor.modo===modo&&motor.leve===leve&&motor.cheia===cheia)return;
    parar();
    const pc=c.dataset.vista==='p', w=pc?2200:1000, h=pc?590:800;
    // na tela cheia há muito céu acima da paisagem: o desenho sobe até o topo da tela
    let alto=0;if(cheia){const r=marca.parentNode.getBoundingClientRect(),u=r.width/w;if(u>0)alto=Math.max(0,Math.min(1300,Math.round(r.top/u)))}
    const escala=(leve?.55:pc?.7:1)*(alto?.8:1);
    function plano(ref,y,altura){
      const el=document.createElement('canvas');
      el.width=Math.round(w*escala);el.height=Math.round(altura*escala);
      el.style.cssText='position:absolute;pointer-events:none;left:0;top:calc(var(--u)*'+y+');width:calc(var(--u)*'+w+');height:calc(var(--u)*'+altura+')';
      ref.before(el);
      const ctx=el.getContext('2d');
      if(!ctx){el.remove();return null}
      ctx.scale(escala,escala);ctx.globalCompositeOperation='lighter';return ctx;
    }
    const ctx=plano(marca,-alto,h+alto);
    if(!ctx)return;
    ctx.translate(0,alto);
    const lago=marca.parentNode.querySelector('.vl-lagoa');
    const agua=!leve&&lago&&marca.dataset.reflexo==='1'?plano(lago.nextElementSibling||lago,pc?699:866,30):null;
    const m=motor={marca,modo,leve,cheia,ceu:ctx.canvas,agua:agua?.canvas};
    // Fogos: cada tipo tem abertura, rastro e queda próprios; as cores esfriam até apagar e há silêncio entre as salvas.
    const rnd=(a,b)=>a+Math.random()*(b-a), um=l=>l[Math.floor(rnd(0,l.length))], K=pc?1.75:2.05;
    const ativos=[], PAL=[['#ffcf7a','#ff8a3c'],['#ffd9a0','#e9a24a'],['#ff9c86','#d9473c'],['#a9dcff','#5b8fe0'],['#c9f0c0','#5fb37a'],['#e6c3ff','#9a6fd8'],['#fff0cf','#ffb765']];
    //        raio, freio, queda, vida mín., vida máx., rastro, cabeça, estrelas
    const TIPO={crisantemo:[88,1.75,9,2.9,4.1,.5,1,100],peonia:[74,1.9,8,2.5,3.5,.2,1,100],salgueiro:[92,1.25,15,3.6,5.2,1.15,1,76],palmeira:[84,1.4,13,2.9,3.9,.8,1.5,19],duplo:[78,1.8,8,2.3,3.1,.2,1,90],anel:[66,1.8,7,2.5,3.3,.2,1,42]};
    const ORDEM=['crisantemo','salgueiro','peonia','duplo','palmeira','crisantemo','salgueiro','anel','peonia'];
    const ocasional=modo==='dia'||modo==='noite', claro=modo==='dia', sprites={};
    let ultimo=0, proximo=ocasional?performance.now()+rnd(5000,18000):0, anterior=0, vez=Math.floor(rnd(0,9)), salva=0;
    // brilhos prontos: desenhar uma figura pequena é bem mais leve que criar um degradê por faísca
    function figura(cor,tam,miolo){
      const k=cor+tam;if(sprites[k])return sprites[k];
      const q=document.createElement('canvas');q.width=q.height=tam;const g=q.getContext('2d'),r=tam/2,d=g.createRadialGradient(r,r,0,r,r,r);
      if(miolo){d.addColorStop(0,'#fff');d.addColorStop(.16,cor);d.addColorStop(.42,cor+'55')}else d.addColorStop(0,cor);
      d.addColorStop(1,cor+'00');g.fillStyle=d;g.fillRect(0,0,tam,tam);return sprites[k]=q;
    }
    function luz(x,y,r,cor,a){if(a<=.022)return;ctx.globalAlpha=Math.min(1,a);ctx.drawImage(figura(cor,64),x-r,y-r,r*2,r*2)}
    const esfera=(n,v,ir)=>Array.from({length:n},()=>{const a=rnd(0,6.283),z=rnd(-1,1),r=Math.sqrt(1-z*z)*v*rnd(1-ir,1+ir);return[r*Math.cos(a),r*Math.sin(a)*.97]});
    function lancar(ms){
      const longe=modo==='show'&&!leve&&salva===1&&Math.random()<.5, tipo=longe?'peonia':ORDEM[vez++%ORDEM.length], T=TIPO[tipo], e=longe?rnd(.36,.5):rnd(.8,1.08), R=T[0]*e*K;
      let x=rnd(pc?1080:200,pc?1880:820);
      if(Math.abs(x-anterior)<185)x+=x>(pc?1450:500)?-245:245;
      anterior=x;
      const pal=tipo==='salgueiro'||tipo==='palmeira'?PAL[Math.random()<.7?1:0]:um(PAL), n=Math.round((longe?40:T[7])*(leve?.5:1));
      let vs;
      if(tipo==='palmeira')vs=Array.from({length:Math.max(12,n)},()=>{const a=rnd(0,6.283);return[Math.cos(a)*R*rnd(.75,1.1),Math.sin(a)*R*rnd(.55,1)-R*.18]});
      else if(tipo==='anel'){const inc=rnd(.25,.6),gi=rnd(-.6,.6);vs=Array.from({length:n},(_,i)=>{const a=i/n*6.283,u=Math.cos(a)*R,v=Math.sin(a)*R*inc;return[u*Math.cos(gi)-v*Math.sin(gi),u*Math.sin(gi)+v*Math.cos(gi)]})}
      else vs=esfera(n,R,.1);
      const f={x,y:alto?rnd(-alto*.78,pc?100:110):pc?rnd(104,205):rnd(165,330),r:R,e,longe,cor:pal[0],fim:pal[1],vento:rnd(-5,9)*K,subida:(longe?rnd(1,1.4):rnd(1.4,2))*(alto?1.15:1),inicio:ms,k:T[1],g:T[2]*e*K,ras:T[5],cab:T[6],dura:T[4]};
      f.estrelas=vs.map(v=>({v,vida:rnd(T[3],T[4]),b:rnd(.7,1),pisca:rnd(0,6.28)}));
      if(tipo==='anel'||tipo==='peonia')f.estrelas.push(...esfera(Math.round((leve?9:20)*(longe?.5:1)),R*.42,.2).map(v=>({v,vida:rnd(1.5,2.1),b:.9,pisca:0,cor:'#fff0cf'})));
      if(tipo==='duplo')f.estalos=f.estrelas.filter((_,i)=>i%5===0).map(q=>({q,em:rnd(1.25,1.7),f:esfera(leve?4:6,11*e*K,.5)}));
      ativos.push(f);
      // salvas de uma a três, com respiro no meio
      if(modo==='show'){if(salva<=0)salva=Math.round(alto?rnd(1.6,leve?2.4:4.4):rnd(.6,leve?1.4:3));salva--;proximo=ms+1000*(salva>0?rnd(alto?.45:.7,alto?1.1:1.6):rnd(leve?2.2:alto?1.3:1.8,leve?3.4:alto?2.2:3.2))}
      else proximo=ms+1000*(modo==='curto'?rnd(7,14):claro?rnd(180,360):modo==='noite'?rnd(80,160):rnd(32,65));
    }
    const pos=(f,q,s)=>{const d=1-Math.exp(-f.k*s);return[f.x+q.v[0]*d+f.vento*s*.5,f.y+q.v[1]*d+f.g*(s-d/f.k)*1.6]};
    function pintar(f,t){
      const op=(f.longe?.6:1)*(claro?.85:1);
      if(t<0){                                  // sobe, freia perto do topo e quase apaga antes de abrir
        const p=1+t/f.subida;if(f.longe&&p<.5)return;
        for(let i=0;i<(leve?7:14);i++){const q=Math.max(0,p-i*.012),s=1-(1-q)**2,y=h+(f.y-h)*s;
          ctx.globalAlpha=op*.75*(1-i/14)**2*(1-p*.55);ctx.fillStyle=i?'#ff9d4a':'#ffe9bd';ctx.fillRect(f.x-f.vento*(1-s)*1.5+Math.sin(q*60),y,2.6,4.4)}
        return;
      }
      const brilho=Math.exp(-t*1.5);
      if(!claro)luz(f.x,f.y,f.r*(f.longe?1.7:2.1),f.cor,.22*op*brilho);
      if(t<.5)luz(f.x,f.y,42*f.e,'#fff3d6',.9*op*Math.exp(-t*9));
      if(!claro&&agua&&!f.longe&&t<3&&f.x>(pc?930:60)&&f.x<(pc?1500:700)){
        agua.fillStyle=f.cor;
        for(let j=0;j<10;j++){agua.globalAlpha=.42*brilho*(1-j/11);const l=8+j*3;agua.fillRect(f.x-l/2+Math.sin(j*12+t*9)*7,j*3,l,1.8)}
      }
      if(!leve&&!f.longe&&t>.25){const modoA=ctx.globalCompositeOperation;ctx.globalCompositeOperation='source-over';luz(f.x+f.vento*t*1.4,f.y+10,f.r*(.55+t*.09),claro?'#e9edf3':'#8b97ad',(claro?.22:.1)*Math.min(1,(t-.25)/.8)*Math.max(0,1-(t-.25)/5.25));ctx.globalCompositeOperation=modoA}
      // rastros com brilho parecido saem num traço só
      const feixes={}, n=leve||f.longe?2:f.ras>.7?5:3, cabecas=[];
      for(const q of f.estrelas){
        if(t>=q.vida)continue;
        const v=t/q.vida, al=op*q.b*(v<.55?1:1-((v-.55)/.45)**1.4)*(v>.6?.62+.38*Math.sin(t*23+q.pisca):1);if(al<.05)continue;
        const [x,y]=pos(f,q,t), nv=Math.ceil(al*3);cabecas.push([x,y,al,q.cor||(v>.5?f.fim:f.cor),(f.longe?2.6:5.4)*K*.92*f.cab*(1-v*.45)]);
        let ax=x,ay=y;
        for(let i=1;i<=n;i++){const s=t-(q.cor?.15:f.ras)*i/n;if(s<0)break;const [bx,by]=pos(f,q,s),k=i*10+nv,c=feixes[k]||(feixes[k]=new Path2D());c.moveTo(ax,ay);c.lineTo(bx,by);ax=bx;ay=by}
      }
      ctx.strokeStyle=f.fim;ctx.lineCap='butt';
      for(const k in feixes){const i=Math.floor(k/10);ctx.globalAlpha=k%10/3*.62*(1-i/(n+1))**1.1;ctx.lineWidth=(1.2-.6*i/n)*K*(f.longe?.6:1)*f.cab;ctx.stroke(feixes[k])}
      for(const [x,y,al,cor,z] of cabecas){ctx.globalAlpha=Math.min(1,al);ctx.drawImage(figura(cor,16,1),x-z/2,y-z/2,z,z)}
      if(f.estalos)for(const e of f.estalos){const s=t-e.em;if(s<0||s>.9)continue;const [x,y]=pos(f,e.q,e.em),z=3.2*K,d=1-Math.exp(-3*s);ctx.globalAlpha=op*(1-s/.9)*.95;for(const q of e.f)ctx.drawImage(figura('#fff0cf',16,1),x+q[0]*d-z/2,y+q[1]*d+7*K*s*s-z/2,z,z)}
    }
    if(claro)ctx.globalCompositeOperation='source-over';
    function quadro(ms){
      if(motor!==m)return;
      if((ocasional&&fase(new Date())?.ritmo!==modo)||!marca.isConnected||document.hidden||c.classList.contains('espera')||!c.classList.contains('anda')){parar();return}
      if(ms-ultimo<(leve?39:30)){m.frame=requestAnimationFrame(quadro);return}
      ultimo=ms;
      if(ms>=proximo&&ativos.length<(leve?3:alto?7:5))lancar(ms);
      ctx.clearRect(0,-alto,w,h+alto);agua?.clearRect(0,0,w,30);
      for(let i=ativos.length-1;i>=0;i--){
        const f=ativos[i], t=(ms-f.inicio)/1000-f.subida;
        if(t>f.dura)ativos.splice(i,1);else pintar(f,t);
      }
      if(ativos.length)m.frame=requestAnimationFrame(quadro);
      else m.pausa=setTimeout(()=>{m.frame=requestAnimationFrame(quadro)},Math.max(0,proximo-ms));
    }
    m.frame=requestAnimationFrame(quadro);
  }
  function limpar(c){
    parar();
    fechar();
    if(c&&c.hasAttribute('data-virada'))c.removeAttribute('data-virada');
    by('mt-virada')?.remove();painel='';
  }
  function desenhar(d,f){
    const c=by('mt-cena'), g=by('home-goal'), home=by('scr-home');
    if(!f){by('mt-contagem')?.remove();limpar(c);return}
    if(document.hidden||!home?.classList.contains('active')||!g||!state.user){limpar(c);return}
    const {y,t,ritmo}=f;
    let b=by('mt-contagem');
    if(!b){b=document.createElement('b');b.id='mt-contagem';b.className='vl-festa mt-relogio';g.prepend(b)}
    const label=t<0?'Faltam '+hora(-t)+' para '+y:'Feliz '+y+'!';
    if(b.textContent!==label)b.textContent=label;
    if(!c||c.hidden||c.dataset.modo!=='home'||document.documentElement.hasAttribute('data-foco')){limpar(c);return}
    if(ritmo){if(c.dataset.virada!==ritmo)c.dataset.virada=ritmo}else if(c.hasAttribute('data-virada'))c.removeAttribute('data-virada');
    const livre=t>=-10 && _mtSazLivre() && !(typeof treinoAtivo!=='undefined'&&treinoAtivo) && !document.querySelector('.sa-intro,.sa-stage') && c.getBoundingClientRect().bottom>110;
    const id='mt_virada_'+y+'_'+(state.user.uid||state.user.id||'local');
    if(id!==chave){chave=id;inicio=0;try{if(localStorage.getItem(id))vistos.add(id)}catch(e){}}
    if(livre&&t>=0&&t<17&&!vistos.has(id)){
      inicio=+d;vistos.add(id);try{localStorage.setItem(id,'1')}catch(e){}
    }
    const anim=c.classList.contains('anda')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
    const leve=c.classList.contains('leve'), resumo=inicio&&+d>=inicio&&+d-inicio<10000;
    if(livre&&anim&&t>=-10&&t<=1&&dispensado!==id&&(t<0||inicio===+d))direto=id;
    const aoVivo=livre&&anim&&direto===id&&dispensado!==id&&t>=-10&&t<17&&abrir(c,id);
    if(!aoVivo)fechar();
    const parte=aoVivo?(t<0?'conta':t<3?'troca':t<11?'ceu':'msg'):'';
    const modo=livre&&anim&&t>=0?ritmo:'';
    fogos(c,modo,leve);
    const texto=aoVivo?parte!=='ceu':livre&&dispensado!==id&&(t<0||resumo);
    if(!texto){by('mt-virada')?.remove();painel='';return}
    const key=[id,modo,leve,anim,parte,texto?t<0?t:'ano':''].join('|');
    if(key===painel&&by('mt-virada'))return;
    let el=by('mt-virada');
    if(!el){el=document.createElement('div');el.id='mt-virada';el.setAttribute('aria-hidden','true');c.appendChild(el)}
    el.querySelector('.vr-painel')?.remove();
    el.style.background=texto?'linear-gradient(transparent,rgba(4,15,35,.52) 55%,rgba(5,15,30,.32))':'';
    if(texto){
      const h=aoVivo?220:Math.floor(c.getBoundingClientRect().bottom-g.getBoundingClientRect().bottom-70);
      if(h<52){if(t<0)b.textContent='Faltam '+(-t)+' s para '+y;else b.textContent='Feliz '+y+'! Que Deus abençoe seus passos.';painel='';return}
      const box=document.createElement('div');box.className='vr-painel vr-'+parte;box.style.height=Math.min(220,h)+'px';
      const a=String(y-1), z=String(y);let i=0;while(i<a.length&&a[i]===z[i])i++;
      const ano=anim?a.slice(0,i)+'<span><i>'+a.slice(i)+'</i><i>'+z.slice(i)+'</i></span>':z;
      if(parte!=='msg')box.innerHTML='<div class="vr-ano" style="font-size:'+Math.min(66,Math.floor(h*.45))+'px">'+(t<0?-t:ano)+'</div>';
      if(t>=0&&h>=84&&parte!=='troca'){
        const nome=String(state.user.profile?.nickname||state.user.name||'').trim().split(/\s+/)[0].slice(0,24);
        const tit=document.createElement('strong');tit.textContent='Feliz '+y+(nome?', '+nome:'')+'!';box.appendChild(tit);
        if(h>=128){if(h<164){box.firstChild.style.fontSize='36px';box.style.padding='2px 8px'}box.insertAdjacentHTML('beforeend','<small>Que Deus abençoe seus passos, renove suas forças e ilumine suas conquistas.</small>');}
      }
      el.appendChild(box);
    }
    painel=key;
  }
  function tick(){
    clearTimeout(timer);
    const d=new Date(), f=fase(d);
    try{desenhar(d,f)}catch(e){fechar();console.warn('Virada',e)}finally{
      const ativo=f&&f.t<3600;
      if(!document.hidden)timer=setTimeout(tick,ativo?1000-d.getMilliseconds():Math.min(f?15000:3600000,new Date(d.getFullYear(),d.getMonth(),d.getDate()+1)-d));
    }
  }
  window.addEventListener('pagehide',()=>{parar();fechar()});
  window.mtViradaTick=tick;
  document.addEventListener('visibilitychange',tick);
  window.addEventListener('pageshow',tick);
  window.addEventListener('resize',()=>{painel='';tick()});
  setTimeout(tick,0);
})();
