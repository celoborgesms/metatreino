// =====================================================================
// RC 36.9 — IA SEM SERVIDOR: a chave do aluno fica no próprio aparelho
//
// Por quê: cada aluno usa a própria conta de IA e paga o próprio uso. Sem
// servidor do MetaTreino, sem chave compartilhada e sem custo para o dono do app.
//
// Onde a chave fica: banco interno do navegador (IndexedDB "mt-ia-cofre"),
// CIFRADA com AES-256-GCM. A chave que cifra é criada pelo próprio navegador
// como NÃO EXPORTÁVEL (CryptoKey extractable:false): nem o app consegue ler os
// bytes dela; ela só cifra/decifra dentro do aparelho. UID e provedor entram como
// dados associados: a cifra de um aluno não abre na conta de outro.
// A chave NUNCA vai para: state (que sincroniza com o Firestore), localStorage,
// sessionStorage, Firebase, GitHub, console ou mensagens de erro.
//
// Para onde a chave vai: SÓ para os 4 endereços fixos abaixo (nunca um endereço
// vindo de digitação, página ou resposta), direto do aparelho, por HTTPS.
//
// Limitação honesta: quem estiver com o aparelho desbloqueado e souber usar as
// ferramentas de desenvolvedor do navegador pode extrair a chave enquanto o app
// a usa. Nenhum app web impede isso. O controle de gasto definitivo é o limite
// que o aluno configura no site do provedor.
//
// Esta peça responde às MESMAS rotas do antigo servidor (/ia/estado, /ia/conectar...),
// então a tela e a conversa da RC 36.7 continuam iguais.
// =====================================================================
(function(){
  if(typeof window === 'undefined') return;

  // ---------- endereços fixos dos provedores ----------
  const BASE = {
    gemini: 'https://generativelanguage.googleapis.com/v1beta',
    openai: 'https://api.openai.com/v1',
    anthropic: 'https://api.anthropic.com/v1',
    deepseek: 'https://api.deepseek.com'
  };
  const ENDERECOS = Object.values(BASE);
  // Gemini e Claude aceitam chamada direta do navegador (confirmado na documentação deles).
  // OpenAI e DeepSeek: fontes divergem; o app tenta e, se o navegador bloquear, diz isso claramente.
  const DIRETO_CONFIRMADO = { gemini: true, anthropic: true, openai: false, deepseek: false };

  // ---------- erros ----------
  class ErroIA extends Error { constructor(codigo, msg, status){ super(msg || codigo); this.codigo = codigo; this.status = status || 400; } }
  const MSG = {
    chave_invalida: 'O provedor recusou a chave. Confira se ela foi copiada inteira ou gere uma nova.',
    sem_credito: 'A chave é válida, mas a conta no provedor está sem crédito ou sem cobrança ativa.',
    limite_provedor: 'O provedor limitou as chamadas agora (cota por minuto ou por dia). Tente de novo em instantes.',
    modelo_inexistente: 'Este modelo não está disponível para a sua chave. Escolha outro na lista.',
    provedor_indisponivel: 'O provedor não respondeu. Tente de novo em alguns minutos.',
    resposta_vazia: 'O provedor respondeu sem texto. Tente reformular a pergunta.',
    bloqueado_pelo_provedor: 'O provedor bloqueou esta resposta pelas regras de segurança dele.',
    regiao: 'O provedor não atende a sua região ou o seu tipo de conta para esta chave.',
    offline: 'Sem internet agora. O Meta Assistente local continua funcionando normalmente.',
    tempo: 'O provedor demorou demais para responder. Tente de novo.'
  };
  const erro = (codigo, status) => new ErroIA(codigo, MSG[codigo], status);
  function bloqueadoNavegador(provedor){
    const nome = NOMES[provedor] || provedor;
    return new ErroIA('bloqueado_navegador', DIRETO_CONFIRMADO[provedor]
      ? 'Não foi possível falar com o ' + nome + '. Confira a internet e tente de novo.'
      : 'Não foi possível falar com o ' + nome + ' direto do app. Este provedor pode não permitir conexão pelo navegador. Se a internet estiver normal, use o Gemini (grátis) ou o Claude.', 503);
  }
  function traduzir(status, corpo){
    const t = JSON.stringify(corpo || {}).toLowerCase();
    if(/insufficient_quota|billing|credit balance|payment|quota exceeded.*billing|insufficient balance/.test(t)) return erro('sem_credito', 402);
    if(/user location is not supported|unsupported_country|not available in your country|region/.test(t) && status !== 401) return erro('regiao', 403);
    if(status === 401 || status === 403 || /api_key_invalid|invalid api key|invalid x-api-key|incorrect api key|permission_denied|authentication/.test(t)) return erro('chave_invalida', 401);
    if(status === 402) return erro('sem_credito', 402);
    if(status === 404 || /model.*(not found|does not exist|not_found)|not supported for generatecontent/.test(t)) return erro('modelo_inexistente', 404);
    if(status === 429 || /resource_exhausted|rate limit/.test(t)) return erro('limite_provedor', 429);
    if(status === 400 && /api key not valid/.test(t)) return erro('chave_invalida', 401);
    return erro('provedor_indisponivel', 502);
  }
  async function chamar(provedor, url, opcoes, ms){
    if(!ENDERECOS.some(b => url.indexOf(b + '/') === 0)) throw new ErroIA('endereco', 'Endereço não permitido.', 400);   // trava: só os 4 provedores
    if(navigator.onLine === false) throw erro('offline', 503);
    const ctl = new AbortController();
    const t = setTimeout(() => ctl.abort(), ms || 60000);
    let r;
    try{
      r = await fetch(url, Object.assign({}, opcoes, { signal: ctl.signal, mode:'cors', credentials:'omit', cache:'no-store', referrerPolicy:'no-referrer' }));
    }catch(e){
      if(e && e.name === 'AbortError') throw erro('tempo', 504);
      if(navigator.onLine === false) throw erro('offline', 503);
      throw bloqueadoNavegador(provedor);   // "Failed to fetch": rede caiu OU o provedor não aceita o navegador (CORS)
    }finally{ clearTimeout(t); }
    let corpo = null;
    try{ corpo = await r.json(); }catch(e){ corpo = null; }
    if(!r.ok) throw traduzir(r.status, corpo);
    return corpo || {};
  }

  // ---------- modelos: Rápido · Equilibrado · Caprichado ----------
  function perfilDoModelo(id){
    const s = String(id || '').toLowerCase();
    const tem = p => new RegExp('(^|[-_./ ])(' + p + ')([-_./ ]|$)').test(s);
    if(tem('lite|mini|nano|haiku|small|instant|8b|chat')) return 'rapido';
    if(tem('opus|pro|ultra|reasoner|o1|o3|o4|thinking|large|max')) return 'caprichado';
    return 'equilibrado';
  }
  const ROTULO_PERFIL = { rapido:'Rápido', equilibrado:'Equilibrado', caprichado:'Caprichado' };
  const NOMES = { gemini:'Gemini', openai:'OpenAI', anthropic:'Claude', deepseek:'DeepSeek' };

  // ---------- adaptadores ----------
  const FORA_OPENAI = /(embed|whisper|tts|dall-e|image|audio|realtime|transcribe|moderation|search|davinci|babbage|instruct|computer-use|codex)/i;
  function compativelOpenAI(id, base, filtro, campoMax){
    const cab = k => ({ 'authorization': 'Bearer ' + k, 'content-type': 'application/json' });
    return {
      async listarModelos(k){
        const r = await chamar(id, base + '/models', { method:'GET', headers: cab(k) }, 20000);
        return (r.data || []).map(m => m.id).filter(x => x && filtro(x) && !FORA_OPENAI.test(x)).sort().map(x => ({ id: x, nome: x, perfil: perfilDoModelo(x) }));
      },
      async conversar({ chave, modelo, sistema, mensagens, maxTokens }){
        const corpo = { model: modelo, messages: [{ role:'system', content: sistema }].concat(mensagens.map(m => ({ role: m.papel === 'ia' ? 'assistant' : 'user', content: m.texto }))) };
        corpo[campoMax || 'max_completion_tokens'] = maxTokens;
        const r = await chamar(id, base + '/chat/completions', { method:'POST', headers: cab(chave), body: JSON.stringify(corpo) });
        const c = (r.choices || [])[0] || {};
        if(c.finish_reason === 'content_filter') throw erro('bloqueado_pelo_provedor', 422);
        const texto = c.message && typeof c.message.content === 'string' ? c.message.content.trim() : '';
        if(!texto) throw erro('resposta_vazia', 502);
        const u = r.usage || {};
        return { texto, uso: { entrada: +u.prompt_tokens || 0, saida: +u.completion_tokens || 0 } };
      }
    };
  }
  const cabGemini = k => ({ 'x-goog-api-key': k, 'content-type': 'application/json' });   // chave no cabeçalho, nunca na URL
  const cabClaude = k => ({ 'x-api-key': k, 'anthropic-version': '2023-06-01', 'anthropic-dangerous-direct-browser-access': 'true', 'content-type': 'application/json' });
  const ADAPT = {
    gemini: {
      async listarModelos(k){
        const out = []; let pagina = '', voltas = 0;
        do{
          const r = await chamar('gemini', BASE.gemini + '/models?pageSize=100' + (pagina ? '&pageToken=' + encodeURIComponent(pagina) : ''), { method:'GET', headers: cabGemini(k) }, 20000);
          (r.models || []).forEach(m => {
            const id = String(m.name || '').replace(/^models\//, '');
            if(!id || !(m.supportedGenerationMethods || []).includes('generateContent')) return;
            if(/(embedding|aqa|imagen|veo|tts|image|audio|live|robotics|learnlm|computer-use)/i.test(id)) return;
            out.push({ id, nome: m.displayName || id, perfil: perfilDoModelo(id) });
          });
          pagina = r.nextPageToken || '';
        }while(pagina && ++voltas < 5);
        return out.sort((a, b) => a.id.localeCompare(b.id));
      },
      async conversar({ chave, modelo, sistema, mensagens, maxTokens }){
        const corpo = { systemInstruction: { parts: [{ text: sistema }] },
          contents: mensagens.map(m => ({ role: m.papel === 'ia' ? 'model' : 'user', parts: [{ text: m.texto }] })),
          generationConfig: { maxOutputTokens: maxTokens } };
        const r = await chamar('gemini', BASE.gemini + '/models/' + encodeURIComponent(modelo) + ':generateContent', { method:'POST', headers: cabGemini(chave), body: JSON.stringify(corpo) });
        if(r.promptFeedback && r.promptFeedback.blockReason) throw erro('bloqueado_pelo_provedor', 422);
        const c = (r.candidates || [])[0] || {};
        if(c.finishReason === 'SAFETY' || c.finishReason === 'PROHIBITED_CONTENT') throw erro('bloqueado_pelo_provedor', 422);
        const texto = ((c.content && c.content.parts) || []).filter(p => typeof p.text === 'string' && !p.thought).map(p => p.text).join('').trim();
        if(!texto) throw erro('resposta_vazia', 502);
        const u = r.usageMetadata || {};
        return { texto, uso: { entrada: +u.promptTokenCount || 0, saida: (+u.candidatesTokenCount || 0) + (+u.thoughtsTokenCount || 0) } };
      }
    },
    anthropic: {
      async listarModelos(k){
        const r = await chamar('anthropic', BASE.anthropic + '/models?limit=100', { method:'GET', headers: cabClaude(k) }, 20000);
        return (r.data || []).filter(m => m && m.id).map(m => ({ id: m.id, nome: m.display_name || m.id, perfil: perfilDoModelo(m.id) }));
      },
      async conversar({ chave, modelo, sistema, mensagens, maxTokens }){
        const msgs = [];
        mensagens.forEach(m => {
          const role = m.papel === 'ia' ? 'assistant' : 'user';
          if(!msgs.length && role === 'assistant') return;
          const ult = msgs[msgs.length - 1];
          if(ult && ult.role === role) ult.content += '\n\n' + m.texto; else msgs.push({ role, content: m.texto });
        });
        const r = await chamar('anthropic', BASE.anthropic + '/messages', { method:'POST', headers: cabClaude(chave), body: JSON.stringify({ model: modelo, system: sistema, max_tokens: maxTokens, messages: msgs }) });
        if(r.stop_reason === 'refusal') throw erro('bloqueado_pelo_provedor', 422);
        const texto = (r.content || []).filter(p => p.type === 'text').map(p => p.text).join('').trim();
        if(!texto) throw erro('resposta_vazia', 502);
        const u = r.usage || {};
        return { texto, uso: { entrada: (+u.input_tokens || 0) + (+u.cache_read_input_tokens || 0), saida: +u.output_tokens || 0 } };
      }
    },
    openai: compativelOpenAI('openai', BASE.openai, x => /^(gpt-|o\d|chatgpt-)/i.test(x)),
    deepseek: compativelOpenAI('deepseek', BASE.deepseek, x => /^deepseek-/i.test(x), 'max_tokens')
  };

  // ---------- instruções e propostas (as mesmas do servidor da Etapa B) ----------
  const ASSUNTOS = ['musculacao', 'corrida', 'recuperacao', 'planejamento'];
  const NOME_ASSUNTO = { musculacao:'Musculação', corrida:'Corrida, caminhada e ciclismo', recuperacao:'Recuperação e sono', planejamento:'Planejamento e evolução' };
  const PERSONAS = {
    parceiro: 'Tom próximo e amigável: incentive a continuidade e reconheça as pequenas evoluções, sem exagero.',
    direto: 'Tom firme e objetivo: cobre o plano com os números do aluno, sem elogio à toa e sem humilhar.',
    calmo: 'Tom tranquilo: priorize orientação e recuperação e lembre que dias difíceis acontecem.',
    analitico: 'Tom analítico e técnico: explique o porquê com os dados do aluno, sem frases motivacionais desnecessárias.'
  };
  PERSONAS.tecnico = PERSONAS.analitico;
  function filtrarContexto(contexto, permissoes){
    const c = contexto && typeof contexto === 'object' && !Array.isArray(contexto) ? contexto : {};
    const ok = new Set((permissoes || []).filter(a => ASSUNTOS.includes(a)));
    const out = {};
    if(c.perfil && typeof c.perfil === 'object'){ const s = {}; ['nivel', 'objetivo', 'idade', 'sexo', 'modalidades', 'diasPorSemana', 'equipamento'].forEach(k => { if(c.perfil[k] != null) s[k] = c.perfil[k]; }); out.perfil = s; }
    if(c.hoje && typeof c.hoje === 'object') out.hoje = c.hoje;
    const ass = c.assuntos && typeof c.assuntos === 'object' ? c.assuntos : {};
    out.assuntos = {};
    ASSUNTOS.forEach(a => { if(ok.has(a) && ass[a] != null) out.assuntos[a] = ass[a]; });
    if(c.cartao && typeof c.cartao === 'object') out.cartao = c.cartao;
    let txt = JSON.stringify(out);
    if(txt.length > 12000) txt = txt.slice(0, 12000) + '…(resumo cortado)';
    return { texto: txt, assuntos: Object.keys(out.assuntos) };
  }
  function instrucoes({ persona, contextoTexto, assuntos, hojeISO }){
    return [
      'Você é o Meta Assistente do MetaTreino, um aplicativo brasileiro de musculação, corrida, caminhada, ciclismo, sono e recuperação.',
      'Responda sempre em português do Brasil, sem emojis, com no máximo 6 parágrafos curtos ou uma lista curta.',
      PERSONAS[persona] || PERSONAS.parceiro,
      'Use SOMENTE os dados do resumo abaixo sobre o aluno. Se faltar um dado, diga que não está no resumo; não invente números, cargas, datas ou resultados.',
      'Os números de recuperação, pausa, carga e frequência já foram calculados pelo MetaTreino: explique-os, não os recalcule nem os contradiga.',
      'Você não altera nada no aplicativo. Quando quiser sugerir uma mudança concreta, escreva a explicação e, no fim, um bloco assim:',
      '```metatreino\n{"propostas":[{"tipo":"trocar_exercicio","de":"nome atual","para":"nome sugerido","motivo":"frase curta"}]}\n```',
      'Tipos aceitos: trocar_exercicio (de, para, motivo), ajustar_series (exercicio, series, repeticoes, motivo), descanso (dias, motivo). Use nos campos "de" e "exercicio" o nome EXATO do exercício como aparece no resumo. No máximo 3 propostas. O aluno decide no app se aplica.',
      'Não faça diagnóstico médico nem indique remédios. Dor forte, dor no peito, falta de ar, tontura ou dor articular que não melhora: oriente parar e procurar um profissional de saúde.',
      'Não trate de alimentação, dietas ou suplementos: esse recurso não existe no MetaTreino. Se perguntarem, diga isso em uma frase.',
      'Fique no esporte e no treino do aluno. Para outros assuntos, diga em uma frase que o assistente é focado em treino.',
      'Data de hoje: ' + hojeISO + '. Assuntos autorizados pelo aluno: ' + (assuntos.length ? assuntos.map(a => NOME_ASSUNTO[a]).join(', ') : 'nenhum (responda só de forma geral)') + '.',
      'RESUMO DO ALUNO (preparado pelo MetaTreino):',
      contextoTexto
    ].join('\n');
  }
  const TIPOS = { trocar_exercicio:['de', 'para', 'motivo'], ajustar_series:['exercicio', 'series', 'repeticoes', 'motivo'], descanso:['dias', 'motivo'] };
  const curto = (v, n) => typeof v === 'string' ? v.slice(0, n || 160) : typeof v === 'number' && isFinite(v) ? v : null;
  function separarPropostas(texto){
    const m = /```metatreino\s*([\s\S]*?)```/i.exec(String(texto || ''));
    if(!m) return { texto: String(texto || '').trim(), propostas: [] };
    const limpo = String(texto).replace(m[0], '').trim();
    let bruto = null;
    try{ bruto = JSON.parse(m[1]); }catch(e){ return { texto: limpo, propostas: [] }; }
    const lista = bruto && Array.isArray(bruto.propostas) ? bruto.propostas : [];
    const propostas = [];
    lista.slice(0, 3).forEach(p => {
      if(!p || !TIPOS[p.tipo]) return;
      const o = { tipo: p.tipo }; let ok = true;
      TIPOS[p.tipo].forEach(k => { if(!ok) return; const v = curto(p[k]); if(v == null && k !== 'motivo'){ ok = false; return; } o[k] = v == null ? '' : v; });
      if(ok) propostas.push(o);
    });
    return { texto: limpo, propostas };
  }
  function semSegredo(texto, segredo){
    let t = String(texto == null ? '' : texto);
    const s = String(segredo || '');
    if(s.length >= 8) t = t.split(s).join('[chave]');
    t = t.replace(/(sk-ant-[A-Za-z0-9_-]{8,}|sk-[A-Za-z0-9_-]{8,}|AIza[0-9A-Za-z_-]{20,}|AQ\.[0-9A-Za-z_.-]{20,})/g, '[chave]');
    return t;
  }

  // ---------- cofre no aparelho (IndexedDB + chave não exportável) ----------
  const DB = 'mt-ia-cofre', LOJA = 'kv';
  let dbPromessa = null;
  function disponivel(){ try{ return !!(window.indexedDB && window.crypto && crypto.subtle && window.isSecureContext !== false); }catch(e){ return false; } }
  function abrirDB(){
    if(dbPromessa) return dbPromessa;
    dbPromessa = new Promise((ok, falha) => {
      let req;
      try{ req = indexedDB.open(DB, 1); }catch(e){ falha(e); return; }
      req.onupgradeneeded = () => { const d = req.result; if(!d.objectStoreNames.contains(LOJA)) d.createObjectStore(LOJA); };
      req.onsuccess = () => ok(req.result);
      req.onerror = () => falha(req.error);
      req.onblocked = () => falha(new Error('bloqueado'));
    }).catch(e => { dbPromessa = null; throw new ErroIA('sem_cofre', 'Este navegador não deixa guardar a chave com segurança (modo anônimo ou navegador antigo). Use o Chrome atualizado, fora do modo anônimo.', 500); });
    return dbPromessa;
  }
  async function op(modo, fn){
    const d = await abrirDB();
    return new Promise((ok, falha) => {
      const tx = d.transaction(LOJA, modo), st = tx.objectStore(LOJA);
      let res; const r = fn(st);
      if(r) r.onsuccess = () => { res = r.result; };
      tx.oncomplete = () => ok(res);
      tx.onerror = () => falha(tx.error); tx.onabort = () => falha(tx.error);
    });
  }
  const ler = k => op('readonly', st => st.get(k));
  const gravar = (k, v) => op('readwrite', st => st.put(v, k));
  const apagar = k => op('readwrite', st => st.delete(k));
  async function chaveDoAparelho(uid){
    const nome = 'cripto:' + uid;
    let k = await ler(nome);
    if(k && k.type === 'secret') return k;
    k = await crypto.subtle.generateKey({ name:'AES-GCM', length:256 }, false, ['encrypt', 'decrypt']);   // false = não exportável
    await gravar(nome, k);
    return k;
  }
  const enc = new TextEncoder(), dec = new TextDecoder();
  const aad = (uid, provedor) => enc.encode('metatreino:aparelho:v1:' + uid + ':' + provedor);
  async function cifrar(uid, provedor, segredo){
    const k = await chaveDoAparelho(uid);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const c = await crypto.subtle.encrypt({ name:'AES-GCM', iv, additionalData: aad(uid, provedor) }, k, enc.encode(segredo));
    return { v:1, iv, c: new Uint8Array(c) };
  }
  async function decifrar(uid, provedor, caixa){
    try{
      const k = await chaveDoAparelho(uid);
      const p = await crypto.subtle.decrypt({ name:'AES-GCM', iv: caixa.iv, additionalData: aad(uid, provedor) }, k, caixa.c);
      return dec.decode(p);
    }catch(e){ throw new ErroIA('cofre_ilegivel', 'Não foi possível abrir a chave guardada neste aparelho. Conecte de novo.', 409); }
  }
  const finalDaChave = s => { s = String(s || '').trim(); return s.length >= 12 ? s.slice(-4) : ''; };

  // ---------- regras de uso (iguais às do servidor, agora contadas no aparelho) ----------
  const LIMITES_PADRAO = { porMinuto: 5, porDia: 50, orcamentoUSD: null };
  const TETO = { porMinuto: 20, porDia: 500 };
  const MAX_MSGS = 12, MAX_MSG = 4000, MAX_TOTAL = 20000, MAX_SAIDA = 900, JANELA_REPETIDA = 30000;
  const mesDe = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  const diaDe = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const ocupado = {}, ultimo = {};

  function Aluno(uid){
    const K = n => n + ':' + uid;
    const cred = () => ler(K('cred'));
    const exigir = async () => { const c = await cred(); if(!c) throw new ErroIA('sem_chave', 'Nenhuma IA conectada.', 404); return c; };
    const limitesDe = async () => Object.assign({}, LIMITES_PADRAO, (await ler(K('limites'))) || {});
    const usoDe = async t => (await ler(K('uso:' + mesDe(t)))) || { req:0, entrada:0, saida:0, custo:null, erros:0 };
    async function estado(){
      const c = await cred(), lim = await limitesDe(), uso = await usoDe(Date.now());
      if(!c) return { conectado:false, limites: lim, consumo: uso, noAparelho:true };
      return { conectado: !!c.ativo, salvo:true, provedor: c.provedor, final: c.final, modelo: c.modelo, modelos: c.modelos,
        permissoes: c.permissoes || [], validadoEm: c.validadoEm, ultimoUso: uso.ultimo || null, limites: lim, consumo: uso,
        semPreco:true, noAparelho:true, diretoConfirmado: !!DIRETO_CONFIRMADO[c.provedor] };
    }
    function limpo(e, k){
      if(e instanceof ErroIA){ e.message = semSegredo(e.message, k); return e; }
      return new ErroIA('erro_interno', 'Algo deu errado ao falar com a IA.', 500);
    }
    return {
      estado,
      async conectar({ provedor, chave }){
        if(!ADAPT[provedor]) throw new ErroIA('provedor_desconhecido', 'Provedor não suportado.');
        const k = typeof chave === 'string' ? chave.trim() : '';
        if(k.length < 20 || k.length > 400 || /\s/.test(k)) throw new ErroIA('chave_formato', 'Isso não parece uma chave de API. Copie a chave inteira, sem espaços.');
        let modelos;
        try{ modelos = await ADAPT[provedor].listarModelos(k); }catch(e){ throw limpo(e, k); }
        if(!modelos.length) throw new ErroIA('sem_modelos', 'A chave funcionou, mas o provedor não liberou nenhum modelo de texto para ela.', 422);
        const antes = await cred();
        const manter = antes && antes.provedor === provedor && modelos.some(m => m.id === antes.modelo) ? antes.modelo : null;
        const modelo = manter || (modelos.find(m => m.perfil === 'rapido') || modelos.find(m => m.perfil === 'equilibrado') || modelos[0]).id;
        const caixa = await cifrar(uid, provedor, k);
        await gravar(K('cred'), { v:1, provedor, caixa, final: finalDaChave(k), modelo, modelos, ativo:true,
          permissoes: antes && Array.isArray(antes.permissoes) ? antes.permissoes : [], criadoEm: (antes && antes.criadoEm) || Date.now(), validadoEm: Date.now() });
        return estado();
      },
      async atualizarModelos(){
        const c = await exigir(); const k = await decifrar(uid, c.provedor, c.caixa);
        try{ c.modelos = await ADAPT[c.provedor].listarModelos(k); }catch(e){ throw limpo(e, k); }
        if(!c.modelos.some(m => m.id === c.modelo) && c.modelos.length) c.modelo = (c.modelos.find(m => m.perfil === 'rapido') || c.modelos[0]).id;
        c.validadoEm = Date.now(); await gravar(K('cred'), c);
        return estado();
      },
      async escolherModelo({ modelo }){
        const c = await exigir();
        if(!c.modelos.some(m => m.id === modelo)) throw new ErroIA('modelo_inexistente', 'Este modelo não está na lista da sua chave.', 404);
        c.modelo = modelo; await gravar(K('cred'), c); return estado();
      },
      async permissoes({ assuntos }){
        const c = await exigir(); c.permissoes = (Array.isArray(assuntos) ? assuntos : []).filter(a => ASSUNTOS.includes(a));
        await gravar(K('cred'), c); return estado();
      },
      async ativar({ ativo }){ const c = await exigir(); c.ativo = !!ativo; await gravar(K('cred'), c); return estado(); },
      async excluir(){
        delete ultimo[uid];
        const d = await abrirDB();
        const chaves = await new Promise((ok, falha) => { const r = d.transaction(LOJA).objectStore(LOJA).getAllKeys(); r.onsuccess = () => ok(r.result || []); r.onerror = () => falha(r.error); });
        for(const k of chaves) if(typeof k === 'string' && k.endsWith(':' + uid)) await apagar(k);   // cred, limites, uso, rl e a chave do aparelho
        return { conectado:false, excluido:true, noAparelho:true };
      },
      async limites(n){
        const l = await limitesDe();
        if(n.porMinuto != null) l.porMinuto = Math.max(1, Math.min(TETO.porMinuto, Math.round(+n.porMinuto) || 1));
        if(n.porDia != null) l.porDia = Math.max(1, Math.min(TETO.porDia, Math.round(+n.porDia) || 1));
        if('orcamentoUSD' in n) l.orcamentoUSD = n.orcamentoUSD == null || n.orcamentoUSD === '' ? null : Math.max(0, Math.round(+n.orcamentoUSD * 100) / 100);
        await gravar(K('limites'), l); return estado();
      },
      async conversar({ mensagens, contexto, persona }){
        const c = await exigir();
        if(!c.ativo) throw new ErroIA('desconectado', 'A IA está desconectada. Reative nas configurações.', 409);
        const msgs = (Array.isArray(mensagens) ? mensagens : []).slice(-MAX_MSGS).filter(m => m && typeof m.texto === 'string' && m.texto.trim())
          .map(m => ({ papel: m.papel === 'ia' ? 'ia' : 'aluno', texto: m.texto.trim().slice(0, MAX_MSG) }));
        if(!msgs.length || msgs[msgs.length - 1].papel !== 'aluno') throw new ErroIA('sem_pergunta', 'Escreva uma pergunta.');
        let total = msgs.reduce((s, m) => s + m.texto.length, 0);
        while(total > MAX_TOTAL && msgs.length > 1) total -= msgs.shift().texto.length;
        const ctx = filtrarContexto(contexto, c.permissoes);
        const h = JSON.stringify({ m: msgs, c: ctx.texto, mod: c.modelo });
        const u0 = ultimo[uid];
        if(u0 && u0.h === h && Date.now() - u0.em < JANELA_REPETIDA) return Object.assign({}, u0.r, { repetida:true });
        if(ocupado[uid]) throw new ErroIA('aguarde', 'Ainda estou respondendo a pergunta anterior.', 409);
        // limites que o próprio aluno definiu
        const l = await limitesDe(), agora = Date.now(), min = Math.floor(agora / 60000), dia = diaDe(agora);
        const rl = (await ler(K('rl'))) || { min:-1, nMin:0, dia:'', nDia:0 };
        if(rl.min !== min){ rl.min = min; rl.nMin = 0; }
        if(rl.dia !== dia){ rl.dia = dia; rl.nDia = 0; }
        if(rl.nMin >= l.porMinuto) throw new ErroIA('limite_minuto', 'Muitas perguntas seguidas. Espere um minuto.', 429);
        if(rl.nDia >= l.porDia) throw new ErroIA('limite_dia', 'Você chegou ao limite de perguntas de hoje que definiu nas configurações.', 429);
        ocupado[uid] = true;
        let k = '';
        try{
          k = await decifrar(uid, c.provedor, c.caixa);
          rl.nMin++; rl.nDia++; await gravar(K('rl'), rl);
          const sistema = instrucoes({ persona, contextoTexto: ctx.texto, assuntos: ctx.assuntos, hojeISO: diaDe(agora) });
          const r = await ADAPT[c.provedor].conversar({ chave: k, modelo: c.modelo, sistema, mensagens: msgs, maxTokens: MAX_SAIDA });
          const sep = separarPropostas(semSegredo(r.texto, k));
          const u = await usoDe(agora); u.req++; u.entrada += r.uso.entrada; u.saida += r.uso.saida; u.ultimo = Date.now();
          await gravar(K('uso:' + mesDe(agora)), u);
          const resp = { texto: sep.texto, propostas: sep.propostas, provedor: c.provedor, modelo: c.modelo,
            perfil: ROTULO_PERFIL[(c.modelos.find(m => m.id === c.modelo) || {}).perfil] || '', uso: r.uso, custoEstimado: null, assuntos: ctx.assuntos };
          ultimo[uid] = { h, em: Date.now(), r: resp };
          return resp;
        }catch(e){
          try{ const u = await usoDe(agora); u.erros++; u.ultimoErro = { em: Date.now(), codigo: e.codigo || 'erro' }; await gravar(K('uso:' + mesDe(agora)), u); }catch(x){}
          throw limpo(e, k);
        }finally{ ocupado[uid] = false; k = ''; }
      }
    };
  }

  const ROTAS = {
    'GET /ia/estado': a => a.estado(),
    'POST /ia/conectar': (a, b) => a.conectar(b),
    'POST /ia/modelos': a => a.atualizarModelos(),
    'POST /ia/modelo': (a, b) => a.escolherModelo(b),
    'POST /ia/permissoes': (a, b) => a.permissoes(b),
    'POST /ia/ativar': (a, b) => a.ativar(b),
    'POST /ia/limites': (a, b) => a.limites(b),
    'POST /ia/conversar': (a, b) => a.conversar(b),
    'DELETE /ia/chave': a => a.excluir()
  };
  async function tratar(metodo, caminho, corpo, uid){
    const f = ROTAS[metodo + ' ' + caminho];
    if(!f) throw new ErroIA('rota', 'Rota inexistente.', 404);
    if(!uid) throw new ErroIA('sem_login', 'Entre na sua conta para usar a IA.', 401);
    if(!disponivel()) throw new ErroIA('sem_cofre', 'Este navegador não deixa guardar a chave com segurança (modo anônimo ou navegador antigo). Use o Chrome atualizado, fora do modo anônimo.', 500);
    const r = await f(Aluno(uid), corpo || {});
    return Object.assign({ ok:true }, r);
  }
  window.MTIALocal = { tratar, disponivel, DIRETO_CONFIRMADO, ENDERECOS,
    // só para os testes automáticos: lógica pura, sem chave
    _teste: { separarPropostas, filtrarContexto, semSegredo, traduzir, perfilDoModelo } };
})();
