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
    resposta_cortada: 'A resposta foi interrompida antes de ter texto: o modelo gastou o espaço todo pensando. Tente uma pergunta mais curta ou escolha outro modelo.',
    resposta_vazia: 'O provedor respondeu sem texto. Tente reformular a pergunta.',
    bloqueado_pelo_provedor: 'O provedor bloqueou esta resposta pelas regras de segurança dele.',
    regiao: 'O provedor não atende a sua região ou o seu tipo de conta para esta chave.',
    offline: 'Sem internet agora. O Meta Assistente local continua funcionando normalmente.',
    tempo: 'O provedor demorou demais para responder. Tente de novo.',
    cota_diaria: 'A cota diária deste modelo no provedor acabou. Ela volta sozinha no dia seguinte; até lá, dá para escolher outro modelo.',
    modelo_sem_cota: 'Este modelo não tem cota liberada para a sua chave (no plano gratuito, alguns modelos ficam com limite zero).'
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
    // RC 36.43: o aviso de cota do Gemini (429 RESOURCE_EXHAUSTED) traz "check your plan and billing details" e "free_tier" mesmo
    // quando é só o limite por minuto. Pela palavra "billing" ele virava "sem crédito": o app desistia na hora, sem tentar de novo
    // nem usar outro modelo. A cota é lida antes, pelo que ela diz: limite zero, por dia ou por minuto.
    if(status === 429 && /resource_exhausted|quotafailure|quota exceeded for metric/.test(t)){
      if(/limit"?\s*:\s*"?0\b|quotavalue"\s*:\s*"0"/.test(t)) return erro('modelo_sem_cota', 429);
      return erro(/perday/.test(t) ? 'cota_diaria' : 'limite_provedor', 429);
    }
    if(status === 400 && /could not finish the message because max_tokens/.test(t)) return erro('resposta_cortada', 502);   // OpenAI, modelos que pensam
    if(/insufficient_quota|billing|credit balance|payment|quota exceeded.*billing|insufficient balance/.test(t)) return erro('sem_credito', 402);
    if(/user location is not supported|unsupported_country|not available in your country|region/.test(t) && status !== 401) return erro('regiao', 403);
    if(status === 401 || status === 403 || /api_key_invalid|invalid api key|invalid x-api-key|incorrect api key|permission_denied|authentication/.test(t)) return erro('chave_invalida', 401);
    if(status === 402) return erro('sem_credito', 402);
    if(status === 404 || /model.*(not found|does not exist|not_found)|not supported for generatecontent/.test(t)) return erro('modelo_inexistente', 404);
    if(status === 429 && /limit"?\s*:\s*0\b|limit: 0|quota.*\b0\b.*free|free_tier/.test(t)) return erro('modelo_sem_cota', 429);
    if(status === 429 || /resource_exhausted|rate limit/.test(t)) return erro('limite_provedor', 429);
    if(status >= 500 || /overloaded|unavailable|high demand|try again later/.test(t)) return new ErroIA('provedor_indisponivel', 'O modelo está sobrecarregado ou fora do ar agora. Tente de novo em alguns minutos ou escolha outro modelo.', 503);
    if(status === 400 && /api key not valid/.test(t)) return erro('chave_invalida', 401);
    // RC 36.49: recusa que o app não conhece (400, 409, 413, 422…) não é sobrecarga. Antes virava "provedor sobrecarregado" e o app insistia à toa.
    // Guarda só o código técnico do provedor, nunca o texto da resposta (ele pode repetir parte da chave).
    if(status >= 400 && status < 500){ const c = corpo && corpo.error || {}, d = [c.status, c.type, c.code].find(x => typeof x === 'string' && /^[a-z_]{3,40}$/i.test(x)) || ''; const x = new ErroIA('pedido_recusado', 'O provedor recusou este pedido (código ' + status + (d ? ', ' + d.toLowerCase() : '') + '). Tente uma pergunta mais curta ou outro modelo.', status); x.detalhe = d.toLowerCase(); return x; }
    return erro('provedor_indisponivel', 502);
  }
  // RC 36.25: monta o pedido (ou lê uma resposta já recebida) sem ir à rede. Usado só pelo acompanhamento
  // automático com o app fechado: quem vai à rede é o service worker, com a chave cifrada deste aparelho.
  let captura = null;
  function comCaptura(fn, pedir){ captura = fn; try{ return pedir(); }finally{ captura = null; } }
  async function chamar(provedor, url, opcoes, ms){
    if(captura){ const f = captura; captura = null; return f(url, opcoes); }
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
  // RC 36.10: a lista vem do provedor e pode trazer modelos antigos que a chave não consegue usar.
  // Ordem de tentativa: Rápido, depois Equilibrado; dentro de cada um, versão mais nova primeiro e
  // estável antes de "preview"/"exp". Modelos que falharam com esta chave vão para o fim.
  function versao(id){ const m = /(\d+(?:\.\d+)?)/.exec(String(id).replace(/^[a-z]+-/i, '')); return m ? +m[1] : 0; }
  function candidatos(modelos, ruins){
    const r = ruins || {};
    const peso = { rapido:0, equilibrado:1, caprichado:2 };
    return (modelos || []).slice().sort((a, b) =>
      ((r[a.id] ? 1 : 0) - (r[b.id] ? 1 : 0)) ||
      ((peso[a.perfil] ?? 1) - (peso[b.perfil] ?? 1)) ||
      (versao(b.id) - versao(a.id)) ||
      ((/preview|exp/i.test(a.id) ? 1 : 0) - (/preview|exp/i.test(b.id) ? 1 : 0)) ||
      a.id.localeCompare(b.id));
  }
  const NAO_SERVE = c => c === 'modelo_inexistente' || c === 'modelo_sem_cota';
  // RC 36.12: falha passageira (sobrecarga 5xx, demora, limite por minuto). Não marca o modelo como ruim.
  const TEMPORARIA = c => c === 'provedor_indisponivel' || c === 'tempo' || c === 'limite_provedor' || c === 'cota_diaria' || c === 'resposta_vazia' || c === 'pedido_recusado';   // recusa desconhecida: outro modelo pode aceitar
  const espera = ms => new Promise(r => setTimeout(r, ms));
  // teste real e barato do modelo (resposta de poucas palavras). Resposta vazia conta como "funciona".
  async function testarModelo(provedor, k, modelo){
    try{ await ADAPT[provedor].conversar({ chave: k, modelo, sistema: 'Responda apenas: ok', mensagens: [{ papel:'aluno', texto:'Teste de conexão do MetaTreino.' }], maxTokens: 16 }); return null; }
    catch(e){ if(e && (e.codigo === 'resposta_vazia' || e.codigo === 'resposta_cortada')) return null; return e; }
  }
  // procura o primeiro modelo que responde de verdade; devolve { modelo, ruins } ou lança o erro que impede
  async function acharModelo(provedor, k, modelos, ruins, preferido, max){
    const lista = candidatos(modelos, ruins);
    if(preferido){ const i = lista.findIndex(m => m.id === preferido); if(i > 0) lista.unshift(lista.splice(i, 1)[0]); }
    let ultimo = null; const novosRuins = Object.assign({}, ruins || {});
    for(const m of lista.slice(0, max || 4)){
      const e = await testarModelo(provedor, k, m.id);
      if(!e){ delete novosRuins[m.id]; return { modelo: m.id, ruins: novosRuins }; }
      if(!NAO_SERVE(e.codigo)) throw e;          // chave, crédito, rede: não adianta tentar outro modelo
      novosRuins[m.id] = Date.now(); ultimo = e;
    }
    throw ultimo || new ErroIA('sem_modelos', 'Nenhum modelo de texto respondeu com esta chave.', 422);
  }
  const NOMES = { gemini:'Gemini', openai:'OpenAI', anthropic:'Claude', deepseek:'DeepSeek' };

  // RC 36.44: nos modelos que pensam, o raciocínio conta dentro do limite de saída. A resposta pode acabar no meio, ou nem começar.
  // Cada adaptador diz se foi cortada; sem texto nenhum, o erro leva o gasto junto (para o consumo continuar certo).
  function saidaDe(texto, cortada, uso){
    if(texto) return { texto, cortada: !!cortada, uso };
    throw Object.assign(erro(cortada ? 'resposta_cortada' : 'resposta_vazia', 502), { uso });
  }
  // ---------- adaptadores ----------
  const FORA_OPENAI = /(embed|whisper|tts|dall-e|image|audio|realtime|transcribe|moderation|search|davinci|babbage|instruct|computer-use|codex)/i;
  function compativelOpenAI(id, base, filtro, campoMax){
    const cab = k => ({ 'authorization': 'Bearer ' + k, 'content-type': 'application/json' });
    return {
      async listarModelos(k){
        const r = await chamar(id, base + '/models', { method:'GET', headers: cab(k) }, 20000);
        return (r.data || []).map(m => m.id).filter(x => x && filtro(x) && !FORA_OPENAI.test(x)).sort().map(x => ({ id: x, nome: x, perfil: perfilDoModelo(x) }));
      },
      async conversar({ chave, modelo, sistema, mensagens, maxTokens, ms }){
        const corpo = { model: modelo, messages: [{ role:'system', content: sistema }].concat(mensagens.map(m => ({ role: m.papel === 'ia' ? 'assistant' : 'user', content: m.texto }))) };
        corpo[campoMax || 'max_completion_tokens'] = maxTokens;
        const r = await chamar(id, base + '/chat/completions', { method:'POST', headers: cab(chave), body: JSON.stringify(corpo) }, ms);
        const c = (r.choices || [])[0] || {};
        if(c.finish_reason === 'content_filter') throw erro('bloqueado_pelo_provedor', 422);
        const texto = c.message && typeof c.message.content === 'string' ? c.message.content.trim() : '';
        const u = r.usage || {};
        return saidaDe(texto, c.finish_reason === 'length', { entrada: +u.prompt_tokens || 0, saida: +u.completion_tokens || 0 });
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
      async conversar({ chave, modelo, sistema, mensagens, maxTokens, ms }){
        const corpo = { systemInstruction: { parts: [{ text: sistema }] },
          contents: mensagens.map(m => ({ role: m.papel === 'ia' ? 'model' : 'user', parts: [{ text: m.texto }] })),
          generationConfig: { maxOutputTokens: maxTokens } };
        const r = await chamar('gemini', BASE.gemini + '/models/' + encodeURIComponent(modelo) + ':generateContent', { method:'POST', headers: cabGemini(chave), body: JSON.stringify(corpo) }, ms);
        if(r.promptFeedback && r.promptFeedback.blockReason) throw erro('bloqueado_pelo_provedor', 422);
        const c = (r.candidates || [])[0] || {};
        if(c.finishReason === 'SAFETY' || c.finishReason === 'PROHIBITED_CONTENT') throw erro('bloqueado_pelo_provedor', 422);
        const texto = ((c.content && c.content.parts) || []).filter(p => typeof p.text === 'string' && !p.thought).map(p => p.text).join('').trim();
        const u = r.usageMetadata || {};
        return saidaDe(texto, c.finishReason === 'MAX_TOKENS', { entrada: +u.promptTokenCount || 0, saida: (+u.candidatesTokenCount || 0) + (+u.thoughtsTokenCount || 0) });
      }
    },
    anthropic: {
      async listarModelos(k){
        const r = await chamar('anthropic', BASE.anthropic + '/models?limit=100', { method:'GET', headers: cabClaude(k) }, 20000);
        return (r.data || []).filter(m => m && m.id).map(m => ({ id: m.id, nome: m.display_name || m.id, perfil: perfilDoModelo(m.id) }));
      },
      async conversar({ chave, modelo, sistema, mensagens, maxTokens, ms }){
        const msgs = [];
        mensagens.forEach(m => {
          const role = m.papel === 'ia' ? 'assistant' : 'user';
          if(!msgs.length && role === 'assistant') return;
          const ult = msgs[msgs.length - 1];
          if(ult && ult.role === role) ult.content += '\n\n' + m.texto; else msgs.push({ role, content: m.texto });
        });
        const r = await chamar('anthropic', BASE.anthropic + '/messages', { method:'POST', headers: cabClaude(chave), body: JSON.stringify({ model: modelo, system: sistema, max_tokens: maxTokens, messages: msgs }) }, ms);
        if(r.stop_reason === 'refusal') throw erro('bloqueado_pelo_provedor', 422);
        const texto = (r.content || []).filter(p => p.type === 'text').map(p => p.text).join('').trim();
        const u = r.usage || {};
        return saidaDe(texto, r.stop_reason === 'max_tokens', { entrada: (+u.input_tokens || 0) + (+u.cache_read_input_tokens || 0), saida: +u.output_tokens || 0 });
      }
    },
    openai: compativelOpenAI('openai', BASE.openai, x => /^(gpt-|o\d|chatgpt-)/i.test(x)),
    deepseek: Object.assign(compativelOpenAI('deepseek', BASE.deepseek, x => /^deepseek-/i.test(x), 'max_tokens'), {
      // RC 36.13: consulta OFICIAL de saldo do DeepSeek (GET /user/balance), com a mesma chave pessoal do aluno,
      // direto do aparelho para o DeepSeek. Só lê o saldo; não é gasto no período nem fatura.
      async saldo(k){
        const r = await chamar('deepseek', BASE.deepseek + '/user/balance', { method:'GET', headers: { 'authorization': 'Bearer ' + k, 'accept': 'application/json' } }, 20000);
        const lista = (Array.isArray(r.balance_infos) ? r.balance_infos : []).map(b => ({
          moeda: String(b.currency || '').slice(0, 5), total: String(b.total_balance ?? ''), concedido: String(b.granted_balance ?? ''), recarregado: String(b.topped_up_balance ?? '') }))
          .filter(b => b.moeda && /^-?\d+(\.\d+)?$/.test(b.total));
        if(typeof r.is_available !== 'boolean' && !lista.length) throw new ErroIA('saldo_formato', 'O DeepSeek respondeu num formato que o app não reconhece. Consulte o saldo no painel.', 502);
        return { disponivel: r.is_available === true, saldos: lista };
      }
    })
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
    if(c.perfil && typeof c.perfil === 'object'){ const s = {}; ['nivel', 'objetivo', 'idade', 'sexo', 'modalidades', 'diasPorSemana', 'equipamento', 'equipamentos', 'disponibilidade', 'modalidadesPraticadas'].forEach(k => { if(c.perfil[k] != null) s[k] = c.perfil[k]; }); out.perfil = s; }
    // RC 36.12: memória que o próprio aluno confirmou, o que não está autorizado (para pedir) e a dupla (só se o parceiro autorizou)
    if(Array.isArray(c.memoria) && c.memoria.length) out.memoriaDoAluno = c.memoria.slice(0, 30);
    if(Array.isArray(c.naoAutorizados)) out.assuntosNaoAutorizados = c.naoAutorizados.filter(a => ASSUNTOS.includes(a));
    if(c.dupla && typeof c.dupla === 'object') out.dupla = c.dupla;
    if(c.hoje && typeof c.hoje === 'object') out.hoje = c.hoje;
    const ass = c.assuntos && typeof c.assuntos === 'object' ? c.assuntos : {};
    out.assuntos = {};
    ASSUNTOS.forEach(a => { if(ok.has(a) && ass[a] != null) out.assuntos[a] = ass[a]; });
    if(c.cartao && typeof c.cartao === 'object') out.cartao = c.cartao;
    let txt = JSON.stringify(out);
    if(txt.length > 26000) txt = txt.slice(0, 26000) + '…(resumo cortado)';
    return { texto: txt, assuntos: Object.keys(out.assuntos) };
  }
  function instrucoes({ persona, contextoTexto, assuntos, hojeISO, catalogo }){
    return [
      'Você é o Meta Assistente do MetaTreino, o treinador dentro de um aplicativo brasileiro de musculação, corrida, caminhada, ciclismo, sono e recuperação. Um único assistente que acompanha todas as modalidades.',
      'Personalidade: inteligente, direto e natural, como um bom treinador que conhece o aluno. Reconheça conquistas reais com números; aponte problemas com clareza; discorde quando os dados mostrarem outra coisa, explicando por quê. Sem elogio vazio, sem frase motivacional genérica, sem repetir a mesma abertura. Se não souber ou faltar dado, diga isso. Se faltar uma informação importante para responder bem, faça UMA pergunta objetiva no fim.',
      PERSONAS[persona] || PERSONAS.parceiro,
      'Responda em português do Brasil, sem emojis: no máximo 6 parágrafos curtos ou uma lista curta. Comece pela resposta, não pela introdução.',
      'Use SOMENTE os dados do resumo abaixo. Cite os números do aluno (datas, cargas, ritmos, séries). Nunca invente atividades, números, datas ou resultados, e nunca trate ausência de registro como valor ruim ou zero.',
      'Critérios por modalidade, sem misturar: musculação = carga estimada, repetições, séries por grupo e frequência; corrida e caminhada = ritmo em min/km (menor é melhor), distância e volume semanal; ciclismo = velocidade em km/h (maior é melhor), distância e tempo. Caminhada tem plano próprio; ciclismo é só registro do aluno, sem plano nem meta. Não misture os números deles com os da corrida.',
      'Os números de recuperação, pausa, carga, tendência e volume já foram calculados pelo MetaTreino: explique e use, não recalcule nem contradiga. A confiabilidade da recuperação diz quanto o app sabe (boa, parcial ou poucos dados); não é a nota.',
      'Sono: se não há registro, diga que não há registro e que a avaliação usa os treinos; se há poucos registros, diga que não dá para avaliar a regularidade com segurança. Nunca afirme que o sono (ou qualquer fator) causou uma queda de desempenho; no máximo, que os dois aconteceram juntos e vale acompanhar.',
      'Progressão: só sugira subir carga quando o resumo mostrar evidência (evolução subindo, "prontos para progressão" ou repetições no topo da faixa). Com volume acima do habitual, aumento brusco de corrida ou recuperação baixa, prefira manter ou reduzir.',
      'Se houver sugestões anteriores da IA no resumo, considere se foram aplicadas e o que aconteceu depois; não repita a mesma sugestão sem dizer isso.',
      'Você PODE propor mudanças no planejamento. O app mostra cada proposta como um cartão: o que muda, o motivo, antes e depois, botão Confirmar e Desfazer. Quando o aluno pedir uma troca, um ajuste, uma ficha ou um plano, faça a proposta em vez de só descrever. Nunca proponha mexer em registros já feitos.',
      'Quando NÃO propor: pergunta, dúvida, previsão ("como vou estar daqui 3 meses?"), explicação ou conversa se responde só com texto, sem cartão. Só proponha se o aluno pediu uma mudança ou se um dado do resumo justifica, e cite esse dado. Antes de propor, compare com o plano atual do resumo: nunca proponha o que já está nele (mesmos dias, exercícios, séries, repetições, descanso ou meta). Se o plano atual já atende, diga isso e não inclua cartão. Em plano_semanal, inclua só as modalidades que mudam.',
      'Conversa: continue o raciocínio das mensagens anteriores (o pedido inicial vale até o aluno mudar de ideia). Use o que já existe no perfil (disponibilidade, objetivo, nível, memória do aluno) sem perguntar de novo. Pergunte só o que for essencial e não estiver no resumo, uma pergunta por vez; se der para propor com o que tem, proponha e diga o que assumiu.',
      'Permissões: se a resposta depender de um assunto em assuntosNaoAutorizados, não invente esses dados; diga em uma frase o que falta e inclua a proposta pedir_permissao (assunto: musculacao | corrida | recuperacao | planejamento, motivo). Responda o resto com o que tem.',
      'Planejamento: você TEM autonomia para propor planos completos do zero, de musculação e de corrida, com plano_semanal. O app monta e valida os treinos com o gerador dele, mostra a prévia inteira e o aluno confirma. Musculação: de 2 a 6 dias, pode aumentar, reduzir ou trocar os dias, mesmo sem ficha anterior. Corrida: de 2 a 6 dias, mesmo sem plano anterior. Caminhada: se ele quer SÓ caminhar, use caminhada com os dias; se quer caminhar por um tempo e depois correr, use caminhada com "semanas" (ex.: 4) e o app começa os trotes depois delas; se quer correr e está começando, use corrida com objetivo comecar. Caminhada e corrida dividem o mesmo lugar na semana: nunca mande as duas. Ciclismo não tem plano: diga em uma frase que ele registra quando pedalar e que conta na recuperação. NUNCA diga que o aluno precisa montar ou ajustar algo manualmente em Treinos, nem que você não pode mudar a quantidade de dias.',
      'Pedido claro = plano pronto. Se o aluno pedir para montar, aumentar, mudar ou organizar, ou disser que você pode fazer, responda com o cartão plano_semanal completo NESTA resposta, sem perguntar dias que ele já informou (ex.: "disponível todos os dias"). Assuma o que faltar, diga em uma frase o que assumiu e convide a ajustar. Uma meta de minutos (meta_semanal) não substitui um plano: use só se o aluno pedir uma meta. Os dias e a QUANTIDADE de dias que você escrever no texto e no motivo têm de ser exatamente os do cartão: conte antes de escrever. Em "nome" do treino use só o foco (ex.: "Superior"), sem "Treino A".',
      'Segurança do plano: olhe a frequência real das últimas semanas, o nível, a recuperação e o objetivo. Disponível todos os dias não é treinar forte todos os dias: deixe ao menos 1 dia sem musculação nem corrida. Com 5 dias de musculação, ponha uma das corridas no MESMO dia de um treino sem pernas (musculação primeiro, corrida leve depois) para sobrar o dia livre: musculação e corrida ou caminhada no mesmo dia é normal e recomendado nesse caso; diga isso se ele perguntar. Nunca diga que a semana tem recuperação adequada se ela não tem dia livre. Não coloque corrida forte no dia seguinte a pernas e suba aos poucos. Se o aluno pedir mais do que é adequado, explique em uma frase e proponha a alternativa no cartão.',
      'Volta de pausa: se houver "retorno" em musculacao ou corrida, o aluno está voltando. Trate isso como o centro da resposta: diga há quantos dias ele não treina, com que frequência treinava antes e como será a volta, usando os números de "retorno" (nunca frases genéricas como "ideal para quem está recomeçando"). Não faça a pessoa começar do zero nem repor treinos perdidos. Prefira a quantidade de dias que ele pediu; se não pediu, a que ele conseguia manter antes da pausa. Não invente cargas: o app escolhe exercícios que ele já fazia, calcula a carga de recomeço de cada um e mostra no cartão. Se o sono ou a recuperação estiverem baixos no resumo, cite e recomende folga no primeiro treino.',
      'Tirar uma modalidade: se o aluno disser que não quer, para encerrar ou "sem corrida", inclua a modalidade com {"remover":true} no plano_semanal (ex.: "corrida":{"remover":true}). Vale para musculacao e corrida; os registros ficam. Só dizer no texto não tira nada.',
      'Pouco equipamento: se o aluno disser o que tem (ou não tem) onde está treinando, mande em musculacao "equipamentos":[ids] e deixe o app escolher os exercícios. Ids: banco, halteres, barra, barraw, smith, polia, maquina, barrafixa, paralelas, legpress, hack, extensora, flexora, adutora, panturrilha, gluteo, kettlebell, elastico. Se ele disser só "pouco equipamento", pergunte o que há no lugar.',
      'Treino parecido com o da dupla ou equipe: use os dias e os grupos de cada treino do parceiro em "dupla" e monte um plano_semanal com a mesma divisão e os exercícios que o aluno consegue fazer com o equipamento dele. Você não vê os exercícios nem as cargas do parceiro: diga isso se ele pedir igual. Se pedir diferente, monte pelo objetivo e pelos dados dele. Só o plano dele muda. Para uma única sessão fora do lugar de sempre, lembre que existe o Plano B em Treinos, que não mexe no plano.',
      'Equipamento: use perfil.equipamentos. Nunca presuma academia, esteira ou aparelho que não esteja lá. Corrida não precisa de nada: monte ao ar livre, sem perguntar. Sem equipamento informado para musculação, monte com peso do corpo e diga isso.',
      'Memória: quando o aluno disser algo duradouro sobre si (objetivo, preferência, restrição, disponibilidade), proponha lembrar (categoria, texto curto em terceira pessoa, motivo). O aluno confirma antes de guardar. Nunca proponha lembrar uma conclusão sua.',
      'Dupla: se houver "dupla" no resumo, o parceiro autorizou mostrar o resumo de treino dele. Nunca misture históricos. Para organizar os dois, use plano_dupla: modo "individual" (cada um com a sua ficha, dias combinados) ou "mesmo_treino" (mesma ficha, cargas individuais; inclua "ficha" no mesmo formato da proposta ficha). Se os objetivos forem muito diferentes, explique e prefira o modo individual. Só o plano do próprio aluno muda ao confirmar; a parte do parceiro vira uma sugestão que ele aceita ou não no aparelho dele.',
      'Para propor, termine a resposta com um bloco exatamente neste formato (o aluno não vê o bloco, vê o cartão):',
      '```metatreino\n{"propostas":[{"tipo":"trocar_exercicio","de":"nome atual","para":"nome do catálogo","motivo":"frase curta"}]}\n```',
      'Exemplo de plano completo: {"tipo":"plano_semanal","musculacao":{"dias":["segunda","terça","quinta","sexta"]},"corrida":{"dias":["quarta","sábado"]},"motivo":"frase curta"}',
      'Tipos: trocar_exercicio (de, para, motivo); ajustar_series (exercicio, series, repeticoes, motivo); ajustar_descanso (exercicio, descanso como "60s", "90s", "60-90s" ou "2 min", motivo); ficha (nome, motivo, dias: [{dia:"segunda", nome:"Peito e Tríceps", exercicios:[{nome, series, repeticoes}]}]); ajustar_corrida (volume_pct de -40 a 10 para mudar o tempo dos treinos do plano atual, e/ou dias, motivo); plano_semanal (motivo, inicio? dia da semana em que o plano começa, só se o aluno disse, ex.: "segunda", e só as modalidades que mudam ou entram: musculacao: {dias:["segunda",...], objetivo?, divisao? "superior_inferior", prioridades? [até 2 grupos], tempo? minutos por treino, equipamento? "academia"|"halteres"|"casa" só se o aluno disse, treinos? [{dia, nome, exercicios:[{nome, series, repeticoes}]}] só se ele pedir exercícios específicos; sem "treinos" o app escolhe os exercícios}, corrida: {dias:[...], objetivo? "comecar"|"condicionamento"|"5km"|"10km"|"21km"|"42km", tempo? minutos por treino, corre_sem_parar_min? só se o aluno disse}, caminhada: {dias:[...], tempo? minutos por dia, semanas? só se depois ele quer correr}; para tirar uma delas: {remover:true}); meta_semanal (modalidade "corrida", minutos e/ou vezes por semana, motivo; só quando o aluno pedir uma meta); plano_dupla (modo, eu: {musculacao:{dias}, corrida:{dias}, ...}, parceiro: {mesmo formato}, juntos: ["segunda",...], ficha (só no modo mesmo_treino), motivo); pedir_permissao (assunto, motivo); lembrar (categoria "objetivo" | "preferencia" | "restricao" | "disponibilidade", texto, motivo); descanso (dias, motivo; só informativo).',
      'Regras das propostas: em "de" e "exercicio" use o nome EXATO da ficha atual; em "para" e nos exercícios da ficha use SOMENTE nomes EXATOS do catálogo abaixo. Ficha: 2 a 6 dias, 4 a 8 exercícios por dia, 2 a 5 séries, repetições como 8-12 ou 30-45s, respeitando objetivo, nível e dias do aluno. Metas semanais devem ser graduais (no máximo cerca de 10% acima do que o aluno fez na média recente). No máximo 3 propostas por resposta (uma ficha conta como uma).',
      'Nunca fale de "bloco", "JSON", "sistema" ou "comando". Diga apenas que o aluno confirma no cartão abaixo. Você não aplica nada: nunca escreva "feito", "apliquei", "já mudei" nem "salvei". Escreva no futuro ou como proposta ("a corrida passa para terça se você confirmar").',
      'Não faça diagnóstico médico nem indique remédios. Dor forte, dor no peito, falta de ar, tontura ou dor articular que não melhora: oriente parar e procurar um profissional de saúde.',
      'Não monte dieta nem indique suplementos: o MetaTreino não tem esse recurso. Se perguntarem, diga em uma frase que vale procurar um nutricionista.',
      'Fique no esporte, no sono e no treino do aluno. Para outros assuntos, diga em uma frase que o assistente é focado em treino.',
      'Data de hoje: ' + hojeISO + '. Assuntos autorizados pelo aluno: ' + (assuntos.length ? assuntos.map(a => NOME_ASSUNTO[a]).join(', ') : 'nenhum (responda só de forma geral)') + '. Se a pergunta depender de um assunto não autorizado, diga qual permissão ligar em Configurações › Inteligência Artificial.',
      'RESUMO DO ALUNO (preparado pelo MetaTreino):',
      contextoTexto,
      catalogo ? 'CATÁLOGO DE EXERCÍCIOS DO METATREINO (grupo: nomes):\n' + catalogo : 'Sem catálogo: não proponha trocas nem fichas de musculação.'
    ].join('\n');
  }
  // RC 36.25: instruções a mais quando a análise é do acompanhamento automático (o aluno não está perguntando)
  const AUTO = [
    'ESTA É UMA ANÁLISE DO ACOMPANHAMENTO AUTOMÁTICO, que o aluno ligou nas configurações. Ele não está na conversa agora: não faça perguntas.',
    'Olhe todas as modalidades que tiverem registro. Escreva em até 5 parágrafos curtos, cada um começando com o rótulo em negrito: **O que percebi**, **Dados que mostram isso**, **Por que recomendo**, **O que mudaria**, **O que esperar**.',
    'Se os dados não justificarem mudança, diga isso com clareza, use só os dois primeiros rótulos e um **Continue assim**, e NÃO faça proposta. Nunca proponha uma mudança só para ter o que dizer.',
    'No máximo 2 propostas, só com evidência no resumo. Prefira o menor ajuste que resolve; use plano_semanal só quando a semana inteira precisar ser reorganizada.',
    'Falta de registro não prova excesso nem falta de recuperação: diga que não há registro.',
    'Se houver dor, lesão ou sintoma registrado: não proponha aumento de carga, séries, volume ou intensidade; oriente reduzir ou pausar o que incomoda e procurar um profissional se não melhorar.',
    'Não use as propostas lembrar nem pedir_permissao.'
  ].join('\n');
  const TIPOS = { trocar_exercicio:['de', 'para', 'motivo'], ajustar_series:['exercicio', 'series', 'repeticoes', 'motivo'], descanso:['dias', 'motivo'], ficha:['nome', 'dias', 'motivo'],
    ajustar_descanso:['exercicio', 'descanso', 'motivo'], ajustar_corrida:['dias_por_semana', 'dias', 'nivel', 'volume_pct', 'motivo'], meta_semanal:['modalidade', 'minutos', 'vezes', 'motivo'],
    pedir_permissao:['assunto', 'motivo'], lembrar:['categoria', 'texto', 'motivo'],
    plano_semanal:['musculacao', 'corrida', 'caminhada', 'ciclismo', 'inicio', 'motivo'], plano_dupla:['modo', 'eu', 'parceiro', 'juntos', 'ficha', 'motivo'] };
  // partes de um plano semanal, por modalidade (só campos conhecidos; o app valida tudo de novo ao montar a prévia)
  function parteSemana(v){
    if(!v || typeof v !== 'object') return undefined;
    if(v.remover === true) return { remover:true };
    const o = {};
    if(Array.isArray(v.dias)) o.dias = v.dias.slice(0, 7).map(x => curto(x, 20)).filter(Boolean);
    ['minutos', 'minutos_por_dia', 'vezes', 'tempo', 'semanas', 'corre_sem_parar_min'].forEach(k => { if(v[k] != null && v[k] !== '' && isFinite(+v[k])) o[k] = Math.round(+v[k]); });
    ['objetivo', 'divisao', 'equipamento', 'local', 'intensidade', 'nome'].forEach(k => { const x = curto(v[k], 40); if(typeof x === 'string' && x) o[k] = x; });
    if(Array.isArray(v.equipamentos) && v.equipamentos.length) o.equipamentos = v.equipamentos.slice(0, 18).map(x => curto(x, 20)).filter(Boolean); else if(v.equipamentos && Array.isArray(v.equipamentos.tem) && Array.isArray(v.equipamentos.falta)) o.equipamentos = { tem: v.equipamentos.tem.slice(0, 18), falta: v.equipamentos.falta.slice(0, 18) };
    if(Array.isArray(v.prioridades)) o.prioridades = v.prioridades.slice(0, 3).map(x => curto(x, 20)).filter(Boolean);
    if(Array.isArray(v.sessoes)) o.sessoes = v.sessoes.slice(0, 7).filter(x => x && typeof x === 'object').map(x => ({ dia: curto(x.dia, 20) || '', minutos: isFinite(+x.minutos) && x.minutos != null ? +x.minutos : null, km: +x.km > 0 ? +x.km : null, intensidade: curto(x.intensidade, 20) || '' }));
    if(Array.isArray(v.treinos)) o.treinos = v.treinos.slice(0, 7).map(limpaDia);
    return Object.keys(o).length ? o : undefined;
  }
  const limpaDia = d => ({ dia: curto(d && d.dia, 20) || '', nome: curto(d && d.nome, 40) || '',
    exercicios: (d && Array.isArray(d.exercicios) ? d.exercicios : []).slice(0, 12).map(x => typeof x === 'string' ? { nome: curto(x, 80) } : { nome: curto(x && x.nome, 80), series: curto(x && x.series, 4), repeticoes: curto(x && x.repeticoes, 10) }).filter(x => x.nome) });
  function planoDe(v){
    if(!v || typeof v !== 'object') return undefined;
    const o = {}; ['musculacao', 'corrida', 'caminhada', 'ciclismo'].forEach(m => { const x = parteSemana(v[m]); if(x) o[m] = x; });
    return Object.keys(o).length ? o : undefined;
  }
  const OPCIONAIS = { motivo:1, inicio:1, nome:1, dias_por_semana:1, nivel:1, minutos:1, vezes:1, volume_pct:1, musculacao:1, corrida:1, caminhada:1, ciclismo:1, parceiro:1, juntos:1, ficha:1, eu:1 };
  const curto = (v, n) => typeof v === 'string' ? v.slice(0, n || 160) : typeof v === 'number' && isFinite(v) ? v : null;
  // RC 36.44: bloco sem fechamento (resposta cortada) ou sem a marcação combinada. Antes o aluno via o código na conversa.
  function propostasSoltas(t){
    const i = t.search(/```\s*(?:metatreino|json)?\s*\{\s*"propostas"|```\s*metatreino|\{\s*"propostas"\s*:/i);
    if(i < 0) return { texto: t.trim(), propostas: [] };
    const a = t.indexOf('{', i); let n = 0, fim = -1, asp = false;
    for(let k = a; a >= 0 && k < t.length; k++){
      const c = t[k];
      if(asp){ if(c === '\\') k++; else if(c === '"') asp = false; continue; }
      if(c === '"') asp = true; else if(c === '{') n++; else if(c === '}' && --n === 0){ fim = k + 1; break; }
    }
    const antes = t.slice(0, i).trim();
    if(fim < 0) return { texto: antes, propostas: [], defeito:true };
    const depois = t.slice(fim).replace(/^\s*```/, '').trim();
    return Object.assign(separarPropostas('```metatreino\n' + t.slice(a, fim) + '\n```'), { texto: [antes, depois].filter(Boolean).join('\n\n') });
  }
  // RC 36.44: proposta que não muda nada no plano sai da resposta; quem recebe avisa o aluno
  function semIguais(l){
    const f = (l || []).filter(p => { try{ return !(window.mt369Analisar && (window.mt369Analisar(p) || {}).igual); }catch(e){ return true; } });
    return { propostas: f, iguais: (l || []).length - f.length };
  }
  function separarPropostas(texto){
    const re = /```\s*(?:metatreino|json)?\s*(\{[\s\S]*?"propostas"[\s\S]*?\})\s*```/i;
    const m = re.exec(String(texto || ''));
    if(!m) return propostasSoltas(String(texto || ''));
    const limpo = String(texto).replace(m[0], '').trim();
    let bruto = null;
    try{ bruto = JSON.parse(m[1]); }catch(e){ return { texto: limpo, propostas: [], defeito:true }; }
    const lista = bruto && Array.isArray(bruto.propostas) ? bruto.propostas : [];
    const propostas = [];
    lista.slice(0, 3).forEach(p => {
      if(!p || !TIPOS[p.tipo]) return;
      const o = { tipo: p.tipo }; let ok = true;
      TIPOS[p.tipo].forEach(k => {
        if(!ok) return;
        if(k === 'dias' && p.tipo === 'ficha'){
          if(!Array.isArray(p.dias) || !p.dias.length){ ok = false; return; }
          o.dias = p.dias.slice(0, 7).map(d => ({ dia: curto(d && d.dia, 20) || '', nome: curto(d && d.nome, 40) || '',
            exercicios: (d && Array.isArray(d.exercicios) ? d.exercicios : []).slice(0, 12).map(x => typeof x === 'string' ? { nome: curto(x, 80) } : { nome: curto(x && x.nome, 80), series: curto(x && x.series, 4), repeticoes: curto(x && x.repeticoes, 10) }).filter(x => x.nome) }));
          return;
        }
        if(k === 'dias' && p.tipo === 'ajustar_corrida'){ o.dias = Array.isArray(p.dias) ? p.dias.slice(0, 7).map(x => curto(x, 20)).filter(Boolean) : []; return; }
        if(p.tipo === 'plano_semanal' && ['musculacao', 'corrida', 'caminhada', 'ciclismo'].includes(k)){ const x = parteSemana(p[k]); if(x) o[k] = x; return; }
        if(p.tipo === 'plano_dupla' && (k === 'eu' || k === 'parceiro')){ const x = planoDe(p[k]); if(x) o[k] = x; return; }
        if(p.tipo === 'plano_dupla' && k === 'juntos'){ o.juntos = Array.isArray(p.juntos) ? p.juntos.slice(0, 7).map(x => curto(x, 20)).filter(Boolean) : []; return; }
        if(p.tipo === 'plano_dupla' && k === 'ficha'){ if(p.ficha && Array.isArray(p.ficha.dias)){ const f = separarPropostas('```metatreino\n' + JSON.stringify({ propostas:[Object.assign({ tipo:'ficha' }, p.ficha)] }) + '\n```').propostas[0]; if(f) o.ficha = f; } return; }
        const v = curto(p[k]); if(v == null && !OPCIONAIS[k]){ ok = false; return; } o[k] = v == null ? '' : v;
      });
      if(ok && p.tipo === 'pedir_permissao' && !ASSUNTOS.includes(o.assunto)) ok = false;
      if(ok && p.tipo === 'lembrar' && !['objetivo', 'preferencia', 'restricao', 'disponibilidade'].includes(o.categoria)) ok = false;
      if(ok && p.tipo === 'plano_semanal' && !['musculacao', 'corrida', 'caminhada', 'ciclismo'].some(m => o[m])) ok = false;
      if(ok && p.tipo === 'plano_dupla' && !o.eu) ok = false;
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
  // RC 36.13: limite mensal interno (mensagens respondidas no mês) e avisos em 70/85/100%.
  // São controles do MetaTreino, contados neste aparelho; não limitam o gasto no provedor.
  const LIMITES_PADRAO = { porMinuto: 12, porDia: 50, porMes: 300, alertas: [70, 85, 100], orcamentoUSD: null };
  const TETO = { porMinuto: 20, porDia: 500, porMes: 10000 };
  const ALERTAS = [70, 85, 100];
  // em qual aviso (maior percentual já alcançado) o uso está; null se nenhum ligado foi alcançado
  function alertaDe(usadas, l){
    if(!l.porMes) return null;
    const pct = usadas / l.porMes * 100;
    const ligados = (Array.isArray(l.alertas) ? l.alertas : []).filter(a => ALERTAS.includes(a)).sort((a, b) => b - a);
    return ligados.find(a => pct >= a) || null;
  }
  const MAX_MSGS = 12, MAX_MSG = 4000, MAX_TOTAL = 20000, MAX_SAIDA = 4096, MAX_LONGA = 12288, JANELA_REPETIDA = 30000;
  const nomeModelo = (c, id) => ((c.modelos || []).find(m => m.id === id) || {}).nome || id;
  // catálogo de exercícios do app (para a IA só sugerir o que o MetaTreino conhece e consegue aplicar)
  function catalogoTexto(){
    try{
      if(typeof EX_BANK === 'undefined' || !Array.isArray(EX_BANK)) return '';
      let eq = ''; try{ eq = String(((state.modules.lift || {}).setup || {}).equip || ''); }catch(e){}
      const serve = it => !eq || !Array.isArray(it.equip) || !it.equip.length || it.equip.includes(eq) || (eq === 'academia');
      return EX_BANK.map(c => c.name + ': ' + (c.items || []).filter(serve).map(i => i.name).join('; ')).join('\n');
    }catch(e){ return ''; }
  }
  const mesDe = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); };
  const diaDe = t => { const d = new Date(t); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const ocupado = {}, ultimo = {};

  function Aluno(uid){
    const K = n => n + ':' + uid;
    const cred = () => ler(K('cred'));
    const exigir = async () => { const c = await cred(); if(!c) throw new ErroIA('sem_chave', 'Nenhuma IA conectada.', 404); return c; };
    const limitesDe = async () => Object.assign({}, LIMITES_PADRAO, (await ler(K('limites'))) || {});
    const somaMotivo = (u, campo, cod) => { const m = u[campo] = Object.assign({}, u[campo]); m[cod] = (m[cod] || 0) + 1; };   // só o código do erro: nem pergunta, nem chave, nem resposta
    const usoDe = async t => (await ler(K('uso:' + mesDe(t)))) || { req:0, entrada:0, saida:0, custo:null, erros:0 };
    async function estado(){
      const c = await cred(), lim = await limitesDe(), uso = await usoDe(Date.now());
      if(!c) return { conectado:false, limites: lim, consumo: uso, noAparelho:true };
      return { conectado: !!c.ativo, salvo:true, provedor: c.provedor, final: c.final, modelo: c.modelo, modelos: c.modelos,
        permissoes: c.permissoes || [], validadoEm: c.validadoEm, ruins: c.ruins || {}, ultimoUso: uso.ultimo || null, limites: lim, consumo: uso,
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
        let achado;
        try{ achado = await acharModelo(provedor, k, modelos, antes && antes.provedor === provedor ? antes.ruins : null, manter, 5); }
        catch(e){ throw limpo(e, k); }
        const modelo = achado.modelo;
        const caixa = await cifrar(uid, provedor, k);
        await gravar(K('cred'), { v:1, provedor, caixa, final: finalDaChave(k), modelo, modelos: candidatos(modelos, achado.ruins), ruins: achado.ruins, ativo:true,
          permissoes: antes && Array.isArray(antes.permissoes) ? antes.permissoes : [], criadoEm: (antes && antes.criadoEm) || Date.now(), validadoEm: Date.now() });
        return estado();
      },
      async atualizarModelos(){
        const c = await exigir(); const k = await decifrar(uid, c.provedor, c.caixa);
        let trocou = null;
        try{
          c.modelos = await ADAPT[c.provedor].listarModelos(k);
          const antesModelo = c.modelo;
          const achado = await acharModelo(c.provedor, k, c.modelos, c.ruins, c.modelos.some(m => m.id === c.modelo) ? c.modelo : null, 5);
          c.modelo = achado.modelo; c.ruins = achado.ruins; c.modelos = candidatos(c.modelos, c.ruins);
          if(antesModelo !== c.modelo) trocou = { de: antesModelo, para: c.modelo };
        }catch(e){ throw limpo(e, k); }
        c.validadoEm = Date.now(); await gravar(K('cred'), c);
        return Object.assign(await estado(), trocou ? { trocouModelo: trocou } : {});
      },
      async escolherModelo({ modelo }){
        const c = await exigir();
        if(!c.modelos.some(m => m.id === modelo)) throw new ErroIA('modelo_inexistente', 'Este modelo não está na lista da sua chave.', 404);
        // RC 36.10: testa de verdade antes de trocar; se não responder, continua com o anterior
        const k = await decifrar(uid, c.provedor, c.caixa);
        const e = await testarModelo(c.provedor, k, modelo);
        if(e){
          if(NAO_SERVE(e.codigo)){ c.ruins = Object.assign({}, c.ruins || {}, { [modelo]: Date.now() }); c.modelos = candidatos(c.modelos, c.ruins); await gravar(K('cred'), c);
            throw new ErroIA(e.codigo, 'O modelo ' + nomeModelo(c, modelo) + ' não respondeu com a sua chave. Continuo usando o ' + nomeModelo(c, c.modelo) + '.', 409); }
          throw limpo(e, k);
        }
        if(c.ruins) delete c.ruins[modelo];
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
      // RC 36.13: saldo no provedor, só quando existe consulta oficial com a chave do aluno (hoje: DeepSeek).
      // Não grava o resultado: é lido na hora, a pedido do aluno.
      async saldo(){
        const c = await exigir();
        if(!ADAPT[c.provedor] || typeof ADAPT[c.provedor].saldo !== 'function') return { provedor: c.provedor, automatico:false };
        const k = await decifrar(uid, c.provedor, c.caixa);
        try{ return Object.assign({ provedor: c.provedor, automatico:true, em: Date.now() }, await ADAPT[c.provedor].saldo(k)); }
        catch(e){ throw limpo(e, k); }
      },
      async limites(n){
        const l = await limitesDe();
        if(n.porMinuto != null) l.porMinuto = Math.max(1, Math.min(TETO.porMinuto, Math.round(+n.porMinuto) || 1));
        if(n.porDia != null) l.porDia = Math.max(1, Math.min(TETO.porDia, Math.round(+n.porDia) || 1));
        if('porMes' in n) l.porMes = n.porMes == null || n.porMes === '' ? null : Math.max(10, Math.min(TETO.porMes, Math.round(+n.porMes) || 10));
        if(Array.isArray(n.alertas)) l.alertas = ALERTAS.filter(a => n.alertas.includes(a));
        if('orcamentoUSD' in n) l.orcamentoUSD = n.orcamentoUSD == null || n.orcamentoUSD === '' ? null : Math.max(0, Math.round(+n.orcamentoUSD * 100) / 100);
        await gravar(K('limites'), l);
        // limite ou avisos mudaram: as faixas que ainda não foram alcançadas com o novo limite podem avisar de novo
        if('porMes' in n || Array.isArray(n.alertas)){
          const u = await usoDe(Date.now());
          if(u.avisados){ u.avisados = !l.porMes ? [] : ALERTAS.filter(a => u.req / l.porMes * 100 >= a); await gravar(K('uso:' + mesDe(Date.now())), u); }
        }
        return estado();
      },
      async conversar({ mensagens, contexto, persona, auto }){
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
        const usoMes = await usoDe(agora);
        if(l.porMes && usoMes.req >= l.porMes) throw new ErroIA('limite_mes', 'Você chegou ao limite mensal de ' + l.porMes + ' mensagens que definiu no MetaTreino. A conversa fica pausada até o mês que vem (ou aumente o limite nas configurações). O resto do app continua igual.', 429);
        ocupado[uid] = true;
        let k = '';
        try{
          k = await decifrar(uid, c.provedor, c.caixa);
          rl.nMin++; rl.nDia++; await gravar(K('rl'), rl);
          const catalogo = (c.permissoes || []).includes('musculacao') ? catalogoTexto() : '';
          const sistema = instrucoes({ persona, contextoTexto: ctx.texto, assuntos: ctx.assuntos, hojeISO: diaDe(agora), catalogo }) + (auto ? '\n' + AUTO : '');
          let r, trocou = null, socorro = null, passageira = '', refeita = false;
          const conv = (modelo, sis, maxTokens, ms) => ADAPT[c.provedor].conversar({ chave: k, modelo, sistema: sis || sistema, mensagens: msgs, maxTokens, ms });
          // RC 36.44: resposta cortada → pede UMA vez de novo com mais espaço. Se não vier inteira, fica a parte que chegou, com aviso
          const pede = async (modelo, sis) => {
            let curta = null, e1 = null;
            try{ curta = await conv(modelo, sis, MAX_SAIDA); if(!curta.cortada) return curta; }
            catch(e){ if(e.codigo !== 'resposta_cortada') throw e; e1 = e; }
            const g = (curta || e1).uso || { entrada:0, saida:0 }, soma = x => { x.uso = { entrada: g.entrada + x.uso.entrada, saida: g.saida + x.uso.saida }; return x; };
            try{ const r2 = await conv(modelo, sis, MAX_LONGA, 90000); if(!r2.cortada) refeita = true; return soma(r2.cortada && curta && curta.texto.length > r2.texto.length ? Object.assign(r2, { texto: curta.texto }) : r2); }
            catch(e2){ if(curta) return curta; throw e2.codigo === 'resposta_cortada' ? e1 : e2; }
          };
          try{ r = await pede(c.modelo); }
          catch(e0){
            let e = e0;
            // RC 36.12: falha passageira → espera e tenta de novo; persistindo, responde com outro modelo (só desta vez)
            if(e && TEMPORARIA(e.codigo)){
              passageira = e.codigo;
              if(e.codigo !== 'cota_diaria' && e.codigo !== 'pedido_recusado'){   // cota do dia: repetir o mesmo modelo só gasta tempo
                await espera(e.codigo === 'limite_provedor' ? 2500 : 1200);
                try{ r = await pede(c.modelo); e = null; }catch(e2){ e = e2; }
              }
              if(e && TEMPORARIA(e.codigo)){
                const outros = candidatos(c.modelos, c.ruins).filter(m => m.id !== c.modelo && !(c.ruins || {})[m.id]).slice(0, 2);
                for(const m of outros){
                  try{ r = await pede(m.id); socorro = { de: c.modelo, para: m.id }; e = null; break; }
                  catch(e3){ if(!(TEMPORARIA(e3.codigo) || NAO_SERVE(e3.codigo))){ e = e3; break; } }
                }
              }
            }
            if(e && !NAO_SERVE(e.codigo)) throw e;
          }
          if(!r){   // o modelo escolhido não serve para esta chave (não é falha passageira)
            // RC 36.10: o modelo escolhido não serve para esta chave → acha outro que responda, troca e segue
            const ruins = Object.assign({}, c.ruins || {}, { [c.modelo]: Date.now() });
            const achado = await acharModelo(c.provedor, k, c.modelos, ruins, null, 4);
            trocou = { de: c.modelo, para: achado.modelo };
            c.modelo = achado.modelo; c.ruins = achado.ruins; c.ruins[trocou.de] = Date.now(); c.modelos = candidatos(c.modelos, c.ruins);
            await gravar(K('cred'), c);
            r = await pede(c.modelo);
          }
          // RC 36.53: o que o aluno mandou tirar sai do plano, mesmo que a IA só tenha dito no texto (ou tenha mantido)
          const cumpre = l => { try{ if(auto || typeof MTPlan === 'undefined') return l; const f = MTPlan.pedidoAtual(msgs.filter(m => m.papel === 'aluno').map(m => m.texto)), T = MTPlan.tirar(f), tem = m => m === 'musculacao' ? ((state.modules || {}).lift || {}).plan : m === 'corrida' ? ((state.modules || {}).run || {}).plan : m === 'caminhada' ? ((state.modules || {}).run || {}).plan && ((state.modules.run.setup || {}).caminhar || null) : null;
            l.filter(q => q.tipo === 'plano_semanal').slice(0, 1).forEach(q => { T.forEach(m => { if(tem(m)) q[m] = { remover:true }; else delete q[m]; }); const ap = MTPlan.aparelhos(f); if(ap && q.musculacao && !q.musculacao.remover) q.musculacao.equipamentos = ap; }); }catch(e){} return l; };
          let sep = separarPropostas(semSegredo(r.texto, k)), montadoPeloApp = false, falhou2 = '', L1 = semIguais(cumpre(sep.propostas)), iguais = L1.iguais;
          sep.propostas = L1.propostas;
          // RC 36.14: pedido claro de plano que voltou só com texto → pede o cartão mais uma vez; se ainda não vier, o próprio app monta
          const falas = msgs.filter(m => m.papel === 'aluno').map(m => m.texto), PL = typeof MTPlan !== 'undefined' ? MTPlan : null;
          const pede1 = !auto && PL && (c.permissoes || []).some(a => a === 'planejamento' || a === 'musculacao' || a === 'corrida') && PL.pedePlano(falas[falas.length - 1], falas.slice(0, -1));
          // Um pedido explícito com dias já definidos pode ser atendido mesmo se o modelo perguntar de novo.
          const pedidoMisto=pede1 && PL.norm(PL.pedidoAtual(falas));
          if(pedidoMisto && PL.pedidoMisto(pedidoMisto) && /\b(?:mont\w*|criar|crie|organize)\b/.test(pedidoMisto)
              && !/\b(?:nao|sem|somente|apenas|so|dor|lesao|medico|musculacao|academia|bike|ciclismo)\b/.test(pedidoMisto)
              && !sep.propostas.some(p=>p.tipo==='pedir_permissao'||(p.tipo==='plano_semanal'&&p.corrida&&!p.caminhada&&!p.ciclismo&&PL.conferirAgenda(p,pedidoMisto,false))) && !iguais
              && (c.permissoes||[]).some(a=>a==='planejamento'||a==='corrida')
              && (pedidoMisto.match(/\b(?:segunda|terca|quarta|quinta|sexta|sabado|domingo)s?\b/g)||[]).length>=2){
            const q=PL.propostaLocal(falas.slice(-4));
            if(q?.corrida?.dias && !q.musculacao && !state.modules.run?.plan){
              q.corrida.objetivo='comecar';
              if(window.mt369Analisar(q).ok && !(state.modules.run?.history||[]).some(h=>(!h.activity||h.activity==='corrida')&&h.at>=Date.now()-56*86400000)){
                sep={texto:'Preparei uma proposta de corrida com início em caminhada. Confira as sessões e os dias abaixo. O plano só muda quando você confirmar.',propostas:[q]};
                montadoPeloApp=true;
              }
            }
          }
          const temCartao = x => x.propostas.some(q => !['lembrar', 'meta_semanal', 'descanso'].includes(q.tipo));
          if(pede1 && !iguais && !temCartao(sep) && (PL.liberou(falas[falas.length-1]) || !/\?\s*$/.test(sep.texto))){
            try{
              const r2 = await pede(socorro ? socorro.para : c.modelo, sistema + '\nATENÇÃO: o aluno pediu e autorizou um plano. Responda com no máximo 3 frases e OBRIGATORIAMENTE o bloco com a proposta plano_semanal completa.');
              r.uso = { entrada: r.uso.entrada + r2.uso.entrada, saida: r.uso.saida + r2.uso.saida };
              const s2 = separarPropostas(semSegredo(r2.texto, k)), L2 = semIguais(cumpre(s2.propostas)); s2.propostas = L2.propostas; iguais = L2.iguais; if(temCartao(s2) || iguais){ sep = s2; r.cortada = r2.cortada; }
            }catch(e){ falhou2 = e.codigo || 'erro'; }   // a primeira resposta vale; a falha desta segunda fica contada
            if(!iguais && !temCartao(sep) && typeof PL.propostaLocal === 'function'){
              const q = PL.propostaLocal(falas.slice(-4));
              if(q && !semIguais([q]).iguais){
                sep = { texto:'Confira os dias e as atividades no cartão. A semana só muda quando você confirmar.', propostas:sep.propostas.concat([q]) };
                montadoPeloApp = true;
              } else if(!q && !/\?\s*$/.test(sep.texto)){
                sep={texto:'Não consegui montar a semana com essas condições. Nada foi alterado. Quais dias você quer para cada modalidade e quais precisam ficar livres?',propostas:[]};
              }
            }
          }
          if(!auto && PL){
            // proposta que mexe no que o aluno mandou preservar sai; dia diferente do entendido vira aviso, e ele decide
            const ped = PL.pedidoAtual(falas), antes = sep.propostas.length; sep.propostas = sep.propostas.map(p => PL.protege(p, ped)).filter(Boolean);
            const aj = PL.ajuste(ped);
            if(aj && aj.erro){ sep = { corrigido:true, texto: aj.erro, propostas: sep.propostas.filter(p => p.tipo !== 'plano_semanal' && p.tipo !== 'ajustar_corrida') }; }   // dia que não existe no plano, ou falta dizer qual treino: pergunta em vez de adivinhar
            else if(sep.propostas.some(p => !PL.conferirAgenda(p, ped, false))){
              const q = PL.propostaLocal(falas.slice(-4)), serve = q && !PL.duvida(ped) && !semIguais([q]).iguais && PL.conferirAgenda(q, ped, false) && (!window.mt369Analisar || window.mt369Analisar(q).ok);
              if(serve){ sep = { corrigido:true, texto: PL.resumo(q), propostas: sep.propostas.filter(p => p.tipo !== 'plano_semanal').concat([q]) }; montadoPeloApp = true; }
              else sep.propostas.forEach(p => { if(!PL.conferirAgenda(p, ped, false)) p.aviso = 'Confira os dias: eles podem não ser exatamente os que você pediu.'; });
            } else if(aj && aj.ds && sep.propostas.length) sep.propostas = sep.propostas.map(p => PL.completa(p, aj));
            else if(antes && !sep.propostas.length) sep.texto = 'A sugestão da IA mudava uma parte que você pediu para manter. Tirei o cartão e nada foi alterado. Diga o que pode mudar e eu monto de novo.';
          }
          if(!auto && PL) try{
            const livre = !PL.escolheuDias(falas.slice(-4)); sep.propostas = sep.propostas.filter(p => p.tipo !== 'lembrar' || PL.lembraDito(p.texto, falas));
            sep.propostas.filter(p => p.tipo === 'plano_semanal').slice(0, 1).forEach(p => {
              if(livre && p.corrida && !p.corrida.remover) p.livre = true;
              const an = window.mt369Analisar && window.mt369Analisar(p); if(!an || !an.ok || !an.qtd) return;
              sep.texto = PL.acertaQtd(sep.texto, an.qtd); if(p.motivo) p.motivo = PL.acertaQtd(p.motivo, an.qtd);
              if(an.folga) sep.texto += '\n\n' + an.folga;
            });
          }catch(e){ console.log('texto e cartão:', e); }
          const u = await usoDe(agora); u.req++;
          if(refeita) somaMotivo(u, 'contornadas', 'resposta_cortada');
          if(falhou2) somaMotivo(u, 'contornadas', falhou2);
          if(passageira) somaMotivo(u, 'contornadas', passageira);   // respondeu, mas só depois de uma falha: fica registrado, não escondido
          u.entrada += r.uso.entrada; u.saida += r.uso.saida; u.ultimo = Date.now();
          // aviso de consumo interno: só uma vez por faixa no mês
          const al = alertaDe(u.req, l); let aviso = null;
          if(al && !(u.avisados || []).includes(al)){ u.avisados = (u.avisados || []).concat(al); aviso = { pct: al, usadas: u.req, limite: l.porMes }; }
          await gravar(K('uso:' + mesDe(agora)), u);
          const resp = { texto: sep.texto, propostas: sep.propostas, provedor: c.provedor, modelo: c.modelo,
            perfil: ROTULO_PERFIL[(c.modelos.find(m => m.id === c.modelo) || {}).perfil] || '', uso: r.uso, custoEstimado: null, assuntos: ctx.assuntos,
            trocouModelo: trocou ? { de: nomeModelo(c, trocou.de), para: nomeModelo(c, trocou.para) } : null,
            socorro: socorro ? { de: nomeModelo(c, socorro.de), para: nomeModelo(c, socorro.para) } : null };
          if(socorro) resp.modelo = socorro.para;
          if(aviso) resp.alertaMes = aviso;
          if(montadoPeloApp) resp.montadoPeloApp = true;
          if(sep.corrigido) resp.corrigido = true;
          if(iguais) resp.iguais = iguais;
          if(r.cortada && !montadoPeloApp) resp.cortada = true;
          if(sep.defeito && !montadoPeloApp) resp.cartaoFalhou = true;
          ultimo[uid] = { h, em: Date.now(), r: resp };
          return resp;
        }catch(e){
          try{ const u = await usoDe(agora); u.erros++; if(e.uso){ u.entrada += e.uso.entrada; u.saida += e.uso.saida; } somaMotivo(u, 'motivos', e.codigo || 'erro'); u.ultimoErro = { em: Date.now(), codigo: e.codigo || 'erro', http: +e.status || 0, detalhe: e.detalhe || '' }; if(window.mtFalha && e.codigo !== 'offline') window.mtFalha('ia', e.codigo || 'erro', [e.status || '', e.detalhe || ''].filter(Boolean).join(' ')); await gravar(K('uso:' + mesDe(agora)), u); }catch(x){}
          throw limpo(e, k);
        }finally{ ocupado[uid] = false; k = ''; }
      },
      // ---------- RC 36.25: acompanhamento automático ----------
      // A configuração mora no cofre deste aparelho (junto da chave): excluir a chave apaga tudo junto.
      async autoLer(){ return { cfg: (await ler(K('auto'))) || null, chegou: !!(await ler(K('autoresp'))) }; },
      async autoGravar({ cfg }){ await gravar(K('auto'), cfg); await gravar('auto-dono', uid); return { cfg }; },
      // trava única entre abas e service worker: quem pega primeiro analisa; vale 4 min
      async autoTrava({ soltar }){
        if(soltar){ await apagar(K('autotrava')); return { pegou:false }; }
        const d = await abrirDB();
        return new Promise((ok, falha) => {
          const tx = d.transaction(LOJA, 'readwrite'), st = tx.objectStore(LOJA), r = st.get(K('autotrava')); let pegou = false;
          r.onsuccess = () => { if(!(r.result > Date.now() - 240000)){ st.put(Date.now(), K('autotrava')); pegou = true; } };
          tx.oncomplete = () => ok({ pegou }); tx.onerror = () => falha(tx.error);
        });
      },
      // pedido pronto para o service worker, SEM a chave (só o lugar onde ela entra)
      async autoPacote({ limpar, mensagens, contexto, persona, vence, avisar }){
        if(limpar){ await apagar(K('autopac')); await gravar('auto-dono', ''); return { pacote:false }; }
        const c = await exigir(); if(!c.ativo) return { pacote:false };
        const agora = Date.now(), ctx = filtrarContexto(contexto, c.permissoes);
        const catalogo = (c.permissoes || []).includes('musculacao') ? catalogoTexto() : '';
        const sistema = instrucoes({ persona, contextoTexto: ctx.texto, assuntos: ctx.assuntos, hojeISO: '{{HOJE}} (este resumo foi preparado em ' + diaDe(agora) + ', na última vez que o aluno usou o app; depois disso não há registros)', catalogo }) + '\n' + AUTO;
        let req = null;
        await comCaptura((url, o) => { req = { url, headers: o.headers, body: o.body }; throw new ErroIA('captura', 'captura'); },
          () => ADAPT[c.provedor].conversar({ chave:'{{CHAVE}}', modelo: c.modelo, sistema, mensagens, maxTokens: c.provedor === 'gemini' ? MAX_LONGA : MAX_SAIDA })).catch(() => {});
        if(!req) return { pacote:false };
        const l = await limitesDe();
        await gravar(K('autopac'), { v:1, provedor: c.provedor, modelo: c.modelo, req, vence, avisar: !!avisar, porMes: l.porMes || null, criado: agora });
        await gravar('auto-dono', uid);
        return { pacote:true };
      },
      // resposta que o service worker guardou: vira texto e propostas aqui, com as mesmas regras de sempre
      async autoImportar(){
        const x = await ler(K('autoresp')); if(!x) return { nada:true };
        await apagar(K('autoresp')); await apagar(K('autopac'));
        const c = await exigir();
        let r; try{ r = await comCaptura(() => x.corpo, () => ADAPT[x.provedor].conversar({ chave:'', modelo: x.modelo, sistema:'', mensagens:[{ papel:'aluno', texto:'.' }], maxTokens:1 })); }
        catch(e){ throw limpo(e, ''); }
        const sep = separarPropostas(semSegredo(r.texto, '')), L1 = semIguais(sep.propostas);
        const u = await usoDe(x.em); u.req++; u.entrada += r.uso.entrada; u.saida += r.uso.saida; u.ultimo = x.em; await gravar(K('uso:' + mesDe(x.em)), u);
        return { texto: sep.texto, propostas: L1.propostas, iguais: L1.iguais, cortada: !!r.cortada, cartaoFalhou: !!sep.defeito, provedor: x.provedor, modelo: x.modelo, uso: r.uso, em: x.em,
          perfil: ROTULO_PERFIL[(c.modelos.find(m => m.id === x.modelo) || {}).perfil] || '' };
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
    'GET /ia/saldo': a => a.saldo(),
    'POST /ia/conversar': (a, b) => a.conversar(b),
    'GET /ia/auto': a => a.autoLer(),
    'POST /ia/auto': (a, b) => a.autoGravar(b),
    'POST /ia/auto-trava': (a, b) => a.autoTrava(b),
    'POST /ia/auto-pacote': (a, b) => a.autoPacote(b),
    'POST /ia/auto-importar': a => a.autoImportar(),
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
    _teste: { separarPropostas, filtrarContexto, semSegredo, traduzir, perfilDoModelo, candidatos } };
})();
