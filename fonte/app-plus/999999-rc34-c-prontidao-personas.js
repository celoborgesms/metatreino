// ============================================================================================
// RC 34 · Item 3 — CARD "PRONTIDÃO DE HOJE" refeito
// Layout em grid/flex, sem position absoluto, quebra de linha correta, fontes em rem
// (acompanha a fonte ampliada do sistema) e min-width:0 em tudo (nada sobrepõe em 320px).
// O cálculo (mtProntidao) e os textos não mudam; só a apresentação. Prints antes/depois:
// previa-rc34-prontidao-antes.png / previa-rc34-prontidao-depois.png.
//
// RC 34 · Item 4 — PERSONALIDADE DO META ASSISTENTE com voz própria
// Antes, mtPersonaRedige só reescrevia por cima (parceiro = texto original; as outras tiravam
// emoji/enfeite) e as quatro soavam quase iguais. Agora cada persona tem vocabulário, tamanho
// de frase, emoji, nível de cobrança, abertura e fechamento próprios, com banco de variações
// por categoria de resposta (progresso, carga, cansaço, falta, treino de hoje, geral).
// Números, cargas e dados NUNCA mudam (aberturas/fechos não contêm dígitos); frases de
// segurança (dor, médico, diagnóstico…) passam intactas, sem abertura nem fecho.
// Núcleo puro (MT34C) testável em Node: testes/rc34-prontidao-personas.test.js.
// ============================================================================================

