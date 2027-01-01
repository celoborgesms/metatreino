// =====================================================================
// RC 35.7 (item 3) — dupla/grupo: desconectar e sair sem perder nada
// ---------------------------------------------------------------------
// Modelo encontrado na RC 35.6 (não há entidade "dupla" separada):
//  • O vínculo é o GRUPO familias/{código de 6} (até 6 pessoas, campo
//    "dono" = administrador, membros/nomes/perfis). O código do grupo é
//    o próprio ID do documento: permanente, quem sabe entra (regra atual).
//  • "Treino em dupla" é uma chave local (setup.dupla.on) + o que cada um
//    publica no PRÓPRIO perfil do grupo (perfis.<uid>.tr: dias/aparelhos
//    por dia, quantidade de aparelhos e, se conquistas ligadas, janelas
//    de horário). O parceiro é derivado: a 1ª outra pessoa do grupo com
//    a dupla ligada. Equipamentos (equipList + dupla.qe), plano,
//    histórico e cargas são de cada conta e nunca foram compartilhados.
//  • Desligar o interruptor já parava de publicar na sincronização
//    seguinte, mas sem confirmação, sem apagar ativamente o que estava
//    publicado, sem data de início e — ao sair do grupo — a chave ficava
//    ligada e voltava a compartilhar ao entrar em outro grupo.
//
// O que esta camada faz (sem tocar em index.html/app-plus.js/versão):
//  1. Desconectar a dupla COM confirmação: desliga local, apaga o "tr"
//     publicado com UMA escrita (preserva o resto do perfil, inclusive
//     desafio juntos) e, se estiver sem conexão, deixa pendente honesto
//     para a sincronização normal tentar de novo. Plano, histórico,
//     cargas e equipamentos dos dois ficam intactos.
//  2. Sair do grupo COM confirmação clara (administrador escolhe quem
//     fica administrando; sozinho apaga o grupo): desliga dupla e
//     desafio ANTES, para não compartilhar sozinho num grupo futuro.
//  3. Administrador remove o parceiro (a regra atual já permite);
//     quem não é administrador vê o limite e os caminhos que tem
//     (desconectar a dupla ou sair do grupo).
//  4. Tela mostra: conectado com quem, desde quando (só data real
//     registrada; sem registro diz isso, não inventa), o que é
//     compartilhado, o que é só meu, equipamentos lado a lado
//     (os do parceiro são só leitura) e cada conflito explicado.
//  5. Organizar continua com a prévia+aceite da RC 35.6; a prévia ganha
//     o impacto explícito: muda só o MEU plano, nunca o do parceiro.
//  6. Convite revogável/renovável (fechar entradas e gerar código novo
//     invalidando o anterior) exige a regra separada
//     firestore-regras-rc357-dupla.rules. Sem ela publicada, o app
//     continua funcionando como hoje e avisa com honestidade que o
//     código antigo continua válido — nada finge que revogou.
// =====================================================================
const MT357B = (function(){
  const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const MAX_GRUPO = 6;
  const copia = v => (v == null ? v : JSON.parse(JSON.stringify(v)));

  // Parceiro derivado (mesma regra do código atual): 1ª outra pessoa com
  // a dupla ligada; se ninguém ligou, a 1ª outra pessoa do grupo.
  function parceiroAtual(membros, eu, perfis){
    const outros = (membros || []).filter(u => u && u !== eu);
    if(!outros.length) return null;
    const ligado = outros.find(u => {
      const p = (perfis || {})[u];
      return !!(p && p.tr && p.tr.on);
    });
    const uid = ligado || outros[0];
    const p = (perfis || {})[uid] || {};
    return { uid, ligado: !!ligado, desde: dataValida(p.tr && p.tr.desde) };
  }
  function outrosLigados(membros, eu, perfis){
    return (membros || []).filter(u => u && u !== eu &&
      perfis && perfis[u] && perfis[u].tr && perfis[u].tr.on);
  }

  // Data só vale se for real e plausível; sem registro = null (não inventa).
  function dataValida(ts, agora){
    const n = +ts;
    if(!isFinite(n) || n < 1577836800000) return null; // antes de 2020: não é registro
    if(n > (agora || Date.now()) + 86400000) return null;
    return n;
  }
  function desdeTexto(ts, agora){
    const n = dataValida(ts, agora);
    if(!n) return 'data não registrada (ligado antes desta versão)';
    const d = new Date(n), p = v => String(v).padStart(2, '0');
    return 'desde ' + p(d.getDate()) + '/' + p(d.getMonth() + 1) + '/' + d.getFullYear();
  }

  // Desligar a dupla: mexe SÓ na configuração da dupla. Equipamentos
  // (q/qe), plano, histórico e cargas não são tocados. Conquistas em
  // dupla desligam junto (senão o app continuaria contando os horários
  // do parceiro mesmo desconectado).
  function desligarDuplaCfg(cfg, agora){
    const novo = copia(cfg || {});
    novo.on = false;
    novo.conq = false;
    novo.desde = null;
    novo.desconectadoEm = agora || Date.now();
    novo.pendenteLimpeza = true;
    return novo;
  }
  function ligarDuplaCfg(cfg, agora){
    const novo = copia(cfg || {});
    if(!novo.on || !dataValida(novo.desde, agora)) novo.desde = agora || Date.now();
    novo.on = true;
    delete novo.pendenteLimpeza;
    return novo;
  }
  // Perfil publicado sem a parte da dupla: preserva todo o resto
  // (apelido fica fora daqui; desafio juntos, restrições etc. ficam).
  function perfilSemDupla(perfil){
    const novo = copia(perfil || {});
    delete novo.tr;
    return novo;
  }

  // Aplica a desconexão/saída num estado (objeto puro, testável):
  //  - 'dupla': continua no grupo, só para de compartilhar treino;
  //  - 'grupo': sai do grupo e desliga dupla+desafio para não voltar a
  //    compartilhar sozinho ao entrar em outro grupo depois.
  // Nos dois casos plano/histórico/cargas/equipamentos ficam byte a byte.
  function aplicarDesconexao(state, modo, agora){
    const st = state || {};
    const lift = st.modules && st.modules.lift;
    const setup = lift && lift.setup;
    if(setup) setup.dupla = desligarDuplaCfg(setup.dupla, agora);
    if(modo === 'grupo'){
      if(st.nutri && typeof st.nutri === 'object'){
        delete st.nutri.familia;
        delete st.nutri.famFora;
      }
      if(st.desafioJuntos && typeof st.desafioJuntos === 'object')
        st.desafioJuntos.on = false; // meta fica; compartilhar, não
    }
    return st;
  }

  // Quem pode fazer o quê, pelo modelo atual (dono = administrador).
  function planoSaida(eu, dono, membros){
    const outros = (membros || []).filter(u => u && u !== eu);
    if(!eu || !(membros || []).includes(eu))
      return { acao: 'sem-grupo', outros };
    if(!outros.length) return { acao: 'apagar-grupo', outros, novoDono: null };
    if(dono === eu && outros.length > 1)
      return { acao: 'escolher-administrador', outros, novoDono: null };
    return { acao: 'sair', outros, novoDono: dono === eu ? outros[0] : dono };
  }
  function planoRemocao(eu, dono, alvo, membros){
    if(!alvo || alvo === eu) return { permitido: false, motivo: 'alvo-invalido' };
    if(!(membros || []).includes(alvo)) return { permitido: false, motivo: 'fora-do-grupo' };
    if(dono !== eu) return { permitido: false, motivo: 'so-administrador' };
    return { permitido: true, motivo: 'administrador' };
  }

  // Convite: hoje é só o código do grupo (6). Com a regra nova, o
  // administrador gera um segredo e o convite vira GRUPO-SEGREDO;
  // gerar outro invalida o anterior. Fechar o convite barra entradas
  // novas sem tirar quem já está.
  function parseConvite(texto){
    const limpo = String(texto || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    if(limpo.length === 6) return { grupo: limpo, segredo: null };
    if(limpo.length === 12) return { grupo: limpo.slice(0, 6), segredo: limpo.slice(6) };
    return null;
  }
  function codigoConvite(grupo, segredo){
    if(!grupo) return '';
    return segredo ? grupo + '-' + segredo : grupo;
  }
  function gerarSegredo(numeros){
    let s = '';
    for(let i = 0; i < 6; i++){
      const n = Math.abs(Math.floor(+((numeros || [])[i]) || 0));
      s += ALFABETO[n % ALFABETO.length];
    }
    return s;
  }
  function estadoConvite(doc, eu, membros){
    const d = doc || {};
    const aberto = d.conviteAberto !== false;
    const temSegredo = typeof d.codigoConvite === 'string' && d.codigoConvite.length === 6;
    return {
      aberto,
      legado: !temSegredo && d.conviteAberto === undefined,
      temSegredo,
      souAdministrador: !!eu && d.dono === eu,
      cheio: (membros || []).length >= MAX_GRUPO,
      podeGerenciar: !!eu && d.dono === eu
    };
  }

  // O que vai para o grupo e o que nunca sai da conta (pelo código real:
  // perfis.<uid> + nomes.<uid>; tr só com a dupla ligada, janelas de
  // horário só com conquistas ligadas, dj só no desafio juntos).
  function compartilhamento(cfg, noGrupo, desafioLigado){
    const c = cfg || {};
    const compartilha = [], soMeu = [
      'Seu plano de treino e os exercícios de cada dia',
      'Suas cargas, séries e recordes',
      'Seu histórico detalhado de treinos e corridas',
      'Peso, idade, altura e e-mail',
      'Sua lista de equipamentos do plano (só a quantidade de cada aparelho vai, e só com a dupla ligada)'
    ];
    if(noGrupo){
      compartilha.push('Seu apelido no grupo');
      if(c.on){
        compartilha.push('Quais aparelhos você usa em cada dia da semana (para não disputarem o mesmo)');
        compartilha.push('Quantos de cada aparelho você tem (0, 1 ou 2+)');
        compartilha.push('Os grupos musculares de cada dia (ex.: Peito + Tríceps)');
        if(c.conq !== false)
          compartilha.push('Dia e horário dos seus treinos das últimas 8 semanas (conquistas em dupla)');
      }
      if(desafioLigado)
        compartilha.push('Sua meta do desafio juntos e quantos dias treinou por semana');
    }
    return { compartilha, soMeu };
  }

  function faseTexto(pos){
    const p = +pos || 0;
    return p < 0.34 ? 'no começo do treino' : (p < 0.67 ? 'no meio do treino' : 'no fim do treino');
  }
  // Conflito explicado em linguagem simples, com a saída prática.
  function explicarConflito(c, nomeParceiro, nomeAparelho){
    const dia = (c && c.w && c.w.dayName) || 'Um dia';
    const ex = (c && c.e && (c.e.name || c.e.id)) || 'Um exercício';
    const ap = nomeAparelho || (c && c.st) || 'aparelho';
    if(c && c.falta)
      return dia + ': ' + ex + ' usa ' + ap + ', que você marcou que não tem. ' +
        'Organizar troca por um equivalente com o que você tem, se existir; ' +
        'se você passou a ter, ajuste em Meus equipamentos.';
    const nome = nomeParceiro || 'a outra pessoa';
    const revezar = (+c.delaPos || 0) < 0.5
      ? 'Se fizer esse exercício no fim do seu treino, vocês revezam sem esperar.'
      : 'Se fizer esse exercício logo no começo do seu treino, vocês revezam sem esperar.';
    return dia + ': você e ' + nome + ' precisam de ' + ap + ' na mesma fase do treino ' +
      '(você ' + faseTexto(c.meuPos) + ', ' + nome + ' ' + faseTexto(c.delaPos) + ') e só há um. ' +
      revezar + ' Organizar mostra uma prévia e só muda o seu plano, com o seu aceite.';
  }
  function impactoOrganizar(nomeParceiro){
    return 'Organizar muda só o SEU plano (ordem dos seus dias e, se precisar, ' +
      'um exercício por equivalente do mesmo grupo). O plano de ' +
      (nomeParceiro || 'quem treina com você') + ' não muda — nada muda no ' +
      'treino da outra pessoa sem o aceite dela, no aparelho dela. Você vê ' +
      'a prévia antes, treino já feito não muda de dia e dá para desfazer.';
  }

  return { ALFABETO, MAX_GRUPO, parceiroAtual, outrosLigados, dataValida,
    desdeTexto, desligarDuplaCfg, ligarDuplaCfg, perfilSemDupla,
    aplicarDesconexao, planoSaida, planoRemocao, parseConvite,
    codigoConvite, gerarSegredo, estadoConvite, compartilhamento,
    faseTexto, explicarConflito, impactoOrganizar };
})();
if(typeof module !== 'undefined' && module.exports) module.exports = MT357B;

(function(){
  if(typeof document === 'undefined') return;
  const esc = s => (typeof mtEsc === 'function') ? mtEsc(s)
    : String(s == null ? '' : s).replace(/[&<>"']/g,
        c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[c]));
  const tem = n => typeof window[n] === 'function';
  const chama = (n, args) => { try{ return tem(n) ? window[n].apply(null, args || []) : undefined; }catch(e){ return undefined; } };
  const avisa = t => { if(tem('toast')) window.toast(t); };

  // ---------- CSS idempotente ----------
  if(!document.getElementById('rc357b-css')){
    const s = document.createElement('style'); s.id = 'rc357b-css';
    s.textContent = `
.mt357b{margin:14px 0 4px;padding:12px;border:1px solid var(--border);border-radius:12px}
.mt357b h4{margin:0 0 8px;font-size:14px}
.mt357b .l{font-size:13px;line-height:1.5;margin:4px 0;color:var(--text-dim)}
.mt357b .l b{color:var(--text)}
.mt357b ul{margin:4px 0 8px;padding-left:18px;font-size:12px;line-height:1.55;color:var(--text-dim)}
.mt357b .tit{font-size:12px;font-weight:700;letter-spacing:.02em;margin:10px 0 2px}
.mt357b table{width:100%;border-collapse:collapse;font-size:12px;margin:4px 0 2px}
.mt357b td,.mt357b th{padding:4px 2px;text-align:left;border-bottom:1px solid var(--border)}
.mt357b td.q,.mt357b th.q{text-align:center;width:56px}
.mt357b .conf{font-size:12px;line-height:1.5;margin:6px 0;padding:8px 10px;border-radius:12px;background:var(--surface-2,transparent);border:1px solid var(--border)}
.mt357b .btn{margin-top:8px}
.mt357b .perigo{color:var(--danger,#e5484d)}
.mt357b .cod{font-size:16px;letter-spacing:.08em;font-weight:800}`;
    document.head.appendChild(s);
  }

  // ---------- acesso ao modelo atual ----------
  const eu = () => chama('_famUid') || null;
  const cache = () => chama('famCache') || null;
  const noGrupo = () => !!chama('famAtiva');
  const grupoId = () => chama('famId') || null;
  const membros = () => chama('famMembros') || [];
  const nomeDe = uid => chama('famNome', [uid]) || 'Pessoa do grupo';
  const cfgDupla = () => {
    try{ if(typeof _duplaCfg === 'function') return _duplaCfg(); }catch(e){}
    try{
      const st = state.modules.lift.setup;
      st.dupla = st.dupla || { on:false, q:{}, conq:true };
      return st.dupla;
    }catch(e){ return { on:false, q:{}, conq:true }; }
  };
  const parceiro = () => {
    try{ if(typeof _duplaParceiro === 'function') return _duplaParceiro(); }catch(e){}
    const c = cache() || {};
    const p = MT357B.parceiroAtual(membros(), eu(), c.perfis || {});
    return p ? { uid:p.uid, nome:nomeDe(p.uid),
      tr:((c.perfis || {})[p.uid] || {}).tr || null } : null;
  };
  const desdeGrupo = () => {
    try{ return state.nutri && state.nutri.familia && state.nutri.familia.desde; }
    catch(e){ return null; }
  };
  const desafioLigado = () => {
    try{ return !!(state.desafioJuntos && state.desafioJuntos.on); }catch(e){ return false; }
  };
  const fv = () => {
    try{ return firebase.firestore.FieldValue; }catch(e){ return null; }
  };
  // Uma escrita no documento do grupo, com o erro distinguido.
  async function gravaGrupo(campos){
    const id = grupoId();
    if(!id) return { ok:false, code:'sem-grupo' };
    try{
      const ref = db.collection('familias').doc(id);
      const p = campos === null ? ref.delete() : ref.update(campos);
      if(typeof _famTempo === 'function') await _famTempo(p); else await p;
      return { ok:true };
    }catch(e){ return { ok:false, code:(e && e.code) || 'erro' }; }
  }
  function guardaCache(c){
    try{ if(typeof _famGuardaCache === 'function') _famGuardaCache(c); }catch(e){}
  }
  function salva(){ try{ if(typeof saveData === 'function') saveData(); }catch(e){} }
  function cancelaEnvioPendente(){
    try{ clearTimeout(_famPushT); }catch(e){}
  }
  function reabreDupla(){ if(tem('openTreinoDupla')) window.openTreinoDupla(); }
  function reabreGrupo(){ if(tem('openFamilia')) window.openFamilia(); }
  function confirma(msg, titulo, okLabel, onOk, onCancel){
    if(!tem('appConfirm')){ onOk(); return; }
    window.appConfirm(msg, onOk, { title:titulo, emo:'👥', okLabel,
      onCancel:onCancel || function(){} });
  }

  // ---------- 1. desconectar a dupla (continua no grupo) ----------
  async function executaDesconectar(){
    const cfg = cfgDupla();
    const novo = MT357B.desligarDuplaCfg(cfg, Date.now());
    try{ state.modules.lift.setup.dupla = novo; }catch(e){
      Object.keys(cfg).forEach(k => { delete cfg[k]; });
      Object.assign(cfg, novo);
    }
    salva();            // agenda sincronização normal (reserva)
    cancelaEnvioPendente();
    if(!noGrupo()){
      novo.pendenteLimpeza = false; salva(); reabreDupla();
      avisa('Treino em dupla desligado. Seu plano, histórico, cargas e equipamentos continuam iguais.');
      return;
    }
    // Apaga ativamente o que estava publicado (1 escrita), preservando o
    // resto do meu perfil no grupo (desafio juntos continua, se ligado).
    let perfil = null;
    try{ perfil = chama('_famMeuPerfil') || null; }catch(e){}
    const c = cache() || {};
    if(!perfil) perfil = MT357B.perfilSemDupla((c.perfis || {})[eu()]);
    perfil = MT357B.perfilSemDupla(perfil);
    perfil.em = Date.now();
    const r = await gravaGrupo({ ['perfis.' + eu()]: perfil });
    if(r.ok){
      novo.pendenteLimpeza = false;
      c.perfis = c.perfis || {}; c.perfis[eu()] = perfil; guardaCache(c);
      salva(); reabreDupla();
      avisa('Dupla desconectada: você parou de compartilhar dias, aparelhos e horários. Plano, histórico, cargas e equipamentos intactos.');
    }else{
      // Local já desligado (nada novo é compartilhado); a cópia antiga no
      // grupo sai na próxima sincronização que conseguir gravar.
      try{ if(typeof famAgendaEnvio === 'function') famAgendaEnvio(3000); }catch(e){}
      salva(); reabreDupla();
      avisa('Dupla desligada neste aparelho. Sem conexão para apagar agora o que estava compartilhado no grupo — sai sozinho na próxima sincronização.');
    }
  }
  window.mt357bDesconectar = function(){
    const P = parceiro();
    confirma(
      'Você para de compartilhar com ' + (P ? P.nome : 'o grupo') +
      ' os dias e aparelhos do seu treino e os horários das conquistas em dupla.\n\n' +
      'Continuam iguais: seu plano, histórico, cargas e equipamentos — e os de ' +
      (P ? P.nome : 'quem treina com você') + '. Conquistas já ganhas ficam.\n\n' +
      'Você continua no grupo (o desafio juntos, se ligado, é separado). ' +
      (P ? P.nome + ' vê a mudança quando o aparelho dela sincronizar.' : ''),
      'Desconectar a dupla?', 'Desconectar', executaDesconectar, reabreDupla);
  };

  // ---------- 2. sair do grupo ----------
  async function executaSair(novoDono){
    const id = grupoId(), meu = eu(), c = cache() || {};
    const plano = MT357B.planoSaida(meu, c.dono, membros());
    // Desliga dupla e desafio antes: entrar em outro grupo depois não
    // volta a compartilhar nada sem a pessoa ligar de novo.
    try{ MT357B.aplicarDesconexao(state, 'grupo', Date.now()); }catch(e){}
    salva(); cancelaEnvioPendente();
    let r;
    if(plano.acao === 'apagar-grupo'){
      r = await gravaGrupo(null);
    }else{
      const F = fv();
      if(!F){ avisa('Não consegui sair agora. Tente de novo.'); return; }
      const campos = { membros: F.arrayRemove(meu),
        ['nomes.' + meu]: F.delete(), ['perfis.' + meu]: F.delete() };
      if(c.dono === meu) campos.dono = novoDono || plano.novoDono;
      r = await gravaGrupo(campos);
    }
    if(!r.ok){
      avisa('Não consegui sair do grupo agora (sem conexão?). Você continua no grupo, mas a dupla já está desligada. Tente sair de novo.');
      reabreGrupo();
      return;
    }
    if(typeof famSaiuLocal === 'function'){ try{ famSaiuLocal('saiu'); }catch(e){} }
    else {
      try{ delete state.nutri.familia; delete state.nutri.famFora; }catch(e){}
      salva();
    }
    avisa(plano.acao === 'apagar-grupo'
      ? 'Grupo apagado. Seu plano, histórico, cargas e equipamentos continuam iguais.'
      : 'Você saiu do grupo. Seu plano, histórico, cargas e equipamentos continuam iguais.');
    reabreGrupo();
    void id;
  }
  function confirmaSair(novoDono){
    const c = cache() || {};
    const plano = MT357B.planoSaida(eu(), c.dono, membros());
    const P = parceiro();
    const extra = plano.acao === 'apagar-grupo'
      ? 'Você é a única pessoa: o grupo e o código deixam de existir.'
      : (c.dono === eu()
          ? nomeDe(novoDono || plano.novoDono) + ' passa a administrar o grupo.'
          : 'O grupo continua para as outras pessoas.');
    confirma(
      'Você sai do grupo' + (P ? ' e para de compartilhar treino com ' + P.nome : '') +
      '. A dupla e o desafio juntos desligam junto.\n\n' +
      'Continuam iguais: seu plano, histórico, cargas e equipamentos — e os de cada pessoa do grupo. ' +
      extra,
      'Sair do grupo?', 'Sair do grupo',
      function(){ executaSair(novoDono); }, reabreGrupo);
  }
  window.mt357bSairGrupo = function(){
    if(!noGrupo()){ avisa('Você não está em um grupo.'); return; }
    const c = cache() || {};
    const plano = MT357B.planoSaida(eu(), c.dono, membros());
    if(plano.acao === 'escolher-administrador'){
      // Escolha própria (cancelar volta para o grupo, não para outra tela).
      const mi = document.getElementById('modal-inner');
      if(!mi){ confirmaSair(plano.outros[0]); return; }
      window.__mt357bSucessores = plano.outros;
      mi.innerHTML = '<h3>Antes de sair, escolha o novo administrador</h3>' +
        '<p class="fam-p">Quem fica cuidando do grupo (convite e quem participa)? ' +
        'O plano e os dados de cada um continuam de cada um.</p>' +
        plano.outros.map(function(u, i){
          return '<button type="button" class="btn ' + (i === 0 ? 'btn-primary' : 'btn-ghost') +
            ' btn-block" style="margin-top:8px" onclick="mt357bEscolheSucessor(' + i + ')">' +
            esc(nomeDe(u)) + '</button>';
        }).join('') +
        '<button type="button" class="btn btn-ghost btn-block" style="margin-top:8px" ' +
        'onclick="mt357bCancelaSair()">Cancelar</button>';
      const mb = document.getElementById('modal-back');
      if(mb) mb.classList.add('on');
      return;
    }
    confirmaSair(plano.novoDono);
  };
  window.mt357bEscolheSucessor = function(i){
    const u = (window.__mt357bSucessores || [])[i];
    window.__mt357bSucessores = null;
    if(u) confirmaSair(u); else reabreGrupo();
  };
  window.mt357bCancelaSair = function(){
    window.__mt357bSucessores = null;
    reabreGrupo();
  };

  // ---------- 3. administrador remove o parceiro ----------
  async function executaRemover(alvo){
    const F = fv();
    if(!F){ avisa('Não consegui remover agora. Tente de novo.'); return; }
    const r = await gravaGrupo({ membros: F.arrayRemove(alvo),
      ['nomes.' + alvo]: F.delete(), ['perfis.' + alvo]: F.delete() });
    if(!r.ok){
      avisa('Não consegui remover agora (sem conexão?). Nada mudou.');
    }else{
      const c = cache() || {};
      c.membros = (c.membros || []).filter(u => u !== alvo);
      if(c.nomes) delete c.nomes[alvo];
      if(c.perfis) delete c.perfis[alvo];
      guardaCache(c);
      avisa(nomeDe(alvo) + ' saiu do grupo. O plano, histórico, cargas e equipamentos dessa pessoa continuam no aparelho dela.');
    }
    const mi = document.getElementById('modal-inner');
    if(mi && mi.querySelector('#dupla-tela')) reabreDupla(); else reabreGrupo();
  }
  window.mt357bRemover = function(alvo){
    const c = cache() || {};
    const plano = MT357B.planoRemocao(eu(), c.dono, alvo, membros());
    if(!plano.permitido){
      avisa(plano.motivo === 'so-administrador'
        ? 'Só o administrador do grupo pode remover outra pessoa. Você pode desconectar a dupla ou sair do grupo.'
        : 'Não dá para remover essa pessoa.');
      return;
    }
    const outros = MT357B.outrosLigados(membros(), eu(), c.perfis || {})
      .filter(u => u !== alvo);
    confirma(
      nomeDe(alvo) + ' sai do grupo e para de ver e compartilhar os dados do grupo.\n\n' +
      'O plano, histórico, cargas e equipamentos de ' + nomeDe(alvo) +
      ' continuam iguais no aparelho dessa pessoa — remover não apaga treino de ninguém.' +
      (outros.length
        ? '\n\nAtenção: ' + outros.map(nomeDe).join(', ') +
          ' também está com a dupla ligada neste grupo; a sua dupla passa a olhar para essa pessoa.'
        : ''),
      'Remover do grupo?', 'Remover',
      function(){ executaRemover(alvo); },
      function(){
        const mi = document.getElementById('modal-inner');
        if(mi && mi.querySelector('#dupla-tela')) reabreDupla(); else reabreGrupo();
      });
  };

  // ---------- 4. convite: fechar / reabrir / gerar código novo ----------
  function regraNaoPublicada(){
    avisa('O servidor ainda não aceita fechar/renovar o convite (regra nova não publicada). O código atual continua válido — nada foi revogado.');
  }
  async function gravaConvite(campos, sucesso){
    const r = await gravaGrupo(campos);
    if(r.ok){
      const c = cache() || {};
      Object.assign(c, campos); guardaCache(c);
      avisa(sucesso);
    }else if(r.code === 'permission-denied'){
      regraNaoPublicada();
    }else{
      avisa('Não consegui gravar agora (sem conexão?). Nada mudou.');
    }
    reabreGrupo();
  }
  window.mt357bConviteAberto = function(abrir){
    const c = cache() || {};
    if(c.dono !== eu()){
      avisa('Só o administrador do grupo fecha ou reabre o convite.');
      return;
    }
    confirma(abrir
      ? 'Quem tiver o código volta a poder entrar no grupo (até 6 pessoas). Quem já está não muda.'
      : 'Ninguém novo entra no grupo, mesmo com o código. Quem já está continua, com plano e dados iguais. Dá para reabrir depois.',
      abrir ? 'Reabrir o convite?' : 'Fechar o convite?',
      abrir ? 'Reabrir' : 'Fechar convite',
      function(){
        gravaConvite({ conviteAberto: !!abrir },
          abrir ? 'Convite reaberto.' : 'Convite fechado: ninguém novo entra com o código.');
      }, reabreGrupo);
  };
  window.mt357bConviteNovo = function(){
    const c = cache() || {};
    if(c.dono !== eu()){
      avisa('Só o administrador do grupo gera um código novo.');
      return;
    }
    confirma(
      'Um código de convite novo é gerado e o anterior para de valer para quem ainda não entrou.\n\n' +
      'Quem já está no grupo continua, sem mudar plano, histórico, cargas ou equipamentos. ' +
      'Quem for entrar depois precisa do código novo (e do app atualizado).',
      'Gerar código novo?', 'Gerar código novo',
      function(){
        let nums;
        try{ nums = Array.from(crypto.getRandomValues(new Uint32Array(6))); }
        catch(e){ nums = Array.from({ length:6 }, () => Math.floor(Math.random() * 1e9)); }
        const segredo = MT357B.gerarSegredo(nums);
        gravaConvite({ codigoConvite: segredo, conviteAberto: true },
          'Código novo: ' + MT357B.codigoConvite(grupoId(), segredo) +
          '. O código anterior não entra mais.');
      }, reabreGrupo);
  };
  const codigoAtual = () => {
    const c = cache() || {};
    return MT357B.codigoConvite(grupoId(),
      typeof c.codigoConvite === 'string' ? c.codigoConvite : null);
  };

  // Compartilhar já com o código completo e o caminho certo.
  if(tem('famCompartilharCodigo')){
    window.famCompartilharCodigo = function(){
      const cod = codigoAtual();
      if(!cod) return;
      const t = 'Vamos treinar em dupla no MetaTreino? Em Perfil › Meu grupo, ' +
        'digite o código de convite: ' + cod;
      if(navigator.share){ navigator.share({ text:t }).catch(function(){}); return; }
      try{
        navigator.clipboard.writeText(cod).then(function(){ avisa('Código de convite copiado: ' + cod); });
      }catch(e){ avisa('Código de convite: ' + cod); }
    };
    try{ famCompartilharCodigo = window.famCompartilharCodigo; }catch(e){}
  }

  // Entrar aceitando o código novo (GRUPO-SEGREDO) e o antigo (só grupo,
  // enquanto o administrador não gerar um novo). Entrar num grupo nunca
  // liga a dupla sozinho: se estava ligada de antes, desliga.
  if(tem('famEntrar')){
    window.famEntrar = async function(){
      const meu = eu();
      if(!meu) return avisa('Entre na sua conta para participar.');
      const inp = document.getElementById('fam-codigo');
      const convite = MT357B.parseConvite(inp && inp.value);
      const msg = t => { const e = document.getElementById('fam-msg'); if(e) e.textContent = t; };
      if(!convite) return msg('Digite o código de convite completo (ex.: K7M2QX ou K7M2QX-AB3CD4).');
      if(navigator.onLine === false) return msg('Sem internet agora. Conecte-se para entrar no grupo.');
      msg('Entrando…');
      const F = fv();
      if(!F) return msg('Não consegui entrar agora. Tente de novo.');
      const apelido = chama('_famMeuApelido') || 'Eu';
      const campos = { membros: F.arrayUnion(meu), ['nomes.' + meu]: apelido };
      // RC 36.24: o convite usado leva a conta de quem entra. Antes ficava só o código no grupo e valia também para o próximo,
      // mesmo sem digitar o código novo.
      if(convite.segredo) campos.conviteUsado = convite.segredo + '-' + meu;
      try{
        const ref = db.collection('familias').doc(convite.grupo);
        if(typeof _famTempo === 'function') await _famTempo(ref.update(campos));
        else await ref.update(campos);
        const s = typeof _famTempo === 'function'
          ? await _famTempo(ref.get()) : await ref.get();
        const d = s && s.data();
        if(!d || !(d.membros || []).includes(meu))
          return msg('Não consegui entrar. Confira o código completo com quem convidou.');
        const estavaLigada = !!cfgDupla().on || desafioLigado();
        try{
          state.nutri = state.nutri || {};
          state.nutri.familia = { id: convite.grupo, desde: Date.now() };
          delete state.nutri.famFora;
          MT357B.aplicarDesconexao(state, 'dupla', Date.now());
          if(state.desafioJuntos) state.desafioJuntos.on = false;
        }catch(e){}
        guardaCache(d); salva();
        try{ if(typeof famOuvir === 'function') famOuvir(); }catch(e){}
        try{ if(typeof famAgendaEnvio === 'function') famAgendaEnvio(300); }catch(e){}
        avisa(estavaLigada
          ? 'Você entrou no grupo. A dupla ficou desligada: ligue em Equipamentos e treino em dupla quando quiser compartilhar.'
          : 'Você entrou no grupo. Ligue o treino em dupla quando quiser compartilhar dias e aparelhos.');
        reabreGrupo();
      }catch(e){
        const code = e && e.code;
        msg(code === 'not-found'
          ? 'Código não encontrado. Confira o código completo com quem convidou.'
          : code === 'permission-denied'
            ? 'Entrada recusada: o convite pode estar fechado, o código pode ter sido renovado ou o grupo já tem 6 pessoas. Peça o código atual ao administrador.'
            : 'Sem conexão agora. Tente de novo em instantes.');
      }
    };
    try{ famEntrar = window.famEntrar; }catch(e){}
  }

  // Criar grupo também não liga a dupla sozinho.
  if(tem('famCriar')){
    const _criar = window.famCriar;
    window.famCriar = function(){
      if(!noGrupo()){
        try{
          MT357B.aplicarDesconexao(state, 'dupla', Date.now());
          if(state.desafioJuntos) state.desafioJuntos.on = false;
        }catch(e){}
      }
      return _criar.apply(this, arguments);
    };
    try{ famCriar = window.famCriar; }catch(e){}
  }

  // Interruptor da dupla: ligar registra a data; desligar passa pela
  // confirmação de desconectar (cancelar mantém ligado).
  if(tem('duplaLiga')){
    const _liga = window.duplaLiga;
    window.duplaLiga = function(on){
      const cfg = cfgDupla();
      if(on){
        const novo = MT357B.ligarDuplaCfg(cfg, Date.now());
        try{ state.modules.lift.setup.dupla = novo; }catch(e){ Object.assign(cfg, novo); }
        return _liga.call(this, true);
      }
      if(cfg.on){ window.mt357bDesconectar(); return; }
      return _liga.call(this, false);
    };
    try{ duplaLiga = window.duplaLiga; }catch(e){}
  }

  // Publica desde quando a dupla está ligada (só a data, nada a mais).
  if(tem('mtDuplaPublica')){
    const _publica = window.mtDuplaPublica;
    window.mtDuplaPublica = function(){
      const out = _publica.apply(this, arguments);
      if(out){
        const desde = MT357B.dataValida(cfgDupla().desde);
        if(desde) out.desde = desde;
      }
      return out;
    };
    try{ mtDuplaPublica = window.mtDuplaPublica; }catch(e){}
  }

  // Sair/remover pelos botões antigos passam pelos fluxos novos.
  window.famSair = window.mt357bSairGrupo;
  try{ famSair = window.famSair; }catch(e){}
  window.famRemoverMembro = window.mt357bRemover;
  try{ famRemoverMembro = window.famRemoverMembro; }catch(e){}

  // Prévia do organizar (RC 35.6) ganha o impacto explícito.
  if(tem('duplaOrganizar')){
    const _organizar = window.duplaOrganizar;
    window.duplaOrganizar = function(){
      const r = _organizar.apply(this, arguments);
      try{
        const mi = document.getElementById('modal-inner');
        if(mi && /Organizar o meu plano/.test(mi.textContent) &&
           !mi.querySelector('#mt357b-impacto')){
          const P = parceiro();
          const p = document.createElement('p');
          p.id = 'mt357b-impacto'; p.className = 'fam-p';
          p.textContent = MT357B.impactoOrganizar(P && P.nome);
          const bt = mi.querySelector('button');
          if(bt) bt.before(p); else mi.appendChild(p);
        }
      }catch(e){}
      return r;
    };
    try{ duplaOrganizar = window.duplaOrganizar; }catch(e){}
  }

  // ---------- seção na tela Equipamentos e treino em dupla ----------
  function linhaEquipamentos(P){
    const nomes = (typeof MT_ESTACOES !== 'undefined') ? MT_ESTACOES : {};
    const qParceiro = (P && P.tr && P.tr.q) || null;
    if(!qParceiro)
      return '<p class="l">Equipamentos são separados: mudar os seus não muda os de ' +
        esc(P ? P.nome : 'outra pessoa') + ', e vice-versa.</p>';
    const linhas = Object.keys(nomes).map(function(st){
      let minha = 1;
      try{ if(typeof _duplaQtdMinha === 'function') minha = _duplaQtdMinha(st); }catch(e){}
      let dela = qParceiro[st];
      dela = dela == null ? (st === 'halteres' ? 2 : 1) : +dela;
      if(minha === 1 && dela === 1) return '';
      const fmt = q => q === 0 ? 'não tem' : (q >= 2 ? '2+' : '1');
      return '<tr><td>' + esc(nomes[st]) + '</td><td class="q">' + fmt(minha) +
        '</td><td class="q">' + fmt(dela) + '</td></tr>';
    }).filter(Boolean).join('');
    return '<div class="tit">Equipamentos separados</div>' +
      '<p class="l">Os seus você muda acima; os de ' + esc(P.nome) +
      ' são só leitura aqui — cada um cuida dos próprios.</p>' +
      (linhas
        ? '<table><tr><th>Aparelho</th><th class="q">Você</th><th class="q">' +
          esc(P.nome) + '</th></tr>' + linhas + '</table>' +
          '<p class="l">Aparelho com 1 dos dois lados é o que pode gerar disputa no mesmo dia.</p>'
        : '<p class="l">Nenhum aparelho marcado como faltando ou duplicado dos dois lados.</p>');
  }
  function secaoDupla(){
    const cfg = cfgDupla(), c = cache() || {}, P = parceiro();
    const grupo = noGrupo();
    const souAdm = grupo && c.dono === eu();
    const ligados = MT357B.outrosLigados(membros(), eu(), c.perfis || {});
    const comp = MT357B.compartilhamento(cfg, grupo, desafioLigado());
    let conflitos = [];
    try{ if(typeof mtDuplaConflitos === 'function') conflitos = mtDuplaConflitos() || []; }catch(e){}
    const nomesEst = (typeof MT_ESTACOES !== 'undefined') ? MT_ESTACOES : {};

    let status = '';
    if(!grupo){
      status = '<p class="l"><b>Sem grupo.</b> A dupla só funciona com as duas ' +
        'pessoas no mesmo grupo (Perfil › Meu grupo). Seus equipamentos e seu ' +
        'plano funcionam normalmente sem grupo.</p>';
    }else{
      status = '<p class="l"><b>Grupo:</b> conectado com ' +
        (membros().length - 1) + (membros().length - 1 === 1 ? ' pessoa' : ' pessoas') +
        ', ' + MT357B.desdeTexto(desdeGrupo()) + '. ' +
        (souAdm ? 'Você é o administrador do grupo.'
                : esc(nomeDe(c.dono)) + ' é o administrador do grupo.') + '</p>';
      if(P){
        status += '<p class="l"><b>Dupla:</b> ' + (cfg.on
          ? 'ligada (' + MT357B.desdeTexto(cfg.desde) + ') com ' + esc(P.nome) +
            (P.tr && P.tr.on
              ? ', que também ligou (' + MT357B.desdeTexto(P.tr.desde) + ').'
              : ', que ainda não ligou a dupla.')
          : 'desligada. Você não está compartilhando dias, aparelhos nem horários.') + '</p>';
        if(membros().length > 2)
          status += '<p class="l">Com mais de 2 pessoas, o parceiro da dupla é ' +
            'quem ligou a dupla' + (ligados.length > 1
              ? ' — hoje: ' + ligados.map(u => esc(nomeDe(u))).join(', ') +
                '; os conflitos olham para ' + esc(P.nome) + '.'
              : '.') + '</p>';
      }else{
        status += '<p class="l"><b>Dupla:</b> ainda sem parceiro no grupo. ' +
          'Convide alguém em Perfil › Meu grupo.</p>';
      }
      if(cfg.pendenteLimpeza)
        status += '<p class="l"><b>Pendente:</b> a dupla está desligada, mas a ' +
          'cópia antiga ainda não saiu do grupo (sem conexão). Sai na próxima ' +
          'sincronização; nada novo está sendo compartilhado.</p>';
    }

    const listaComp = grupo
      ? '<div class="tit">O que o grupo vê de você</div><ul>' +
        comp.compartilha.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>'
      : '';
    const listaMeu = '<div class="tit">Só seu (nunca vai para o grupo)</div><ul>' +
      comp.soMeu.map(t => '<li>' + esc(t) + '</li>').join('') + '</ul>';

    const confHtml = conflitos.length
      ? '<div class="tit">Conflitos, um por um</div>' + conflitos.map(function(cf){
          return '<div class="conf">' + esc(MT357B.explicarConflito(
            cf, P && P.nome, nomesEst[cf.st] || cf.st)) + '</div>';
        }).join('') +
        '<p class="l">' + esc(MT357B.impactoOrganizar(P && P.nome)) + '</p>'
      : (grupo && cfg.on && P && P.tr && P.tr.on
          ? '<p class="l">Sem conflito: nenhum aparelho único é necessário ' +
            'pelos dois na mesma fase do treino.</p>' : '');

    let botoes = '';
    if(cfg.on)
      botoes += '<button type="button" class="btn btn-ghost btn-block perigo" ' +
        'onclick="mt357bDesconectar()">Desconectar treino em dupla</button>';
    if(grupo && P && souAdm)
      botoes += '<button type="button" class="btn btn-ghost btn-block perigo" ' +
        'onclick="mt357bRemover(\'' + String(P.uid).replace(/'/g, '') + '\')">Remover ' +
        esc(P.nome) + ' do grupo</button>';
    if(grupo && P && !souAdm)
      botoes += '<p class="l">Remover ' + esc(P.nome) + ' do grupo só o ' +
        'administrador (' + esc(nomeDe(c.dono)) + ') pode. Você pode ' +
        'desconectar a dupla ou sair do grupo quando quiser.</p>';
    if(grupo)
      botoes += '<button type="button" class="btn btn-ghost btn-block perigo" ' +
        'onclick="mt357bSairGrupo()">Sair do grupo</button>';

    return '<div class="mt357b" id="mt357b-dupla"><h4>Dupla e grupo</h4>' +
      status + listaComp + listaMeu +
      (grupo ? linhaEquipamentos(P) : '') + confHtml + botoes + '</div>';
  }
  function injetaDupla(){
    try{
      const tela = document.getElementById('dupla-tela');
      if(!tela) return;
      const velha = document.getElementById('mt357b-dupla');
      if(velha) velha.remove();
      const fechar = Array.from(tela.querySelectorAll('button'))
        .find(b => /^Fechar$/.test(b.textContent.trim()));
      const div = document.createElement('div');
      div.innerHTML = secaoDupla();
      const secao = div.firstChild;
      if(fechar) fechar.before(secao); else tela.appendChild(secao);
    }catch(e){ console.log('rc357 dupla (tela):', e); }
  }

  // ---------- seção na tela Meu grupo (convite) ----------
  function secaoConvite(){
    const c = cache() || {};
    const est = MT357B.estadoConvite(c, eu(), membros());
    const cod = codigoAtual();
    let html = '<div class="mt357b" id="mt357b-convite"><h4>Convite do grupo</h4>';
    html += '<p class="l">Código atual: <span class="cod">' + esc(cod) + '</span></p>';
    html += '<p class="l">' + (est.aberto
      ? 'Convite <b>aberto</b>: quem tiver o código entra (até 6 pessoas).'
      : 'Convite <b>fechado</b>: ninguém novo entra, mesmo com o código.') +
      (est.legado
        ? ' Este é o código antigo do grupo: enquanto não for renovado, quem ' +
          'souber dele consegue entrar.'
        : '') + '</p>';
    if(est.cheio)
      html += '<p class="l">O grupo está cheio (6 pessoas): ninguém novo entra ' +
        'até alguém sair ou ser removido.</p>';
    if(est.podeGerenciar){
      html += '<button type="button" class="btn btn-ghost btn-block" ' +
        'onclick="mt357bConviteNovo()">Gerar código novo (invalida o anterior)</button>';
      html += est.aberto
        ? '<button type="button" class="btn btn-ghost btn-block perigo" ' +
          'onclick="mt357bConviteAberto(false)">Fechar convite (ninguém novo entra)</button>'
        : '<button type="button" class="btn btn-primary btn-block" ' +
          'onclick="mt357bConviteAberto(true)">Reabrir convite</button>';
      html += '<p class="l">Fechar/renovar o convite não tira quem já está e ' +
        'não muda plano, histórico, cargas nem equipamentos de ninguém.</p>';
    }else{
      html += '<p class="l">Fechar ou renovar o convite só o administrador (' +
        esc(nomeDe(c.dono)) + ') pode. Você pode sair do grupo quando quiser, ' +
        'mantendo seu plano, histórico, cargas e equipamentos.</p>';
    }
    return html + '</div>';
  }
  function injetaGrupo(){
    try{
      const tela = document.getElementById('fam-tela');
      if(!tela) return;
      const velha = document.getElementById('mt357b-convite');
      if(velha) velha.remove();
      if(!noGrupo()){
        // Entrada aceita o código novo completo.
        const inp = document.getElementById('fam-codigo');
        if(inp){
          inp.setAttribute('maxlength', '13');
          inp.setAttribute('placeholder', 'Ex.: K7M2QX ou K7M2QX-AB3CD4');
        }
        return;
      }
      const div = document.createElement('div');
      div.innerHTML = secaoConvite();
      const sair = tela.querySelector('.fam-sair');
      if(sair) sair.before(div.firstChild);
      else tela.appendChild(div.firstChild);
    }catch(e){ console.log('rc357 grupo (tela):', e); }
  }

  if(typeof mtGancho === 'function'){
    try{ mtGancho('openTreinoDupla', { depois(){ injetaDupla(); } }); }catch(e){}
    try{ mtGancho('openFamilia', { depois(){ injetaGrupo(); mtLogo(injetaGrupo, 80); } }); }catch(e){}
  }
  window.MT357B = MT357B;
  window.mt357bInjetaDupla = injetaDupla;
  window.mt357bInjetaGrupo = injetaGrupo;
})();
