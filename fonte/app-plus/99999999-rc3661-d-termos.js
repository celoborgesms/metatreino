// =====================================================================
// RC 36.61 — TERMOS, PRIVACIDADE E FAQ DE ACORDO COM O APP DE HOJE. Teste: testes/ia/rc3661_textos.py
//  Os textos antigos diziam que nada era coletado nem compartilhado e que não havia conversa com assistente. O app tem Comunidade, clima por
//  localização, vídeos do YouTube e IA opcional com a chave da pessoa. Nada de regra nova: só a descrição certa do que já acontece.
//  O Termo de ciência (parte rc3655-b) não mudou: ninguém precisa aceitar de novo. Mudou o que o app faz com dados? Atualize aqui também.
// =====================================================================
(function(){
  if(typeof window === 'undefined' || typeof document === 'undefined' || typeof mtGancho !== 'function') return;
  const MAIL = 'metatreinooficial@gmail.com', b = (t, x) => `<p><b>${t}</b> ${x}</p>`;
  const TERMOS = `<h3>Termos de Uso</h3><div class="tx61"><p class="tx61-d">Atualizado em 29 de dezembro de 2026</p>
    ${b('1. Quem oferece.', 'O MetaTreino é oferecido por Marcelo Borges, pessoa física, de Sorriso-MT. Ao usar o app, você concorda com estes termos.')}
    ${b('2. O que o app faz.', 'Monta planos de musculação e corrida por regras próprias, a partir das suas respostas, registra seu histórico e sugere ajustes de carga pelo que você registra.')}
    <div class="tx61-s">${b('3. Sua saúde.', 'O MetaTreino é uma ferramenta de apoio. Os treinos são sugestões, não uma prescrição individual, e as regras do app ainda não foram revisadas por um profissional de educação física. O app não vê a sua execução, não avalia a sua saúde e não substitui médico nem profissional de educação física.')}
    <p>Fale com um médico antes de começar se você tem doença, lesão ou dor, se está grávida ou teve bebê há pouco tempo, ou se passou muito tempo parado. Dor no peito, desmaio, tontura forte ou falta de ar fora do normal: pare e procure atendimento. Em emergência, ligue 192 (SAMU).</p>
    <p>Descanso faz parte do treino. Conquistas, sequências e desafios nunca são motivo para treinar com dor ou doente.</p></div>
    ${b('4. Idade.', 'O app é para maiores de 18 anos. Menor de idade só usa com a concordância e o acompanhamento de um responsável.')}
    ${b('5. Sua conta.', 'O acesso é individual e intransferível. É proibido revender ou compartilhar. Você responde pelos dados que informa e pelo que publica na Comunidade.')}
    ${b('6. Seus dados.', 'Estão explicados em Privacidade, com o que é guardado, quem vê e como apagar. O registro do termo de ciência (e-mail, data, hora e texto aceito) pode ser mantido depois da exclusão da conta, para comprovar o aceite.')}
    ${b('7. Resultados e funcionamento.', 'Não há garantia de resultado, que varia de pessoa para pessoa, nem de funcionamento sem interrupção. Números como recuperação, calorias e força máxima são estimativas.')}
    ${b('8. Inteligência artificial.', 'É opcional e usa a chave que você cadastrar. As respostas podem conter erros e não são orientação profissional.')}
    ${b('9. Encerramento.', 'O acesso pode ser suspenso em caso de uso indevido. Você pode parar de usar e excluir a conta quando quiser.')}
    ${b('10. Seus direitos.', 'Valem as leis brasileiras, incluindo o Código de Defesa do Consumidor e a LGPD. Nada nestes termos retira direitos que a lei garante a você.')}
    ${b('11. Contato.', MAIL)}</div>`;
  const PRIV = `<h3>Privacidade</h3><div class="tx61"><p class="tx61-d">Atualizado em 29 de dezembro de 2026</p>
    ${b('O que fica na nuvem.', 'Seu e-mail e nome, as respostas do cadastro e o que você registra: treinos, corridas, peso, medidas, sono, check-ins e conquistas. Servem para o app funcionar e para você abrir a conta em outro aparelho. A nuvem usada é o Firebase, do Google.')}
    ${b('Saúde.', 'As situações que você marca nas perguntas de saúde não são salvas. O resultado (se precisa ou não falar com um médico) só é guardado se você autorizar, e a autorização pode ser retirada em Configurações › Ajuda e sobre › Termo de ciência.')}
    ${b('O que fica só no seu aparelho.', 'Fotos de evolução, conversas com a IA e a chave da IA. Limpar os dados do app ou trocar de celular apaga essas informações.')}
    ${b('Quem vê.', 'Você e a administração do MetaTreino, para dar suporte e acompanhar o treino. Outras pessoas só veem o que você publica ou deixa visível na Comunidade e nos treinos em dupla. Fotos publicadas na Comunidade saem depois de 48 horas.')}
    ${b('O que vai para outros serviços.', 'Se você permitir a localização, ela é enviada ao Open-Meteo para buscar o clima. Se você ligar a IA, sua pergunta e um resumo do treino vão para o provedor que você escolheu, e dá para ver esse resumo antes. Os vídeos são do YouTube, que recebe os dados de acesso ao abrir um vídeo.')}
    ${b('Venda e propaganda.', 'Seus dados não são vendidos nem usados para anúncios.')}
    ${b('Apagar.', 'Em Perfil › Excluir minha conta, você apaga a conta e os treinos. O registro do termo de ciência (e-mail, data, hora e texto aceito) pode ser mantido para comprovar o aceite. Se for a administração a excluir a conta, o e-mail fica numa lista de contas excluídas.')}
    ${b('Seus direitos.', 'Pela LGPD, você pode pedir acesso, correção ou exclusão dos seus dados: ' + MAIL)}</div>`;
  // o aviso da parte rc353 entrava dentro do cabeçalho e espremia o título; a classe mt353-faq avisa que ele já está aqui
  const FAQ = `<h3>Perguntas frequentes</h3><div class="tx61">
    ${b('Como funciona?', 'Você responde ao questionário e recebe um plano de musculação, de corrida ou dos dois. O app registra cada treino e sugere o próximo passo pelo que você fez.')}
    ${b('Um profissional revisou os treinos?', 'Ainda não. Eles são montados por regras do próprio app. <button type="button" class="tx61-l" onclick="mtComoMontamos()">Como montamos seu treino</button>')}
    <p class="mt353-faq"><b>Avisos do treino.</b> São curtos, sobre prontidão, carga e resumo da semana, e você responde por botões. Conversar por escrito com o Meta Assistente é opcional: exige ligar a IA com uma chave sua em Configurações.</p>
    ${b('Meus dados ficam salvos?', 'Sim, na nuvem, ligados à sua conta. Dá para entrar de outro aparelho. Os últimos 90 dias ficam detalhados no app; o histórico mais antigo aparece em Histórico › Histórico completo e no relatório em PDF. <button type="button" class="tx61-l" onclick="openModal(\'privacy\')">Privacidade</button>')}
    ${b('Contato.', MAIL)}</div>`;
  mtGancho('openModal', { depois(k){
    const mi = document.getElementById('modal-inner'); if(!mi) return;
    if(k === 'faq'){ mi.innerHTML = FAQ + '<button type="button" class="btn btn-primary btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button>'; return; }
    if(k === 'terms' || k === 'privacy') mi.innerHTML = (k === 'terms' ? TERMOS : PRIV) + `<button type="button" class="btn btn-ghost btn-block" style="margin-top:14px" onclick="openModal('${k === 'terms' ? 'privacy' : 'terms'}')">${k === 'terms' ? 'Ver Privacidade' : 'Ver Termos de Uso'}</button><button type="button" class="btn btn-primary btn-block" style="margin-top:8px" onclick="closeModal()">Fechar</button>`;
  } });
  const st = document.createElement('style'); st.id = 'rc3661e'; st.textContent = '.tx61 p{font-size:14.5px;line-height:1.55;margin:0 0 12px;color:var(--text)}.tx61 .tx61-d{font-size:13px;color:var(--text-dim)}.tx61-l{border:0;background:none;padding:6px 0;color:var(--accent-2);font:inherit;font-weight:650;text-decoration:underline}.tx61-s{padding:12px 14px 2px;margin:0 0 12px;border:1.5px solid var(--accent);border-radius:16px;background:var(--surface)}';
  document.head.appendChild(st);
})();