// ---------- item 4: banco de vozes ----------
const MT34_VOZES = {
  parceiro: {
    emoji: '💪',
    aberturas: {
      progresso: ['Boa, olha isso:', 'Que evolução bonita:', 'Tá rendendo, viu?'],
      carga: ['Boa notícia nas cargas:', 'Olha esse progresso:'],
      cansaco: ['Ei, respira comigo:', 'Tô do seu lado nessa:'],
      falta: ['Sem drama, parceiro:', 'Acontece com todo mundo:'],
      hoje: ['Bora pro dia de hoje:', 'Hoje tem treino, e eu tô junto:'],
      geral: ['Boa pergunta!', 'Vamos juntos nessa:', 'Deixa comigo:']
    },
    fechos: {
      progresso: ['Segue assim que o hábito se firma. Tô acompanhando com você. 💪',
                  'Constância é isso. Orgulho do caminho, sem pressa.'],
      carga: ['Registra a próxima série que eu cuido das contas com você.',
              'Um degrau de cada vez, do jeito certo.'],
      cansaco: ['Descansar também é treinar. Amanhã a gente retoma juntos.',
                'Cuida de você hoje; o plano espera.'],
      falta: ['Um dia não apaga o caminho. Próximo treino, a gente volta.',
              'Sem culpa: o que conta é voltar.'],
      hoje: ['Aquecimento feito, primeira série leve e o resto flui. Bora! 💪',
             'Você só precisa começar; eu acompanho o resto.'],
      geral: ['Qualquer dúvida, chama aqui. 💪', 'Tô por aqui para o próximo passo.']
    }
  },
  direto: {
    emoji: '',
    aberturas: {
      progresso: ['Números:', 'Resultado registrado:'],
      carga: ['Carga:', 'Progressão:'],
      cansaco: ['Recuperação:', 'Sinal claro:'],
      falta: ['Falta registrada:', 'Sem rodeio:'],
      hoje: ['Treino de hoje:', 'Plano do dia:'],
      geral: ['Direto ao ponto:', 'Resposta objetiva:']
    },
    fechos: {
      progresso: ['Mantenha o ritmo. Sem desculpa para quebrar a sequência.',
                  'Continue. O plano cobra constância, não perfeição.'],
      carga: ['Execute e registre. Sem registro, sem progressão.',
              'Suba só o combinado. Técnica primeiro, ego depois.'],
      cansaco: ['Hoje é leve ou descanso. Amanhã, plano normal.',
                'Recupere. Treinar exausto não é disciplina, é teimosia.'],
      falta: ['Recupere no próximo dia livre. Não acumule duas faltas.',
              'Faltou. Volte no próximo treino e siga o plano.'],
      hoje: ['Aquecimento, séries, registro. Sem enrolação.',
             'Comece pela primeira série. O resto é execução.'],
      geral: ['Entendido? Execute.', 'Sem atalho: constância e registro.']
    }
  },
  calmo: {
    emoji: '',
    aberturas: {
      progresso: ['Com calma, olhando o conjunto:', 'Um passo de cada vez:'],
      carga: ['Sem pressa, o que os registros mostram:', 'Respirando e olhando os dados:'],
      cansaco: ['Tudo bem desacelerar:', 'Seu corpo está falando, e vale ouvir:'],
      falta: ['Sem culpa, de verdade:', 'Dias assim fazem parte:'],
      hoje: ['Para hoje, com tranquilidade:', 'No seu ritmo de hoje:'],
      geral: ['Vamos com calma:', 'Pensando junto, sem pressa:']
    },
    fechos: {
      progresso: ['O conjunto das semanas é o que importa, não um dia isolado.',
                  'Continue no seu ritmo; ele está funcionando.'],
      carga: ['Subir devagar também é progredir. Sem pressa e sem dor.',
              'Quando estiver pronto, o próximo degrau aparece.'],
      cansaco: ['Descansar hoje protege os treinos das próximas semanas.',
                'Se hoje não for um bom dia, tudo bem. Amanhã é outro dia.'],
      falta: ['Um dia perdido não desfaz o caminho. Volte quando der, sem compensar tudo de uma vez.',
              'Acolha o dia difícil e retome com leveza.'],
      hoje: ['Comece leve, sinta o corpo e ajuste sem se cobrar perfeição.',
             'Faça o que couber hoje, com presença e sem pressa.'],
      geral: ['Estou aqui, no seu tempo.', 'Qualquer dúvida, a gente olha junto, com calma.']
    }
  },
  analitico: {
    emoji: '',
    aberturas: {
      progresso: ['Analisando seus registros:', 'Leitura dos dados:'],
      carga: ['Progressão de carga, pelos registros:', 'Dados de carga:'],
      cansaco: ['Sinais de recuperação nos registros:', 'Análise de recuperação:'],
      falta: ['Aderência ao plano, em números:', 'Registro de aderência:'],
      hoje: ['Contexto do treino de hoje:', 'Variáveis de hoje:'],
      geral: ['Com base nos seus dados:', 'Análise objetiva:']
    },
    fechos: {
      progresso: ['Conclusão: tendência de evolução consistente nos registros.',
                  'Interpretação: o volume atual está sendo absorvido.'],
      carga: ['Critério: progredir só com técnica e faixa de repetições fechada.',
              'Observação: a progressão segue o degrau proporcional à carga atual.'],
      cansaco: ['Recomendação técnica: reduzir intensidade hoje e reavaliar amanhã.',
                'Critério: esforço alto repetido pede ajuste de volume, não insistência.'],
      falta: ['Impacto: uma sessão a menos na semana; o plano segue válido sem compensação.',
              'Recomendação: retomar na próxima sessão prevista, sem dobrar volume.'],
      hoje: ['Parâmetros de hoje definidos pelos registros recentes, sem estimativa inventada.',
             'Execução: seguir séries, repetições e descansos prescritos.'],
      geral: ['Sem dado registrado, não há conclusão: registre e a análise melhora.',
              'Método: regra simples sobre os seus registros, sem caixa-preta.']
    }
  }
};
const MT34_SEGURANCA = /profissional|m[ée]dic|\bdor\b|dores|les[ãa]o|procure|diagn[óo]stic|n[ãa]o substitui|emerg|tontura|falta de ar|gesta|desmai|sangr/i;
const MT34_ENFEITE = /(continue assim|continue firme|bora\b|vamos nessa|arrasou|mandou bem|isso a[íi]|baita|\bshow\b|incr[íi]vel|orgulho|voc[êe] consegue|vai com tudo|voc[êe] [ée] fera|m[áa]quina de)/i;
function mt34Categoria(texto){
  const t = String(texto || '').toLowerCase();
  if(/cansad|exausto|recupera|descans|pegue leve|manter cargas/.test(t)) return 'cansaco';
  if(/faltou|não treinou|nao treinou|perdeu o treino|sem treinar|pulou/.test(t)) return 'falta';
  if(/carga|kg|subir|progressão de carga|repetiç/.test(t)) return 'carga';
  if(/evolu|progresso|sequência|sequencia|constância|constancia|recorde/.test(t)) return 'progresso';
  if(/treino de hoje|hoje é dia|hoje tem/.test(t)) return 'hoje';
  return 'geral';
}
function mt34Hash(s){ let h = 0; const t = String(s || ''); for(let i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) | 0; return Math.abs(h); }
function mt34SemEmoji(t){
  return String(t).replace(/(?:[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}](?:️)?(?:‍[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}](?:️)?)*)/gu,
    m => /⚠/.test(m) ? m : '').replace(/\s{2,}/g, ' ').replace(/^\s+/, '');
}
// reescreve com a voz da persona. ctx: {curto, dados:[...]}. Números do texto são preservados.
function mt34Redige(html, persona, ctx){
  ctx = ctx || {};
  const voz = MT34_VOZES[persona] || MT34_VOZES.parceiro;
  if(!html) return html;
  const original = String(html);
  const textoPuro = original.replace(/<[^>]+>/g, '');
  if(MT34_SEGURANCA.test(textoPuro)) return original;               // segurança: intacto
  if(/<button|<input|<select|onclick=/.test(original) && !/<br>\s*<br>/.test(original))
    return (persona === 'direto' || persona === 'analitico') ? mt34SemEmoji(original) : original;
  const cat = mt34Categoria(textoPuro);
  const semente = mt34Hash(textoPuro + '|' + persona);
  const escolhe = lista => lista[semente % lista.length];
  let blocos = original.split(/<br>\s*<br>/).map(b=>{
    if(/<button|<input|<select/.test(b))
      return (persona === 'direto' || persona === 'analitico') ? mt34SemEmoji(b) : b;
    let g = b;
    if(persona === 'direto' || persona === 'analitico' || persona === 'calmo'){
      g = mt34SemEmoji(g).replace(/!+/g, '.').replace(/\.\s*\./g, '.');
      // tira frases só de enfeite (sem número) nas vozes secas
      if(persona !== 'calmo'){
        // sem lookbehind (iOS antigo): marca fim de frase e corta, como o restante do app
        g = g.replace(/([.!?])\s+(?=[A-ZÁÉÍÓÚÂÊÔÃÕÇ0-9<])/g, '$1\u0001').split('\u0001')
             .filter(f=> !(MT34_ENFEITE.test(f.replace(/<[^>]+>/g, '')) && !/\d/.test(f))).join(' ');
      }
    }
    if(persona === 'calmo') g = g.replace(/Não quebre a corrente/gi, 'Se der, mantenha o ritmo')
                                 .replace(/sem desculpa/gi, 'sem se cobrar demais');
    if(persona === 'direto') g = g.replace(/\bpor favor\b/gi, '').replace(/\s{2,}/g, ' ');
    return g.trim();
  }).filter(Boolean);
  let out = blocos.join('<br><br>');
  if(ctx.curto) return out;
  const abertura = escolhe(voz.aberturas[cat] || voz.aberturas.geral);
  const fecho = escolhe(voz.fechos[cat] || voz.fechos.geral);
  // não duplica abertura se o texto já começa com saudação/abertura parecida
  if(!/^(boa|ol[áa]|oi|direto|com calma|analisando|com base|n[úu]meros|sem drama|sem culpa|tudo bem)/i.test(textoPuro.trim()))
    out = abertura + ' ' + out.charAt(0).toLowerCase() + out.slice(1);
  if(persona === 'analitico' && ctx.dados && ctx.dados.length)
    out += `<br><br><span style="font-size:12px;opacity:.85">Base: ${ctx.dados.join(' · ')}.</span>`;
  out += '<br><br>' + fecho;
  return out;
}
const MT34C = { VOZES: MT34_VOZES, categoria: mt34Categoria, redige: mt34Redige, hash: mt34Hash };
if(typeof module !== 'undefined' && module.exports) module.exports = MT34C;

