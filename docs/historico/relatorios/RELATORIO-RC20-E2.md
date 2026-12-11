# MetaTreino 2027 RC 20 · Etapa 2 — Meta Assistente com voz própria e iniciativa

Versão interna `2027-rc.20.2`. Parte nova: `fonte/app-plus/993-rc20-assistente-proativo.js` (o `app-plus.js` já vem montado).
Firestore: **nenhuma regra nova**. A única informação nova na conta é `state.prefs.maProativo` (o que o assistente pode comentar), que vai junto com as preferências que já existem.
Custo: **zero**. Tudo roda no celular, sem servidor e sem inteligência artificial paga.

## Por que esta etapa antes da sugestão de carga
- Você pediu primeiro as personalidades, os cumprimentos e o "notei que…".
- Esta etapa dá para fazer inteira no plano grátis. A sugestão de carga também daria, mas mexe no registro do treino, que acabou de mudar na Etapa 1. Melhor deixar a Etapa 1 assentar no celular primeiro.
- Uma parte da ideia de carga já entrou aqui: o aviso de **carga parada** (abaixo).

## O que mudou

### 1. Cada personalidade fala do seu jeito
Antes, as quatro personalidades usavam o mesmo texto. A diferença era só tirar emoji ou exclamação, e às vezes um parágrafo a mais. Agora cada uma tem frases próprias.

| Momento | Parceiro | Direto | Calmo | Analítico |
|---|---|---|---|---|
| Cumprimento | Boa tarde, Marcelo! 👋 Que bom te ver. | Boa tarde, Marcelo. Vamos ao que importa. | Boa tarde, Marcelo. Que bom que você passou por aqui. | Boa tarde, Marcelo. Resumo com base nos seus registros: |
| Treino de ontem sem registro | Notei que o Treino B de ontem não foi registrado. Aconteceu alguma coisa? Sem cobrança… | O Treino B de ontem não foi registrado. Duas opções: fazer hoje ou seguir o plano… | Vi que o Treino B de ontem ficou de fora. Tudo bem, imprevistos acontecem… | Sem registro do Treino B (ontem). Plano da semana: 2 de 3 feitos até hoje… |

As frases cobrem estes momentos: treino de hoje, treino feito, fechamento da mensagem, todas as observações e as respostas aos botões.

Continua igual nas quatro personalidades: cálculos, cuidados de segurança e recomendações técnicas. Só muda o jeito de falar.

### 2. Cumprimento uma vez por período
- **Períodos:** manhã das 5h às 12h, tarde das 12h às 18h, noite das 18h às 5h. A madrugada conta como a noite anterior.
- **Primeira conversa do período:** começa com "Bom dia", "Boa tarde" ou "Boa noite".
- **Abrir de novo no mesmo período:** continua a conversa sem cumprimentar de novo. Se a conversa já expirou (o app guarda por 3 h), começa com "De volta, Marcelo" em vez de repetir o "Bom dia".
- **Período novo com a conversa ainda guardada:** chega um cumprimento curto no fim da conversa.

### 3. O assistente puxa assunto
São só observações com base nos registros. Cada uma aparece uma vez e no máximo uma por abertura. Elas surgem no balão do botão (quando o app não tem aviso mais importante, como recorde ou marco), ao abrir o assistente ou junto com o cumprimento do período.

| Observação | Quando aparece | Botões |
|---|---|---|
| **Treino que ficou para trás** | O treino do plano de **ontem** não foi registrado nem marcado como pulado. Não aparece em férias nem se você já treinou hoje. | Fazer hoje · Hoje não · Não falar de faltas |
| **Como você está** | Ontem você pulou o treino ou contou que estava cansado, e hoje tem treino. | Estou bem · Ainda cansado · Não perguntar isso |
| **Dias sem treinar** | De 3 a 5 dias sem nenhum treino. Com 6 dias ou mais continua a mensagem de retomada que já existia. | Ver treino de hoje · Não avisar disso |
| **Carga parada** (Premium) | A melhor série de um exercício é a mesma em 4 treinos seguidos, num intervalo de 14 dias ou mais. Não aparece se a recuperação está ruim ou se o app já indicou subir a carga. | Ver evolução · Não avisar de cargas |
| **Semana completa** | Todos os treinos do plano da semana feitos. | — |

