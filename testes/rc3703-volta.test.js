const A=require('assert'),V=require('../fonte/app-plus/99999999-rc3703-a-volta.js'),t=new Date(2027,0,1,15).getTime(),m=60000;
A(V.FORTE[0]>1000);A.equal(V.vale(null,t),'');A.equal(V.vale({t,tela:'treino'},t+30*m),'treino');A.equal(V.vale({t,tela:'treino'},t+91*m),'');A.equal(V.vale({t:t+8.9*3600000,tela:'treino'},t+9.1*3600000),'');
A.equal(V.vale({t,tela:'progress'},t+5*m),'aba');A.equal(V.vale({t,tela:'progress'},t+11*m),'');A.equal(V.vale({t,tela:'home'},t+m),'');A.equal(V.vale({t,tela:'treino'},t-5),'');console.log('ok volta');