// ---------- ligação com a tela ----------
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined') return;

  // item 3: HTML novo do card de prontidão (mesmo conteúdo, layout em grid)
  if(typeof window.mtProntidaoHTML === 'function'){
    window.mtProntidaoHTML = function(P){
      const cores = { boa:'#3fb27f', manter:'#e0a63a', leve:'#e07a3a' };
      const rotulos = { boa:'Boa', manter:'Manter cargas', leve:'Pegue leve' };
      const cor = cores[P.nivel] || cores.boa;
      const esc = s => (typeof mtEsc === 'function' ? mtEsc(s) : String(s == null ? '' : s));
      let html = `<div class="pt34">
        <div class="pt34-cab">
          <span class="pt34-ponto" style="background:${cor}" aria-hidden="true"></span>
          <span class="pt34-titulos"><small>Prontidão de hoje</small><b>${esc(P.titulo)}</b></span>
          <span class="pt34-nivel" style="--pt34-cor:${cor}">${esc(rotulos[P.nivel] || '')}</span>
        </div>
        <p class="pt34-txt">${esc(P.txt)}</p>
        <details class="pt34-det"><summary>Por quê</summary>
          <ul>${(P.motivos || []).map(m=>`<li>${esc(m)}</li>`).join('')}</ul>
          <p class="pt34-nota">Regra simples com os seus registros: esforço dos últimos treinos, dias seguidos, avisos de recuperação e cansaço que você contou. Não é avaliação médica.</p>
        </details>
      </div>`;
      if(typeof ccAnalise === 'function')
        html += `<button type="button" class="cc-link pt-cc" onclick="ccAnalise()">Carga da semana ›</button>`;
      return html;
    };
  }

  // item 4: a redação passa a ser a voz própria de cada persona (inclusive o parceiro)
  window.mtPersonaRedige = function(html, ctx){
    let persona = 'parceiro';
    try{ persona = (typeof mtPersona === 'function') ? mtPersona() : 'parceiro'; }catch(e){}
    const dados = [];
    if(persona === 'analitico' && !(ctx && ctx.curto)){
      try{ if(typeof mtPersonaDados === 'function') dados.push(...mtPersonaDados()); }catch(e){}
    }
    return mt34Redige(html, persona, Object.assign({}, ctx, { dados }));
  };
  // exemplos da tela de escolha refletem a voz real de cada uma
  try{
    if(typeof MA_PERSONAS !== 'undefined'){
      MA_PERSONAS.parceiro.ex = 'Boa, olha isso: mais uma semana registrada. Segue assim que o hábito se firma. Tô acompanhando com você. 💪';
      MA_PERSONAS.direto.ex = 'Números: plano da semana em andamento. Execute e registre. Sem registro, sem progressão.';
      MA_PERSONAS.calmo.ex = 'Com calma, olhando o conjunto: se hoje não for um bom dia, tudo bem. O que conta é o conjunto das semanas.';
      MA_PERSONAS.analitico.ex = 'Analisando seus registros: tendência de evolução consistente. Base: treinos do plano até hoje nesta semana.';
    }
  }catch(e){}
})();