**O assistente só sugere: nenhum botão muda plano, carga ou histórico.**
- "Fazer hoje" só abre aquele treino na aba Treinos.
- "Ainda cansado" usa o fluxo de cansaço que já existia, que **pergunta** antes de deixar os treinos mais leves.

"Carga parada" segue a mesma regra da pergunta "Minhas cargas estagnaram?", que já era Premium.

### 4. Controle do aluno
- Em **Personalidade › Iniciativa do assistente** há 7 chaves:
  - Puxar assunto sozinho (desliga tudo de uma vez);
  - Cumprimentar uma vez por período;
  - Treinos que ficaram para trás;
  - Perguntar como você está;
  - Dias sem treinar;
  - Cargas paradas;
  - Semana completa.
- Cada observação também tem o botão "Não falar disso".
- Escrever "pare de me cobrar" ou "pare de puxar assunto" leva a esse ajuste.

### 5. Correção de teste (não do app)
O teste de importação FIT da RC 18 falhava desde 04/12 nas RC 18, 19 e 20.
- **Causa:** o histórico é ordenado por data. A atividade importada no teste tinha data de anteontem, e a semente de teste ganhou uma corrida em 03/12. Com isso a importada mudou de posição, e o teste abria a atividade errada.
- **O app estava certo.** O teste agora procura a atividade pelo identificador e passa 37/0.

## Testes (simulados no navegador, não em celular)
- `testes/rc20-e2-assistente.py` (novo): **41/0**. Cobre:
  - as observações e as condições em que não aparecem (pulado, férias, já treinou hoje, Básico, motor indicando subir carga);
  - as quatro vozes;
  - o cumprimento por período (mesmo período, período novo, conversa expirada, cumprimento desligado);
  - o balão;
  - os botões (o "Ainda cansado" pergunta antes de deixar leve e o "Não" mantém tudo);
  - as chaves de controle;
  - plano e histórico iguais do começo ao fim.
- **Regressão:**
  - rc20-e1-treino 42/0;
  - rc19-sazonais 44/0;
  - rc19-cupons 79/0;
  - rc18-etapa1 37/0 (com o teste corrigido);
  - rc18-etapa2 26/0;
  - rc18-etapas345 91/0;
  - rc3 99/0;
  - navegador sem janelas com falha.
- Depois da regressão, mudei só uma frase: o nome do treino de corrida na observação ("o treino “Caminhada + corrida”"). Depois disso rodei de novo rc20-e2, rc18-etapa1 e rc3, todos sem falhas.

## O que depende de celular (não testado em aparelho real)
- O balão aparecendo de verdade no dia seguinte a um treino não registrado.
- Os cumprimentos ao longo de um dia real.
- A preferência de iniciativa chegando ao outro aparelho da mesma conta.

Roteiro em `ROTEIRO-DE-TESTES.md`.

## Limites honestos
- O assistente **não conversa livremente**. As respostas continuam vindo de regras e frases prontas, agora com personalidade e iniciativa.
- Conversa livre e mudar o plano conversando (Etapas 4 e 5 do prompt) precisam de inteligência artificial com servidor. Como você decidiu não usar nada pago por enquanto, isso fica para depois.
- As marcas de "já mostrei" e "já cumprimentei" ficam no aparelho. Em dois celulares, a mesma observação pode aparecer uma vez em cada.

## Próximos passos possíveis (sem nada pago)
1. **Sugestão de carga no registro + índice de prontidão no Início.** É o que mais falta para o app ser um treinador completo.
2. **Separar o histórico do documento principal da conta.** Tira o risco do limite de 1 MB do Firestore (ainda grátis).
3. **Organizar o GitHub:** um repositório público só com o site e outro privado com fonte, testes e relatórios (grátis).
