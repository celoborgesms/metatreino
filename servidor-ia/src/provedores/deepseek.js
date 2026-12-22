// DeepSeek: API no formato da OpenAI, com outra base e o campo max_tokens.
import { criarCompativelOpenAI } from './openai.js';

export const deepseek = criarCompativelOpenAI({
  id: 'deepseek', nome: 'DeepSeek', empresa: 'DeepSeek', base: 'https://api.deepseek.com',
  campoMax: 'max_tokens',
  filtro: id => /^deepseek-/i.test(id),
  tutorial: { url: 'https://platform.deepseek.com/api_keys', passos: [
    'Entre em platform.deepseek.com e crie a sua conta.',
    'Em Top up, adicione crédito: a API é paga por uso.',
    'Abra API keys e toque em "Create new API key".',
    'Copie a chave (começa com "sk-") e cole aqui.'] }
});
