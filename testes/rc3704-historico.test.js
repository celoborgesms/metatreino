const A=require('assert'),H=require('../fonte/app-plus/99999999-rc3704-a-historico.js');
const m={lift:{history:[{at:10,name:'A'},{at:30,name:'B'},null]},run:{history:[{at:20,activity:'corrida'},{at:40,activity:'caminhada'},{at:5,activity:'forca'},{at:1}]}};
const L=H.junta(m);A.deepEqual(L.map(e=>e.x.at),[40,30,20,10,5,1]);A.deepEqual(L.map(e=>e.t),['walk','lift','run','lift','lift','run']);A.equal(m.lift.history[1],L[1].x);A.equal(L[1].i,1);
A.equal(H.filtra(L,'lift').length,3);A.equal(H.filtra(L,'run').length,3);A.equal(H.filtra(L,'tudo').length,6);A.equal(H.km(6.37),'6,37');A.equal(H.km(10.6),'10,6');A.equal(H.km(5),'5');A.deepEqual(H.junta({}),[]);console.log('ok histórico');
