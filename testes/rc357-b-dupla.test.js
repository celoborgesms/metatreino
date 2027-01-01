// RC 35.7 item 3 — lógica: desconectar/sair da dupla preservando dados,
// parceiro derivado, convite revogável/renovável, conflitos explicados.
const MT = require('../fonte/app-plus/999999-rc357-b-dupla.js');
let ok = 0, falhas = 0;
function t(nome, cond){ if(cond){ ok++; } else { falhas++; console.log('FALHOU:', nome); } }
const agora = new Date(2026, 11, 16, 21, 0).getTime();
const antes = new Date(2026, 10, 2, 10, 0).getTime();

// estado de exemplo: plano, histórico, cargas e equipamentos reais
function estadoExemplo(){
  return {
    nutri: { familia: { id:'K7M2QX', desde: antes }, famFora: { '2026-12-16|almoco': 1 } },
    desafioJuntos: { on:true, meta:3, desde: antes },
    modules: {
      lift: {
        setup: { equip:'custom', equipList:['halteres','banco','polia'],
          dupla:{ on:true, conq:true, desde: antes,
                  q:{ polia:1 }, qe:{ halteres:2, polia:1 } } },
        plan: { workouts:[
          { k:'A', name:'Treino A', dayIdx:1, dayName:'Segunda',
            exercises:[{ id:'supino', name:'Supino', sets:3 }] },
          { k:'B', name:'Treino B', dayIdx:3, dayName:'Quarta',
            exercises:[{ id:'remada', name:'Remada', sets:4 }] }] },
        history:[{ id:'A', at: antes, cargas:{ supino:60 } }],
        cargas:{ supino:{ kg:60, reps:8 }, remada:{ kg:50, reps:10 } }
      },
      run: { history:[{ at: antes, km:5 }], plan:{ workouts:[] } }
    },
    trophies:['dupla_1']
  };
}
const preservado = st => JSON.stringify({
  plan: st.modules.lift.plan, history: st.modules.lift.history,
  cargas: st.modules.lift.cargas, equipList: st.modules.lift.setup.equipList,
  q: st.modules.lift.setup.dupla.q, qe: st.modules.lift.setup.dupla.qe,
  run: st.modules.run, trophies: st.trophies
});

