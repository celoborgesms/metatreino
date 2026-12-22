// =====================================================================
// MetaTreino · servidor de IA — tudo o que é de UM aluno
// No Cloudflare, cada aluno tem o seu Durable Object (nome = UID verificado);
// esta classe é o miolo dele e recebe só um "armazenamento" (get/put/delete).
// Guarda: cofre cifrado, provedor, modelo, permissões, limites e consumo.
// Nunca devolve a chave; nunca grava a chave em claro; nunca a escreve em log.
// =====================================================================
import { cifrar, decifrar, finalDaChave, semSegredo } from './cofre.js';
import { provedor as acharProvedor, ORDEM } from './provedores/index.js';
import { ErroProvedor, ROTULO_PERFIL } from './provedores/base.js';
import { ASSUNTOS, filtrarContexto, instrucoes, separarPropostas } from './prompt.js';
import { PRECOS, estimarCusto } from './precos.js';

export class ErroAluno extends Error { constructor(codigo, msg, status){ super(msg || codigo); this.codigo = codigo; this.status = status || 400; } }

export const LIMITES_PADRAO = { porMinuto: 5, porDia: 50, orcamentoUSD: null };
const TETO = { porMinuto: 20, porDia: 500 };
const MAX_MSGS = 12, MAX_MSG = 4000, MAX_TOTAL = 20000, MAX_SAIDA = 900, JANELA_REPETIDA = 30000;
const mesDe = t => new Date(t).toISOString().slice(0, 7), diaDe = t => new Date(t).toISOString().slice(0, 10);

async function hash(obj){
  const d = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify(obj)));
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}

export class Aluno {
  constructor({ storage, env, uid, fetcher, agora }){
    this.st = storage; this.env = env || {}; this.uid = uid; this.fetcher = fetcher || fetch;
    this.agora = agora || (() => Date.now());
    this.ocupado = false;
  }
  precos(){ try{ return this.env.PRECOS_JSON ? JSON.parse(this.env.PRECOS_JSON) : PRECOS; }catch(e){ return PRECOS; } }
  async cred(){ return (await this.st.get('cred')) || null; }

  // ---------- estado (o que a tela mostra; sem a chave) ----------
  async estado(){
    const c = await this.cred();
    const uso = (await this.st.get('uso:' + mesDe(this.agora()))) || { req:0, entrada:0, saida:0, custo:null, erros:0 };
    const lim = Object.assign({}, LIMITES_PADRAO, (await this.st.get('limites')) || {});
    if(!c) return { conectado:false, limites: lim, consumo: uso };
    return { conectado: !!c.ativo, salvo: true, provedor: c.provedor, final: c.final, modelo: c.modelo,
      modelos: c.modelos, permissoes: c.permissoes || [], validadoEm: c.validadoEm, ultimoUso: uso.ultimo || null,
      limites: lim, consumo: uso, semPreco: estimarCusto(this.precos(), c.provedor, c.modelo, { entrada: 1e6, saida: 0 }) == null };
  }

