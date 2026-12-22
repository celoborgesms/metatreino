// Aluno de exemplo para os testes (RC 18). Recriado porque o ZIP incremental não trazia o testes/semente.js.
// mtSemente(op): perfil completo, musculação (seg/qua/sex) e corrida (ter/qui), 3 semanas de histórico,
// séries com sid, pesagens e algumas noites de sono. op = { semCorrida, semMusc, semanas, diasLift, diasRun }.
window.mtSemente = function(op){
  op = op || {};
  const D = 864e5, agora = Date.now();
  const dia0 = t=>{ const d = new Date(t); d.setHours(0,0,0,0); return d.getTime(); };
  state.user = state.user || {};
  state.user.profile = { nickname:'Teste', sex:'m', birth:'1996-01-01', age:30, height:175, currentWeight:80, goal:'massa', level:'intermediario', quiz_done:true };
  const sem = op.semanas || 3;
  const ini = dia0(agora - sem*7*D);
  if(!op.semMusc){
    const setupL = { goal:'hipertrofia', days:(op.diasLift||[1,3,5]).length, equip:'academia', level:'intermediario', selectedDays: op.diasLift || [1,3,5], tempo:60, prioridades:[] };
    state.modules.lift = { setup:setupL, plan:generatePlan('lift', setupL), week:sem+1, createdAt:ini, startAt:ini, history:[] };
  }
  if(!op.semCorrida){
    const setupR = { goal:'5k', level:'iniciante', days:(op.diasRun||[2,4]).length, terrain:'rua', selectedDays: op.diasRun || [2,4], raceDate:null, raceTime:null };
    state.modules.run = { setup:setupR, plan:generatePlan('run', setupR), week:sem+1, createdAt:ini, startAt:ini, history:[] };
  }
  state.progress = state.progress || {};
  let n = 0;
  for(let t = ini; t < dia0(agora); t += D){
    const wd = new Date(t).getDay() || 7;
    const L = state.modules.lift, R = state.modules.run;
    if(L){ const w = L.plan.workouts.find(x=>x.dayIdx === wd);
      if(w){ const at = t + 18*3600e3, sid = 'sem' + (n++); const feitos = [];
        w.exercises.slice(0, 4).forEach((ex, i)=>{
          const tipo = typeof exTipoRegistro === 'function' ? exTipoRegistro(ex.id) : 'carga';
          const base = 20 + i*5 + Math.floor((t-ini)/(7*D))*2;
          const sets = tipo === 'carga' ? [{peso:base,reps:10},{peso:base,reps:10},{peso:base+2,reps:8}] : tipo === 'tempo' ? [{peso:0,reps:0,seg:40},{peso:0,reps:0,seg:40}] : [{peso:0,reps:12},{peso:0,reps:12}];
          (state.progress[ex.id] = state.progress[ex.id] || []).push({ date: at - (4-i)*60e3, sets, sid });
          feitos.push({ id:ex.id, name:ex.name, part:ex.part || '', sets:sets.length, best: sets[2] && sets[2].peso ? `${sets[2].peso}kg×${sets[2].reps}` : `${sets[0].reps} reps` });
        });
        L.history.push({ id:w.k, name:`Treino ${w.k} — ${w.name}`, at, duration:52, plannedDuration:w.duration, module:'lift', rpe:7, parts:w.parts, exercisesDone:feitos, sid });
      } }
    if(R){ const w = R.plan.workouts.find(x=>x.dayIdx === wd);
      if(w){ const km = 4 + ((t/D)%3), dur = Math.round(km*6.4);
        R.history.push({ id:w.k, name:w.name, at:t + 7*3600e3, duration:dur, distance:km, pace: (typeof fmtPaceMin==='function' ? fmtPaceMin(dur/km) : '6:24'), module:'run', activity:'corrida', rpe:6 }); } }
  }
  Object.values(state.progress).forEach(a=>a.sort((x,y)=>x.date-y.date));
  state.weights = [{ date: ini, weight:81 }, { date: agora - 7*D, weight:80.4 }, { date: agora - D, weight:80 }];
  // sono: 10 noites (sem a de hoje), formato RC 4 { min, h, dor, aco, q, d, q5, d5 }
  if(op.sono){ state.sono = state.sono || { on:true, n:{} }; state.sono.n = state.sono.n || {};
  const dk = t=>(typeof chaveDia === 'function' ? chaveDia(new Date(t)) : new Date(t).toISOString().slice(0,10));
  for(let i = 1; i <= 10; i++){ const t = dia0(agora - i*D); const min = 400 + (i%3)*25; state.sono.n[dk(t)] = { min, h: Math.round(min/6)/10, dor:'23:00', aco:'06:' + String(40 + (i%3)*5).padStart(2,'0'), q5:3 + (i%2), d5:3, q:2, d:2, em: agora - i*D }; } }
  state.active = state.modules.lift ? 'lift' : 'run';
  try{ ensureStats(); }catch(e){}
  try{ saveData(); }catch(e){ console.log('semente saveData', e); }
  try{ goTab('home'); }catch(e){}
  return true;
};