// desconectar a dupla: para de compartilhar, preserva tudo, continua no grupo
{
  const st = estadoExemplo();
  const antesJson = preservado(st);
  MT.aplicarDesconexao(st, 'dupla', agora);
  const cfg = st.modules.lift.setup.dupla;
  t('desconectar desliga a dupla', cfg.on === false);
  t('desconectar desliga conquistas em dupla', cfg.conq === false);
  t('desconectar limpa o desde', cfg.desde === null);
  t('desconectar marca limpeza pendente', cfg.pendenteLimpeza === true);
  t('desconectar registra quando', cfg.desconectadoEm === agora);
  t('desconectar preserva plano/historico/cargas/equipamentos',
    preservado(st) === antesJson);
  t('desconectar continua no grupo', st.nutri.familia.id === 'K7M2QX');
  t('desconectar nao mexe no desafio juntos', st.desafioJuntos.on === true);
}
// sair do grupo: sai, desliga dupla+desafio, preserva tudo
{
  const st = estadoExemplo();
  const antesJson = preservado(st);
  MT.aplicarDesconexao(st, 'grupo', agora);
  t('sair remove o grupo', !st.nutri.familia && !st.nutri.famFora);
  t('sair desliga a dupla (nao religa em grupo futuro)',
    st.modules.lift.setup.dupla.on === false);
  t('sair desliga o desafio (meta fica)',
    st.desafioJuntos.on === false && st.desafioJuntos.meta === 3);
  t('sair preserva plano/historico/cargas/equipamentos',
    preservado(st) === antesJson);
}
// desligar/ligar nao muta a configuracao original
{
  const cfg = { on:true, conq:true, desde: antes, qe:{ polia:1 } };
  const off = MT.desligarDuplaCfg(cfg, agora);
  t('desligar nao muta o original', cfg.on === true && cfg.desde === antes);
  t('desligar preserva equipamentos', off.qe.polia === 1);
  const on = MT.ligarDuplaCfg(off, agora);
  t('religar registra desde novo', on.on === true && on.desde === agora);
  t('religar limpa pendencia', !on.pendenteLimpeza);
  const onDeNovo = MT.ligarDuplaCfg(on, agora + 86400000);
  t('ligar ja ligado mantem o desde', onDeNovo.desde === agora);
}
// perfil publicado sem dupla: sai o tr, fica o resto (desafio etc.)
{
  const perfil = { veg:false, fatores:{}, compras:{}, semana:{},
    tr:{ on:true, d:{ 1:'polia@0.00' }, q:{ polia:1 }, s:'20261215:1800:60:m' },
    dj:{ on:1, m:3 }, em: antes };
  const limpo = MT.perfilSemDupla(perfil);
  t('perfil sem dupla remove tr', !('tr' in limpo));
  t('perfil sem dupla preserva desafio', limpo.dj && limpo.dj.m === 3);
  t('perfil sem dupla nao muta o original', !!perfil.tr);
}
// parceiro derivado: quem ligou vence; sem ninguem ligado, 1a pessoa
{
  const perfis = { eu:{ tr:{ on:true } }, a:{}, b:{ tr:{ on:true, desde: antes } } };
  const p = MT.parceiroAtual(['eu','a','b'], 'eu', perfis);
  t('parceiro e quem ligou a dupla', p.uid === 'b' && p.ligado === true);
  t('parceiro traz desde real', p.desde === antes);
  const p2 = MT.parceiroAtual(['eu','a'], 'eu', { a:{} });
  t('sem ligado, parceiro e a outra pessoa', p2.uid === 'a' && p2.ligado === false);
  t('sozinho nao tem parceiro', MT.parceiroAtual(['eu'], 'eu', {}) === null);
  t('outros ligados lista todos',
    MT.outrosLigados(['eu','a','b'], 'eu', perfis).join() === 'b');
}
// desde: so data real, nunca inventada
{
  t('desde formatado', MT.desdeTexto(antes, agora) === 'desde 02/11/2026');
  t('sem registro nao inventa',
    /não registrada/.test(MT.desdeTexto(null, agora)));
  t('data absurda nao vale', MT.dataValida(123, agora) === null);
  t('data futura nao vale', MT.dataValida(agora + 30*86400000, agora) === null);
}
// saida/remocao pelo modelo (dono = administrador)
{
  t('sozinho apaga o grupo',
    MT.planoSaida('eu','eu',['eu']).acao === 'apagar-grupo');
  t('membro sai', MT.planoSaida('eu','adm',['adm','eu']).acao === 'sair');
  const adm2 = MT.planoSaida('eu','eu',['eu','a']);
  t('adm com 1 pessoa passa a administracao',
    adm2.acao === 'sair' && adm2.novoDono === 'a');
  t('adm com varias escolhe sucessor',
    MT.planoSaida('eu','eu',['eu','a','b']).acao === 'escolher-administrador');
  t('fora do grupo nao sai',
    MT.planoSaida('eu','adm',['adm','a']).acao === 'sem-grupo');
  t('adm remove parceiro',
    MT.planoRemocao('eu','eu','a',['eu','a']).permitido === true);
  const neg = MT.planoRemocao('eu','adm','a',['adm','eu','a']);
  t('membro nao remove outro',
    neg.permitido === false && neg.motivo === 'so-administrador');
  t('ninguem remove a si mesmo',
    MT.planoRemocao('eu','eu','eu',['eu','a']).permitido === false);
}
// convite: codigo antigo, codigo novo, revogar/renovar
{
  t('convite antigo so grupo',
    JSON.stringify(MT.parseConvite('k7m2qx')) ===
    JSON.stringify({ grupo:'K7M2QX', segredo:null }));
  t('convite novo grupo-segredo',
    JSON.stringify(MT.parseConvite('K7M2QX-AB3CD4')) ===
    JSON.stringify({ grupo:'K7M2QX', segredo:'AB3CD4' }));
  t('convite com espacos', MT.parseConvite(' k7m2qx ab3cd4 ').segredo === 'AB3CD4');
  t('convite invalido', MT.parseConvite('ABC') === null &&
    MT.parseConvite('') === null && MT.parseConvite(null) === null);
  t('exibicao sem segredo e o codigo antigo',
    MT.codigoConvite('K7M2QX', null) === 'K7M2QX');
  t('exibicao com segredo', MT.codigoConvite('K7M2QX','AB3CD4') === 'K7M2QX-AB3CD4');
  const seg = MT.gerarSegredo([0,1,2,3,4,5]);
  t('segredo tem 6 do alfabeto do grupo',
    seg.length === 6 && [...seg].every(c => MT.ALFABETO.includes(c)));
  t('segredo diferente com numeros diferentes',
    MT.gerarSegredo([10,11,12,13,14,15]) !== seg);
  const legado = MT.estadoConvite({ dono:'eu' }, 'eu', ['eu','a']);
  t('grupo antigo: convite aberto e legado',
    legado.aberto === true && legado.legado === true && legado.podeGerenciar);
  const fechado = MT.estadoConvite(
    { dono:'eu', conviteAberto:false, codigoConvite:'AB3CD4' }, 'eu', ['eu']);
  t('convite fechado com segredo',
    fechado.aberto === false && fechado.temSegredo && !fechado.legado);
  const membro = MT.estadoConvite({ dono:'adm' }, 'eu', ['adm','eu']);
  t('membro nao gerencia convite', membro.podeGerenciar === false);
  t('grupo cheio detectado',
    MT.estadoConvite({ dono:'eu' }, 'eu', ['1','2','3','4','5','6']).cheio === true);
}
// o que compartilha / o que e so meu
{
  const ligado = MT.compartilhamento({ on:true, conq:true }, true, false);
  t('ligado compartilha aparelhos do dia',
    ligado.compartilha.some(s => /aparelhos você usa/.test(s)));
  t('ligado compartilha horarios das conquistas',
    ligado.compartilha.some(s => /horário dos seus treinos/.test(s)));
  t('cargas nunca compartilham',
    ligado.soMeu.some(s => /cargas/.test(s)) &&
    !ligado.compartilha.some(s => /cargas/.test(s)));
  t('plano e historico so meus',
    ligado.soMeu.some(s => /plano de treino/.test(s)) &&
    ligado.soMeu.some(s => /histórico detalhado/.test(s)));
  const semConq = MT.compartilhamento({ on:true, conq:false }, true, false);
  t('sem conquistas nao compartilha horario',
    !semConq.compartilha.some(s => /horário/.test(s)));
  const desligado = MT.compartilhamento({ on:false }, true, true);
  t('desligado so apelido e desafio',
    desligado.compartilha.length === 2 &&
    desligado.compartilha.some(s => /desafio juntos/.test(s)));
  const semGrupo = MT.compartilhamento({ on:true, conq:true }, false, false);
  t('sem grupo nao compartilha nada', semGrupo.compartilha.length === 0);
}
// conflitos explicados + impacto do organizar
{
  const disputa = MT.explicarConflito(
    { dia:1, st:'polia', meuPos:0.1, delaPos:0.2,
      w:{ dayName:'Segunda' }, e:{ name:'Puxada na polia' } },
    'Ana', 'Polia / cabo');
  t('disputa explica dia/aparelho/fase',
    /Segunda/.test(disputa) && /Polia/.test(disputa) && /começo/.test(disputa));
  t('disputa da saida de revezar', /revezam/.test(disputa));
  t('disputa diz que organizar so muda o meu plano',
    /só muda o seu plano/.test(disputa));
  const falta = MT.explicarConflito(
    { dia:3, st:'legpress', falta:true, meuPos:0.5, delaPos:0,
      w:{ dayName:'Quarta' }, e:{ name:'Leg press' } },
    'Ana', 'Leg press');
  t('falta explica que marcou nao ter', /marcou que não tem/.test(falta));
  const impacto = MT.impactoOrganizar('Ana');
  t('impacto: so meu plano, parceiro intacto, previa e desfazer',
    /só o SEU plano/.test(impacto) && /Ana não muda/.test(impacto) &&
    /prévia/.test(impacto) && /desfazer/.test(impacto));
  t('fase do treino', MT.faseTexto(0) === 'no começo do treino' &&
    MT.faseTexto(0.5) === 'no meio do treino' &&
    MT.faseTexto(0.9) === 'no fim do treino');
}

console.log('rc357-b-dupla: ' + ok + ' ok, ' + falhas + ' falhas');
if(falhas) process.exit(1);
