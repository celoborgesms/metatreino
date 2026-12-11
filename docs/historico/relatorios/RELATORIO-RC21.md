# MetaTreino 2027 RC 21 — revisão geral: menos coisa na tela, prontidão do dia e registro mais rápido

Versão `2027-rc.21`.
- **Partes:**
  - nova `fonte/app-plus/995-rc21-simplificacao.js`;
  - `994-rc21-prontidao-melhorias.js` (revisada);
  - pequenas correções na `98`.
- O `app-plus.js` já vem montado.
- **Firestore: nenhuma regra nova.** Nada foi apagado da conta de ninguém.
- **Custo: zero.**

## Revisei o app inteiro. O que eu corrigo na minha própria análise
Na análise da RC 20 eu escrevi três coisas que **não procedem**. Conferi agora no código:
- **Limite de 1 MB do documento:** o app já tem o arquivo anual. O que passa de 90 dias sai do documento principal e vai para o arquivo daquele ano, sem perder nada. O risco que eu apontei como o maior **já estava resolvido**. Não precisa da "RC 21 histórico em partes".
- **Excluir conta e exportar dados:** já existem, em Perfil › Conta e dados (exclusão com nova autenticação, exportação e relatório em PDF).
- **Calendário:** já existe, em Progresso.

## O que mudou

### 1. Prontidão do dia (Início)
- **Onde aparece:** um cartão logo abaixo do treino de hoje, só em dia de treino ainda não feito.
- **Três níveis:**
  - "Boa — siga o plano" (ou "dia para progredir", quando há exercício pronto para subir carga);
  - "Manter cargas";
  - "Pegue leve".
- **O "Por quê" mostra a regra:**
  - esforço das 2 últimas sessões (9 e 10 de 10 = manter);
  - 6 ou mais dias seguidos ativos (manter);
  - aviso de recuperação do motor (manter);
  - cansaço que você contou (pegue leve);
  - 2 ou mais noites ruins, **só se você registra sono** (pegue leve).
- **Sem registro de sono** a prontidão funciona igual e não cobra nada sobre sono.
- **Na janela de registro:** com prontidão "manter" ou "pegue leve", a dica não manda subir carga naquele dia.
- **Nunca muda plano ou carga sozinha.** Dá para esconder em Personalizar início.
- **Erro encontrado e corrigido antes da entrega:**
  - a prontidão pergunta ao motor, o motor pede a dica de progressão, e a dica perguntava à prontidão de novo;
  - essa volta sem fim travava a tela.
  - Agora há uma trava contra isso, e o resultado fica guardado por 20 s. Assim a aba Treinos não recalcula tudo a cada exercício.
  - O teste mede a abertura da aba Treinos com a prontidão ligada.

### 2. Sono e alimentação: escondidos, não apagados
Você tem razão: quase ninguém entra todo dia para anotar sono, água e comida. **Por padrão, os blocos de Sono e Alimentação somem do Início e o de Sono some do Progresso** para quem não usa. Conta como não usar quem não tem nenhum registro em 30 dias nem avaliação nutricional.
- **Não apaguei** os módulos. O cardápio é Premium e é valioso para quem usa. Quem usa continua vendo tudo como estava.
- Qualquer um traz de volta em **Personalizar início** ou **Personalizar progresso** (opção "Tudo").
- O assistente já só fala de água com quem usa o contador.

### 3. Início e Progresso mais enxutos (padrão para quem nunca personalizou)
- **Início:** saem "Frase do dia" e a lista "Seus treinos", que repetia a aba Treinos. A prontidão entra logo abaixo do treino de hoje.
- **Progresso:** saem "Metas" (os mesmos anéis de semana, mês e sequência do Início) e "Distribuição das atividades" (uma rosca com 2 fatias que não dizia nada novo).
- **Quem já personalizou** continua **exatamente** como escolheu.

### 4. Registro de séries: "Copiar a última vez"
- **Quando aparece:** com o registro do exercício vazio, um botão mostra a última vez (ex.: "24kg×10, 24kg×10, 26kg×8"). Um toque preenche as séries; a dica logo acima diz o que mudar hoje.
- **Segurança:** as séries preenchidas ficam **"a confirmar"**.
  - Só entram no histórico se você tocar em ✓ ou editar a série.
  - Salvar ou voltar sem mexer **não cria registro falso**.
