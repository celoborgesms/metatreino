// OpenAI (GPT) e provedores com a mesma API de chat (DeepSeek usa este adaptador com outra base).
import { chamar, erro, perfilDoModelo } from './base.js';

const FORA = /(embed|whisper|tts|dall-e|image|audio|realtime|transcribe|moderation|search|davinci|babbage|instruct|computer-use|codex)/i;

export function criarCompativelOpenAI(conf){
  const base = conf.base;
  const cab = chave => ({ 'authorization': 'Bearer ' + chave, 'content-type': 'application/json' });
  return {
    id: conf.id, nome: conf.nome, empresa: conf.empresa, nivelGratuito: !!conf.nivelGratuito,
    tutorial: conf.tutorial,
    async listarModelos(chave, fetcher){
      const r = await chamar(fetcher, base + '/models', { method:'GET', headers: cab(chave) }, 20000);
      return (r.data || []).map(m => m.id).filter(id => id && conf.filtro(id) && !FORA.test(id))
        .sort().map(id => ({ id, nome: id, perfil: perfilDoModelo(id) }));
    },
    async conversar({ chave, modelo, sistema, mensagens, maxTokens }, fetcher){
      const corpo = { model: modelo, messages: [{ role:'system', content: sistema }].concat(mensagens.map(m => ({ role: m.papel === 'ia' ? 'assistant' : 'user', content: m.texto }))) };
      corpo[conf.campoMax || 'max_completion_tokens'] = maxTokens;
      const r = await chamar(fetcher, base + '/chat/completions', { method:'POST', headers: cab(chave), body: JSON.stringify(corpo) });
      const c = (r.choices || [])[0] || {};
      if(c.finish_reason === 'content_filter') throw erro('bloqueado_pelo_provedor', 422);
      const texto = (c.message && typeof c.message.content === 'string') ? c.message.content.trim() : '';
      if(!texto) throw erro('resposta_vazia', 502);
      const u = r.usage || {};
      return { texto, uso: { entrada: +u.prompt_tokens || 0, saida: +u.completion_tokens || 0 } };
    }
  };
}

export const openai = criarCompativelOpenAI({
  id: 'openai', nome: 'OpenAI', empresa: 'OpenAI (GPT)', base: 'https://api.openai.com/v1',
  filtro: id => /^(gpt-|o\d|chatgpt-)/i.test(id),
  tutorial: { url: 'https://platform.openai.com/api-keys', passos: [
    'Entre em platform.openai.com com a sua conta (não é a mesma coisa que a assinatura do ChatGPT).',
    'Em Billing, adicione crédito: a API da OpenAI é paga por uso.',
    'Abra API keys e toque em "Create new secret key".',
    'Copie a chave (começa com "sk-") e cole aqui. Ela só aparece uma vez lá.'] }
});
