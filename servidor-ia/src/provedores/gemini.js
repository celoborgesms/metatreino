// Google Gemini (API do Google AI Studio). A chave vai no cabeçalho x-goog-api-key, nunca na URL.
import { chamar, erro, perfilDoModelo } from './base.js';

const BASE = 'https://generativelanguage.googleapis.com/v1beta';
const cab = chave => ({ 'x-goog-api-key': chave, 'content-type': 'application/json' });

export const gemini = {
  id: 'gemini', nome: 'Gemini', empresa: 'Google', nivelGratuito: true,
  tutorial: { url: 'https://aistudio.google.com/app/apikey', passos: [
    'Entre no Google AI Studio com a sua conta Google.',
    'Toque em "Criar chave de API" (Create API key).',
    'Escolha um projeto, novo ou existente.',
    'Copie a chave e cole aqui. O nível gratuito costuma bastar para conversar sobre os treinos.'] },
  async listarModelos(chave, fetcher){
    const out = [];
    let pagina = '', voltas = 0;
    do{
      const r = await chamar(fetcher, BASE + '/models?pageSize=100' + (pagina ? '&pageToken=' + encodeURIComponent(pagina) : ''), { method:'GET', headers: cab(chave) }, 20000);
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
  async conversar({ chave, modelo, sistema, mensagens, maxTokens }, fetcher){
    const corpo = {
      systemInstruction: { parts: [{ text: sistema }] },
      contents: mensagens.map(m => ({ role: m.papel === 'ia' ? 'model' : 'user', parts: [{ text: m.texto }] })),
      generationConfig: { maxOutputTokens: maxTokens }
    };
    const r = await chamar(fetcher, BASE + '/models/' + encodeURIComponent(modelo) + ':generateContent', { method:'POST', headers: cab(chave), body: JSON.stringify(corpo) });
    if(r.promptFeedback && r.promptFeedback.blockReason) throw erro('bloqueado_pelo_provedor', 422);
    const c = (r.candidates || [])[0] || {};
    if(c.finishReason === 'SAFETY' || c.finishReason === 'PROHIBITED_CONTENT') throw erro('bloqueado_pelo_provedor', 422);
    const texto = ((c.content && c.content.parts) || []).filter(p => typeof p.text === 'string' && !p.thought).map(p => p.text).join('').trim();
    if(!texto) throw erro('resposta_vazia', 502);
    const u = r.usageMetadata || {};
    return { texto, uso: { entrada: +u.promptTokenCount || 0, saida: (+u.candidatesTokenCount || 0) + (+u.thoughtsTokenCount || 0) } };
  }
};