- **Isométricos** (tempo) ficam de fora.

### 5. Sequência única
O Início dizia "4 dias de sequência", contando musculação e corrida. O Progresso e o Histórico diziam "0", contando só a modalidade ativa. Era a mesma pessoa no mesmo dia. Agora todos contam todas as modalidades.

### 6. Meta Assistente
- **Atalhos:** eram 37 numa fila. Agora aparecem os 9 da modalidade ativa mais "Mais perguntas". Todas as outras perguntas continuam respondidas quando digitadas.
- **Abertura mais curta:**
  - saem "Já concluiu N de M treinos" e "Está no MetaTreino há N dias";
  - em dia de treino, "Percebi isso sobre você" dá lugar à linha de prontidão.
- **Correções da Etapa 2:**
  - o treino de **hoje** não aparece mais como "falta" antes de o dia acabar;
  - na personalidade Direto a cobrança da semana não se repete logo depois da observação de falta.

### 7. Perfil: meta de peso com prazo
- **Onde:** em Meu progresso corporal, defina o peso e a data.
- **O que mostra:**
  - barra de progresso;
  - ritmo das últimas semanas comparado ao ritmo necessário;
  - aviso quando o prazo exige mais de 1% do peso por semana.
- Fica em `state.user.profile.metaPeso`.

### 8. Painel: quem está sumindo
Na área de estatísticas, a lista de alunos **com acesso ativo** parados há **7 a 90 dias**, do mais parado ao menos, com o último treino e "Copiar e-mails".
- Usa os dados que o painel já carrega: nenhuma leitura nova no Firestore.

## O que eu decidi NÃO fazer, e por quê
- **Edição manual do plano (adicionar e remover exercício, mudar séries):**
  - O plano é periodizado: muda as repetições por fase e troca os acessórios toda semana ("Semana nova: troquei os acessórios…").
  - Uma edição manual brigaria com isso: a semana seguinte desfaria a edição, ou a edição congelaria a periodização.
  - O certo é um modo separado, "Minha ficha" (ficha fixa, por exemplo a do professor). É uma etapa própria e eu recomendo.
  - Hoje já dá para trocar exercício, fixar a troca, adicionar extra e mudar a ordem (RC 20).
- **Bi-set e tri-set:** mexe no coração do registro (descanso, próximo exercício, tempo). Fica para junto da "Minha ficha".
- **Conquistas (101):** não tirei nenhuma. Quem já desbloqueou perderia, e isso gera reclamação. Se quiser enxugar, o caminho é parar de **criar** novas e destacar só as próximas 3.
- **Gráficos:** não removi nenhum. Escondi por padrão só os dois blocos repetidos do Progresso. Os gráficos de Evolução (frequência, tempo, peso, volume, calistenia) respondem perguntas diferentes.
- **Apagar sono e alimentação de vez:** não. Escondidos para quem não usa, o resultado na tela é o mesmo, sem risco para quem usa.

## GitHub
Veja `GITHUB-ORGANIZACAO.md`: passo a passo para separar o site (público) da fonte e dos documentos (privado), sem tirar o app do ar.

## Testes (navegador com Firebase simulado; não testei em celular)
- **`testes/rc21-revisao.py` (novo): 37/0.** Cobre:
  - as correções da E2;
  - os níveis da prontidão e os motivos;
  - a posição no Início e quando sai;
  - a dica da janela de registro;
  - a ausência de recursão e o tempo da aba Treinos;
  - a sequência única;
  - Início e Progresso enxutos (incluindo quem usa e quem personalizou);
  - "Copiar a última vez" (sem confirmar não salva; confirmar uma série salva só ela);
  - os atalhos do assistente;
  - a abertura;
  - quem está sumindo;
  - a meta de peso;
  - o plano intacto.
- **Regressão completa:** ver `RESULTADOS-TESTES-RC21.txt`.

## Para conferir no celular
1. Início em dia de treino: o cartão de prontidão abaixo do treino de hoje; tocar em "Por quê".
2. Registrar um exercício já feito antes: "Copiar a última vez", ajustar, confirmar ✓ e salvar. Depois abrir outro, copiar e voltar sem confirmar: nada salvo.
3. Personalizar início › "Tudo": Sono e Alimentação voltam.
4. Perfil › meta de peso.
5. Painel › "Quem está sumindo".