  // ---------- conectar: testa ANTES de salvar ----------
  async conectar({ provedor, chave }){
    const p = acharProvedor(provedor);
    if(!p) throw new ErroAluno('provedor_desconhecido', 'Provedor não suportado.');
    const k = typeof chave === 'string' ? chave.trim() : '';
    if(k.length < 20 || k.length > 400 || /\s/.test(k)) throw new ErroAluno('chave_formato', 'Isso não parece uma chave de API. Copie a chave inteira, sem espaços.');
    let modelos;
    try{ modelos = await p.listarModelos(k, this.fetcher); }
    catch(e){ throw this.limpo(e, k); }
    if(!modelos.length) throw new ErroAluno('sem_modelos', 'A chave funcionou, mas o provedor não liberou nenhum modelo de texto para ela.', 422);
    const antes = await this.cred();
    const manter = antes && antes.provedor === provedor && modelos.some(m => m.id === antes.modelo) ? antes.modelo : null;
    const modelo = manter || (modelos.find(m => m.perfil === 'rapido') || modelos.find(m => m.perfil === 'equilibrado') || modelos[0]).id;
    const caixa = await cifrar(this.env, this.uid, provedor, k);
    const c = { v:1, provedor, caixa, final: finalDaChave(k), modelo, modelos, ativo:true,
      permissoes: antes && Array.isArray(antes.permissoes) ? antes.permissoes : [], criadoEm: (antes && antes.criadoEm) || this.agora(), validadoEm: this.agora() };
    await this.st.put('cred', c);
    return this.estado();
  }
  async atualizarModelos(){
    const c = await this.exigirCred();
    const k = await this.abrir(c);
    try{ c.modelos = await acharProvedor(c.provedor).listarModelos(k, this.fetcher); }
    catch(e){ throw this.limpo(e, k); }
    if(!c.modelos.some(m => m.id === c.modelo) && c.modelos.length) c.modelo = (c.modelos.find(m => m.perfil === 'rapido') || c.modelos[0]).id;
    c.validadoEm = this.agora();
    await this.st.put('cred', c);
    return this.estado();
  }
  async escolherModelo({ modelo }){
    const c = await this.exigirCred();
    if(!c.modelos.some(m => m.id === modelo)) throw new ErroAluno('modelo_inexistente', 'Este modelo não está na lista da sua chave.', 404);
    c.modelo = modelo; await this.st.put('cred', c);
    return this.estado();
  }
  async permissoes({ assuntos }){
    const c = await this.exigirCred();
    c.permissoes = (Array.isArray(assuntos) ? assuntos : []).filter(a => ASSUNTOS.includes(a));
    await this.st.put('cred', c);
    return this.estado();
  }
  // Desconectar: a chave continua guardada (cifrada), mas nada é enviado até reativar
  async ativar({ ativo }){
    const c = await this.exigirCred();
    c.ativo = !!ativo; await this.st.put('cred', c);
    return this.estado();
  }
  // Excluir: apaga a chave cifrada e todos os metadados (consumo, limites, última resposta)
  async excluir(){
    this.ultimo = null;
    const chaves = ['cred', 'limites', 'ultimo', 'rl'];
    if(this.st.list){ const todas = await this.st.list(); for(const k of todas.keys()) if(k.startsWith('uso:')) chaves.push(k); }
    for(const k of chaves) await this.st.delete(k);
    return { conectado:false, excluido:true };
  }
  async limites(n){
    const l = Object.assign({}, LIMITES_PADRAO, (await this.st.get('limites')) || {});
    if(n.porMinuto != null) l.porMinuto = Math.max(1, Math.min(TETO.porMinuto, Math.round(+n.porMinuto) || 1));
    if(n.porDia != null) l.porDia = Math.max(1, Math.min(TETO.porDia, Math.round(+n.porDia) || 1));
    if('orcamentoUSD' in n) l.orcamentoUSD = n.orcamentoUSD == null || n.orcamentoUSD === '' ? null : Math.max(0, Math.round(+n.orcamentoUSD * 100) / 100);
    await this.st.put('limites', l);
    return this.estado();
  }

