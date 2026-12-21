// =====================================================================
// Tabela de preços para a ESTIMATIVA de custo (dólar por 1 milhão de tokens).
// Começa vazia de propósito: os provedores mudam preços sem aviso e um valor
// errado aqui viraria uma estimativa errada na tela do aluno. O administrador
// preenche com os preços oficiais da página de cada provedor, com a data.
// Sem preço para o modelo → o app mostra tokens e "sem estimativa de custo".
// Formato: { provedor: [ { prefixo: 'nome-do-modelo', entrada: 0.00, saida: 0.00, conferidoEm: 'AAAA-MM-DD' } ] }
// O prefixo mais longo que combinar com o modelo vence.
// =====================================================================
export const PRECOS = { gemini: [], openai: [], anthropic: [], deepseek: [] };

export function estimarCusto(tabela, provedor, modelo, uso){
  const lista = ((tabela || PRECOS)[provedor] || []).filter(p => p && p.prefixo && String(modelo || '').startsWith(p.prefixo))
    .sort((a, b) => b.prefixo.length - a.prefixo.length);
  const p = lista[0];
  if(!p || !(p.entrada >= 0) || !(p.saida >= 0)) return null;
  return ((+uso.entrada || 0) * p.entrada + (+uso.saida || 0) * p.saida) / 1e6;
}
