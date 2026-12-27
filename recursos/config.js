/* ============================================================================================
   MetaTreino — página "Conheça" (metatreino.app/recursos)
   ESTE É O ÚNICO ARQUIVO PARA MUDAR PREÇOS, PACOTES E CONTATO DA PÁGINA.
   Depois de alterar, publique este arquivo no GitHub (mesma pasta "recursos").

   PREÇOS
   • mensalReferencia: o preço do mês avulso. É a base para calcular a economia dos pacotes.
   • planos: cada pacote. Para mostrar um pacote na página: preencha "total" (valor total do período, em reais,
     com ponto: 79.90) e mude "ativo" para true. A página calcula sozinha o equivalente por mês e a economia.
     Pacote com ativo:false ou sem total NÃO aparece (nada de preço não confirmado na página).
   • destaque: true coloca a etiqueta "Mais vantajoso" no pacote (use em um só).

   CONTATO PARA ASSINAR
   • Deixe whatsapp e email vazios para usar o contato do Painel Admin › Contato do treinador
     (o mesmo da tela de login do app). Se preencher aqui, este vale no lugar do painel.
   • whatsapp: só números, com DDI e DDD (ex.: 5566999999999).

   COMUNIDADE
   • comunidade: true mostra a Comunidade entre os recursos. Deixe false enquanto as regras da Comunidade
     não estiverem publicadas no Firebase (para não apresentar algo que ainda não funciona no servidor).
   ============================================================================================ */
window.MT_CONHECA = {
  mensalReferencia: 29.99,
  planos: [
    { id: 'mensal',     nome: 'Mensal',     meses: 1,  total: 29.99, ativo: true,  destaque: false },
    { id: 'trimestral', nome: 'Trimestral', meses: 3,  total: null,  ativo: false, destaque: false },
    { id: 'semestral',  nome: 'Semestral',  meses: 6,  total: null,  ativo: false, destaque: false },
    { id: 'anual',      nome: 'Anual',      meses: 12, total: null,  ativo: false, destaque: true  }
  ],
  contato: { whatsapp: '', email: '' },
  emailPadrao: 'metatreinooficial@gmail.com',      // o mesmo e-mail que o app usa quando o painel não tem outro
  appUrl: '/',                                      // onde o aluno cria a conta e entra (o próprio app)
  comunidade: false,                                // mude para true quando publicar as regras da Comunidade
  diasPremium: 30                                   // o app concede 30 dias (TESTE_PREMIUM_DIAS); não mude sem mudar o app
};