  // ---------- conversar ----------
  async conversar({ mensagens, contexto, persona }){
    const c = await this.exigirCred();
    if(!c.ativo) throw new ErroAluno('desconectado', 'A IA está desconectada. Reative nas configurações.', 409);
    const msgs = (Array.isArray(mensagens) ? mensagens : []).slice(-MAX_MSGS)
      .filter(m => m && typeof m.texto === 'string' && m.texto.trim())
      .map(m => ({ papel: m.papel === 'ia' ? 'ia' : 'aluno', texto: m.texto.trim().slice(0, MAX_MSG) }));
    if(!msgs.length || msgs[msgs.length - 1].papel !== 'aluno') throw new ErroAluno('sem_pergunta', 'Escreva uma pergunta.');
    let total = msgs.reduce((s, m) => s + m.texto.length, 0);
    while(total > MAX_TOTAL && msgs.length > 1){ total -= msgs.shift().texto.length; }
    const ctx = filtrarContexto(contexto, c.permissoes);
    // pergunta repetida em sequência: devolve a mesma resposta, sem nova cobrança
    const h = await hash({ m: msgs, c: ctx.texto, mod: c.modelo });
    // RC 36.7: a última resposta fica SÓ na memória do Durable Object (30 s), nunca no armazenamento:
    // o servidor não guarda conversa nenhuma
    const ult = this.ultimo;
    if(ult && ult.h === h && this.agora() - ult.em < JANELA_REPETIDA) return Object.assign({}, ult.r, { repetida:true });
    if(this.ocupado) throw new ErroAluno('aguarde', 'Ainda estou respondendo a pergunta anterior.', 409);
    await this.conferirLimites(c);
    this.ocupado = true;
    const k = await this.abrir(c);
    const mes = 'uso:' + mesDe(this.agora());
    try{
      const sistema = instrucoes({ persona, contextoTexto: ctx.texto, assuntos: ctx.assuntos, hojeISO: diaDe(this.agora()) });
      const r = await acharProvedor(c.provedor).conversar({ chave: k, modelo: c.modelo, sistema, mensagens: msgs, maxTokens: MAX_SAIDA }, this.fetcher);
      const sep = separarPropostas(semSegredo(r.texto, k));
      const custo = estimarCusto(this.precos(), c.provedor, c.modelo, r.uso);
      const u = (await this.st.get(mes)) || { req:0, entrada:0, saida:0, custo:null, erros:0 };
      u.req++; u.entrada += r.uso.entrada; u.saida += r.uso.saida; u.ultimo = this.agora();
      if(custo != null) u.custo = Math.round(((u.custo || 0) + custo) * 1e6) / 1e6;
      await this.st.put(mes, u);
      const resp = { texto: sep.texto, propostas: sep.propostas, provedor: c.provedor, modelo: c.modelo,
        perfil: ROTULO_PERFIL[(c.modelos.find(m => m.id === c.modelo) || {}).perfil] || '', uso: r.uso, custoEstimado: custo, assuntos: ctx.assuntos };
      this.ultimo = { h, em: this.agora(), r: resp };
      return resp;
    }catch(e){
      const u = (await this.st.get(mes)) || { req:0, entrada:0, saida:0, custo:null, erros:0 };
      u.erros++; u.ultimoErro = { em: this.agora(), codigo: e.codigo || 'erro' }; await this.st.put(mes, u);
      throw this.limpo(e, k);
    }finally{ this.ocupado = false; }
  }

  // ---------- peças internas ----------
  async exigirCred(){ const c = await this.cred(); if(!c) throw new ErroAluno('sem_chave', 'Nenhuma IA conectada.', 404); return c; }
  async abrir(c){
    const { segredo, precisaRegravar } = await decifrar(this.env, this.uid, c.provedor, c.caixa);
    if(precisaRegravar){ c.caixa = await cifrar(this.env, this.uid, c.provedor, segredo); await this.st.put('cred', c); }
    return segredo;
  }
  async conferirLimites(c){
    const l = Object.assign({}, LIMITES_PADRAO, (await this.st.get('limites')) || {});
    const agora = this.agora(), min = Math.floor(agora / 60000), dia = diaDe(agora);
    const rl = (await this.st.get('rl')) || { min: -1, nMin: 0, dia: '', nDia: 0 };
    if(rl.min !== min){ rl.min = min; rl.nMin = 0; }
    if(rl.dia !== dia){ rl.dia = dia; rl.nDia = 0; }
    if(rl.nMin >= l.porMinuto) throw new ErroAluno('limite_minuto', 'Muitas perguntas seguidas. Espere um minuto.', 429);
    if(rl.nDia >= l.porDia) throw new ErroAluno('limite_dia', 'Você chegou ao limite de perguntas de hoje que definiu nas configurações.', 429);
    if(l.orcamentoUSD != null){
      const u = (await this.st.get('uso:' + mesDe(agora))) || {};
      if(u.custo != null && u.custo >= l.orcamentoUSD) throw new ErroAluno('limite_orcamento', 'O orçamento do mês que você definiu foi atingido (valor estimado).', 429);
    }
    rl.nMin++; rl.nDia++;
    await this.st.put('rl', rl);
  }
  limpo(e, chave){
    if(e instanceof ErroProvedor || e instanceof ErroAluno) { e.message = semSegredo(e.message, chave); return e; }
    if(e && e.codigo) return e;
    return new ErroAluno('erro_interno', 'Algo deu errado no servidor da IA.', 500);
  }
}
export { ORDEM };
