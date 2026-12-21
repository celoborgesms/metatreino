// Anthropic (Claude). API Messages, versão de cabeçalho 2023-06-01.
import { chamar, erro, perfilDoModelo } from './base.js';

const BASE = 'https://api.anthropic.com/v1';
const cab = chave => ({ 'x-api-key': chave, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' });

export const anthropic = {
  id: 'anthropic', nome: 'Claude', empresa: 'Anthropic', nivelGratuito: false,
  tutorial: { url: 'https://console.anthropic.com/settings/keys', passos: [
    'Entre em console.anthropic.com (não é a mesma coisa que a assinatura Claude Pro).',
    'Em Billing, adicione crédito: a API é paga por uso.',
    'Abra API Keys e toque em "Create Key".',
    'Copie a chave (começa com "sk-ant-") e cole aqui.'] },
  async listarModelos(chave, fetcher){
    const r = await chamar(fetcher, BASE + '/models?limit=100', { method:'GET', headers: cab(chave) }, 20000);
    return (r.data || []).filter(m => m && m.id).map(m => ({ id: m.id, nome: m.display_name || m.id, perfil: perfilDoModelo(m.id) }));
  },
  async conversar({ chave, modelo, sistema, mensagens, maxTokens }, fetcher){
    // a API exige começar pelo aluno e alternar os papéis: junta mensagens seguidas do mesmo lado
    const msgs = [];
    mensagens.forEach(m => {
      const role = m.papel === 'ia' ? 'assistant' : 'user';
      if(!msgs.length && role === 'assistant') return;
      const ult = msgs[msgs.length - 1];
      if(ult && ult.role === role) ult.content += '\n\n' + m.texto; else msgs.push({ role, content: m.texto });
    });
    const r = await chamar(fetcher, BASE + '/messages', { method:'POST', headers: cab(chave),
      body: JSON.stringify({ model: modelo, system: sistema, max_tokens: maxTokens, messages: msgs }) });
    if(r.stop_reason === 'refusal') throw erro('bloqueado_pelo_provedor', 422);
    const texto = (r.content || []).filter(p => p.type === 'text').map(p => p.text).join('').trim();
    if(!texto) throw erro('resposta_vazia', 502);
    const u = r.usage || {};
    return { texto, uso: { entrada: (+u.input_tokens || 0) + (+u.cache_read_input_tokens || 0), saida: +u.output_tokens || 0 } };
  }
};
