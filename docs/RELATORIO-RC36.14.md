# MetaTreino 2027 RC 36.14 — Meta Assistente planejador

Base: RC 36.13, que já contém a 36.12 (backup em `backup-rc36.13.zip`). Nada foi publicado. Nenhuma regra do Firebase mudou.

## 1. O que travava a IA

| O que aconteceu nos prints | Causa | Agora |
|---|---|---|
| "A IA não altera a quantidade de dias" | O app recusava outra quantidade e as instruções mandavam a IA dizer isso | Musculação de 2 a 6 dias, no gerador do próprio app |
| Corrida só com plano montado à mão | A IA só ajustava plano existente | Cria do zero no mesmo motor de corrida do módulo |
| "Meta de caminhada: 120 min" sem dias | Caminhada só existia como meta de minutos | Plano com sessões por dia (`state.planosCardio`) |
| Confirmou e nada apareceu na Home | A Semana só conhecia musculação e corrida | A Semana mostra as quatro modalidades |
| Pediu três vezes e só veio texto | Nada obrigava a resposta a trazer o plano | O app pede o cartão mais uma vez; se não vier, ele mesmo monta |

## 2. Como funciona

1. A IA sugere dias e preferências. O **app** monta a prévia com `generatePlan` (musculação e corrida) sem gravar nada.
2. O cartão mostra a semana inteira (riscado = como está hoje), os treinos com exercícios, séries, repetições e descanso, os treinos de corrida e os avisos.
3. **Confirmar** aplica exatamente o que está na prévia. **Pedir ajuste** continua a conversa. **Recusar** fica registrado.
4. **Desfazer** devolve musculação, corrida, caminhada, ciclismo, metas e ficha. O histórico nunca é tocado: vale sempre o atual.

O Desfazer é recusado, com aviso, se o plano for refeito ou os dias forem trocados por outro caminho depois. A troca semanal automática do app não impede o Desfazer.

### Segunda chamada
Quando o aluno pede um plano e a IA responde sem ele, o app faz **uma** nova chamada. Conta como uma mensagem no limite do MetaTreino, mas os tokens das duas entram no uso e são cobrados pelo provedor. Perguntas comuns não geram segunda chamada.

## 3. Equipamento: nada é presumido

- Vale o cadastro, os registros, a memória e o que o aluno escreveu.
- **Caminhada e corrida:** não pedem nada; saem ao ar livre.
- **Ciclismo:** só entra com bicicleta confirmada. Se a IA sugerir sem isso, ele fica de fora, o resto do plano segue, e o cartão mostra "Tenho bicicleta / Não tenho".
- **Musculação sem equipamento informado:** peso do corpo, sem barra fixa, banco ou paralelas, e o cartão diz isso.
- Exercício que exige aparelho que o aluno não tem é trocado por um equivalente possível, com aviso.

## 4. Validações que substituem a trava

- 7 dias ou 1 dia de musculação: não aplica, explica e dá a alternativa. Corrida: de 2 a 6 dias.
- Avisos (não bloqueiam): iniciante com 5 ou mais dias; frequência real abaixo do plano atual; recuperação abaixo de 50; corrida no dia de pernas ou no seguinte; semana sem dia livre; salto grande de minutos.
- Caminhada até 180 min e ciclismo até 300 min por dia. Distância incompatível com o tempo é descartada. Sessão forte só com pelo menos 6 registros em 8 semanas.
- Sem corridas registradas, o plano começa alternando caminhada e corrida. A progressão semanal é a do motor do app.

## 5. Visual

- Semana: ícone e cor por modalidade; dia com duas usa o círculo dividido; com três ou mais, um anel com o número. Tocar no dia abre a lista.
- A Semana agora aparece também na Home resumida (antes só depois de "Ver mais da tela inicial").
- Caminhada registrada conta como caminhada, não como corrida.
- Módulo de corrida: cartões de caminhada e ciclismo. Dá para montar e ajustar à mão também.
- Calendário: mostra os dias planejados de caminhada e ciclismo.
- Corrigido: a proposta "Equilíbrio do plano", da musculação, aparecia na aba de corrida.

## 6. Arquivos

**Novos:** `fonte/app-plus/9999999-rc3614-a-planejador.js`, `testes/rc3614-planejador.test.js`, `testes/ia/rc3614_e2e.py`.

**Alterados em `fonte/app-plus`:** `rc369-a` (instruções, leitura das propostas, segunda chamada), `rc369-b` (prévia, aplicar, desfazer), `rc367-a` (contexto), `rc367-c` (cartão), `9992-rc25-visual` (Semana), `rc36-i` (calendário), `rc3612-a` (dupla), `rc32-d` (Home resumida), `rc34-e` (aviso de equilíbrio).

**Testes antigos atualizados:** quatro verificações da 36.11 e da 36.12 exigiam a trava removida, a confirmação em dois toques ou meta de ciclismo sem bicicleta.

## 7. Testes

### Simulados (Chromium, Firebase simulado e respostas de IA simuladas)
Os treinos foram montados pelos geradores reais do app.

| Pedido | Resultado |
|---|---|
| Musculação 3 → 4, 3 → 5 e redução para 2 | ok |
| Ficha sem ficha anterior | ok |
| Corrida sem plano e alteração de plano existente | ok |
| Caminhada com dias, sem bicicleta e sem equipamento | ok |
| Ciclismo com dias; não entra sozinho | ok |
| Todas as modalidades juntas | ok |
| Home, módulo e calendário | ok |
| Aplicar, Desfazer integral e históricos preservados | ok |
| Falta de equipamento não impede as outras modalidades | ok |

| Suíte | Resultado |
|---|---|
| `rc3614_e2e.py` | 75 ok / 0 falhas |
| `rc3614-planejador.test.js` | 36 ok / 0 falhas |
| 36.13 / 36.12 / 36.11 / IA no aparelho | 59 / 53 / 44 / 47 ok, 0 falhas |
| Testes de lógica (32 arquivos) | todos ok |
| Regressão | 270 telas, 0 problemas |
| Sem internet; /conheca | ok; 33 ok |

### Reais
Nenhum. Não há acesso daqui a uma chave real nem a celulares.

## 8. Falta testar no celular

1. Repetir o pedido dos prints com a chave Gemini, confirmar e olhar a Semana.
2. Desfazer e conferir se tudo voltou.
3. Dupla com os dois celulares na 36.14.

## 9. Limitações

- Distância e duração da corrida são definidas pelo motor do app, pelo nível do aluno; a IA escolhe dias, objetivo e tempo por treino.
- Caminhada e ciclismo não têm progressão automática: para aumentar, peça à IA ou ajuste no plano.
- Os dias de caminhada e ciclismo entram no placar da Semana, mas não na sequência de semanas na meta nem nos lembretes de treino.
- Um "plano da semana" aplicado em versão anterior não pode mais ser desfeito pelo cartão antigo.
