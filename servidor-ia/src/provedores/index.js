// Registro dos provedores. Para acrescentar um provedor: criar o adaptador (mesmo formato
// dos outros: listarModelos e conversar) e incluí-lo aqui. O Meta Assistente não muda.
import { openai } from './openai.js';
import { gemini } from './gemini.js';
import { anthropic } from './anthropic.js';
import { deepseek } from './deepseek.js';

export const PROVEDORES = { gemini, openai, anthropic, deepseek };
export const ORDEM = ['gemini', 'openai', 'anthropic', 'deepseek'];
export function provedor(id){ return Object.prototype.hasOwnProperty.call(PROVEDORES, id) ? PROVEDORES[id] : null; }
export function catalogo(){
  return ORDEM.map(id => { const p = PROVEDORES[id]; return { id: p.id, nome: p.nome, empresa: p.empresa, nivelGratuito: !!p.nivelGratuito, tutorial: p.tutorial }; });
}
