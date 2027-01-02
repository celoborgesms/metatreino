// Guardião do descanso: o áudio tem o tamanho do descanso, passa do corte do Chrome e traz o alarme só no fim.
const A=require('assert'),G=require('../fonte/app-plus/99999999-rc3703-a-guardiao.js');
const R=(a,x,y)=>{let s=0;for(let i=x;i<y;i++)s+=(a[i]/32768)**2;return 10*Math.log10(s/(y-x))};
for(const seg of [5,90,300]){const a=G.amostras(seg,true),T=G.TAXA;A.equal(a.length,Math.round((seg+G.CAUDA)*T));const q=R(a,0,Math.round((seg-.1)*T));A(q>-72&&q<-50,'silêncio '+q);A(R(a,seg*T,(seg+.3)*T)>-25,'alarme');}
A(R(G.amostras(30,false),30*G.TAXA,31*G.TAXA)<-50);
const b=G.wav(G.amostras(2,true)),v=new DataView(b);A.equal(v.getUint32(4,true),b.byteLength-8);A.equal(v.getUint32(40,true),b.byteLength-44);
A(Math.max(...G.FORTE.filter((x,i)=>i%2===0))>1000);A.equal(G.modo('x'),'acesa');console.log('ok guardião');
