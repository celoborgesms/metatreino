// Peças comuns aos adaptadores: erro traduzido, chamada com tempo-limite e perfil do modelo.
export class ErroProvedor extends Error {
  constructor(codigo, msg, status){ super(msg || codigo); this.codigo = codigo; this.status = status || 502; }
}
export const MENSAGENS = {
  chave_invalida: 'O provedor recusou a chave. Confira se ela foi copiada inteira ou gere uma nova.',
  sem_credito: 'A chave é válida, mas a conta no provedor está sem crédito ou sem cobrança ativa.',
  limite_provedor: 'O provedor limitou as chamadas agora (cota por minuto ou por dia). Tente de novo em instantes.',
  modelo_inexistente: 'Este modelo não está disponível para a sua chave. Escolha outro na lista.',
  provedor_indisponivel: 'O provedor não respondeu. Tente de novo em alguns minutos.',
  resposta_vazia: 'O provedor respondeu sem texto. Tente reformular a pergunta.',
  bloqueado_pelo_provedor: 'O provedor bloqueou esta resposta pelas regras de segurança dele.'
};
export const erro = (codigo, status) => new ErroProvedor(codigo, MENSAGENS[codigo], status);

// status HTTP + corpo do provedor → código nosso (nunca repassa o corpo bruto ao app)
export function traduzir(status, corpo){
  const t = JSON.stringify(corpo || {}).toLowerCase();
  if(/insufficient_quota|billing|credit balance|payment|quota exceeded.*billing/.test(t)) return erro('sem_credito', 402);
  if(status === 401 || status === 403 || /api_key_invalid|invalid api key|invalid x-api-key|incorrect api key|permission_denied|authentication/.test(t)) return erro('chave_invalida', 401);
  if(status === 402) return erro('sem_credito', 402);
  if(status === 404 || /model.*(not found|does not exist|not_found)|not supported for generatecontent/.test(t)) return erro('modelo_inexistente', 404);
  if(status === 429 || /resource_exhausted|rate limit/.test(t)) return erro('limite_provedor', 429);
  if(status === 400 && /api key not valid/.test(t)) return erro('chave_invalida', 401);
  return erro('provedor_indisponivel', 502);
}

export async function chamar(fetcher, url, opcoes, ms = 45000){
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), ms);
  let r;
  try{ r = await fetcher(url, Object.assign({}, opcoes, { signal: ctl.signal })); }
  catch(e){ throw erro('provedor_indisponivel', 503); }
  finally{ clearTimeout(t); }
  let corpo = null;
  try{ corpo = await r.json(); }catch(e){ corpo = null; }
  if(!r.ok) throw traduzir(r.status, corpo);
  return corpo || {};
}

// Rápido · Equilibrado · Caprichado — pelo nome que o próprio provedor devolve (sem lista fixa de versões)
export function perfilDoModelo(id){
  const s = String(id || '').toLowerCase();
  const tem = palavras => new RegExp('(^|[-_./ ])(' + palavras + ')([-_./ ]|$)').test(s);
  if(tem('lite|mini|nano|haiku|small|instant|8b|chat')) return 'rapido';
  if(tem('opus|pro|ultra|reasoner|o1|o3|o4|thinking|large|max')) return 'caprichado';
  return 'equilibrado';
}
export const ROTULO_PERFIL = { rapido:'Rápido', equilibrado:'Equilibrado', caprichado:'Caprichado' };
