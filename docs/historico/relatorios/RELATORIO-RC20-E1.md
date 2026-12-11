# MetaTreino 2027 RC 20 · Etapa 1 — relatório

Versão `2027-rc.20` (app.js, index.html, service-worker.js e parte 00). Base: RC 19 entregue, com o ajuste dos temas.

**Arquivos alterados:**
- **parte 97**: só a correção da Metamorfose, duas funções;
- **parte 992** (nova): `992-rc20-treino-automacao.js`;
- **números de versão**: app.js (linhas 1–2), index.html, service-worker.js e parte 00;
- **documentos**: este relatório, `ANALISE-E-ROTEIRO-RC20.md`, NOTAS, MAPA e ROTEIRO;
- **teste novo**: `testes/rc20-e1-treino.py`.

**Sem mudança:** regras do Firestore, banco de dados, cupons, temas, abertura e as outras partes.

---

## 0. Correção: Metamorfose recomeçava o desenho e não chegava ao M

**Causa encontrada no código:** cada etapa da montagem vira um objeto pelo emoji da etapa. As montagens do plano normal têm etapas com objeto próprio e terminam na etapa ✅, que vira o M. Algumas montagens não seguem esse padrão:
- recriar o plano;
- "Estou com dor" (adaptar e liberar os treinos);
- troca rápida de equipamento;
- recomeçar do zero.

Nelas as etapas são outras (🎉, 🔁, 🧹, 🩹…) e às vezes não existe a etapa ✅. Aí acontecia o seguinte:
- quando os objetos de reserva acabavam, o código escolhia **o primeiro da lista** (a anilha, ou o pino na corrida), e parecia que a animação tinha recomeçado;
- sem a etapa ✅, a animação **terminava no último objeto e nunca no M**.

Isso explica o "não é sempre": depende de qual montagem aparece.

**Correção (parte 97, `_mtFormasDasEtapas` e o fim de `mostra`):**
- nunca volta ao primeiro objeto: usa um que ainda não apareceu e, se todos já apareceram, o mais recente que não seja o atual;
- **o fim é sempre o M**: se a última etapa não for a de "pronto", o traço vai do último objeto para o M, e só depois aparece "pronto";
- a montagem normal continua idêntica.

**Testado:** plano de musculação, plano de corrida, 6 etapas sem objeto próprio e sem ✅, e corrida com etapa repetida (🏁 = pino). Em todos: sem voltar ao primeiro objeto, sem repetir vizinho, termina no M e a tela fecha.

---

## 1. Como o tempo de musculação funcionava (verificado no código, não presumido)

A duração era calculada em `confirmLiftWorkout` (app.js), no toque em "Salvar treino":
- o início era o horário de **abertura da janela de registro do primeiro exercício salvo no dia** (`entry.date`, criado em `openSetLog`);
- o fim era o toque em "Salvar treino".

Respostas às suas 7 perguntas:

| Pergunta | Resposta |
|---|---|
| 1. Começa ao entrar na área de musculação? | **Não.** |
| 2. Começa ao abrir o treino do dia? | **Não.** |
| 3. Começa ao registrar o primeiro exercício? | **Quase:** começa ao **abrir** o registro do primeiro exercício que depois foi **salvo**. |
| 4. Continua contando se sair da tela? | **Sim.** É feito por horário, não por cronômetro rodando. |
| 5. Continua se fechar o app? | **Sim**, pelo mesmo motivo. O registro do 1º exercício fica salvo com o horário. |
| 6. Fechamento inesperado é recuperado? | **Sim**, mas o tempo fechado também conta. Não existia pausa. |
| 7. O tempo final é real ou desde a abertura da tela? | Do 1º registro até "Salvar treino". **Regra escondida:** se desse menos de 5 min ou mais de 240 min, o app usava em silêncio a duração **prevista** do treino. |

Existia também o `treinoAtivo`, mas ele só serve para **manter a tela ligada**. Não entra no tempo salvo.

---

## 2. O que mudou na Etapa 1

### 2.1 Próximo grupo sozinho
Ao **salvar** o registro que completa um grupo, o grupo fecha (✅ concluído), o próximo grupo pendente abre e a tela rola suave até ele. Aparece o aviso "✅ Costas concluído · seguindo para Dorsais".
- Só conta registro **salvo com séries**. Abrir, olhar, cancelar ou salvar vazio não conta.
- A liberdade continua igual: dá para abrir e fechar qualquer grupo, voltar a um concluído, fazer fora da ordem ou retomar um pendente.
- Mexer num grupo que já estava concluído não faz pular de grupo.
- Se a pessoa concluir um grupo fora da ordem, abre o próximo **pendente** e o que ela tinha aberto continua aberto.
- Pode ser desligado em "Organizar" › "Abrir o próximo grupo sozinho" (vem ligado).

### 2.2 Ordem pessoal (grupos e exercícios)
O botão **"↕ Organizar"** fica na barra no topo do treino. Ele abre a lista de grupos e, para cada grupo com mais de um exercício, a lista dos exercícios. Usa **a mesma alça ⠿ e o mesmo arrasto** do "Personalizar início", com as setas do teclado no computador.
- Salvo na conta, por treino (`state.treinoOrdem[treino]`). Vale só para aquele aluno.
- Muda só a **apresentação**: o plano (`w.exercises`), séries, cargas, histórico, ids e substituições ficam como estão. O teste confere o plano byte a byte.
- Um exercício substituído ou novo fica no lugar original dele.
- Tem **"Voltar à ordem original"**.
- O "próximo grupo" segue a ordem pessoal.

### 2.3 Tempo de treino com pausa
- **Começo:** o mesmo instante de antes, a abertura do registro do primeiro exercício salvo. Opcionalmente, **"Começar agora"** na barra, para contar o aquecimento. Não há etapa obrigatória.
- **Na tela:** "⏱ 23m 41s em treino", com **Pausar**. Pausado aparece "pausado", com **Continuar**.
- **Contagem:** segue direto durante séries, descansos e trocas de exercício, e **nunca pausa sozinho** por inatividade.
- **Pausa:** é opcional e o tempo pausado é descontado. Se a pessoa registrar um exercício com o tempo pausado, a contagem volta e o app avisa.
- **Sair da tela, bloquear o celular, fechar o navegador:** nada se perde. A sessão fica em `state.liftSessao` (horário de início e pausas), salva no aparelho e na conta, e volta igual ao reabrir.
- **"Salvar treino":** a janela de esforço mostra "Tempo de treino 23 min" e, se houve pausa, "Sessão completa 29 min · 6 min em pausa". O histórico grava:
  - `duration` = tempo de treino (sem pausas), o que já aparece no resumo e nas estatísticas;
  - `durationTotal` e `pausaMin`;
  - `tempoFonte`.
- **Treino esquecido aberto (mais de 3 h):** o app **pergunta** qual tempo salvar ("contado", "previsto" ou "outro") e não decide sozinho. A regra silenciosa dos 240 min deixou de valer quando existe sessão.
- **Sem duplicar:** a proteção de duplo toque em "Salvar treino" continua, e a sessão termina ao salvar. Sessão de outro dia é descartada (o treino não salvo de ontem fica como antes).

---

## 3. Testes (simulação no Chromium sem tela, relógio controlado)

**`testes/rc20-e1-treino.py`: 42 ok, 0 falha.** Cobre:
- **Tela:** grupos na mesma ordem e com a mesma regra de agrupamento da tela.
- **Início do tempo:** não começa antes de registrar, nem ao abrir e cancelar, nem ao salvar sem séries. Começa no momento em que o registro foi aberto.
- **Próximo grupo:**
  - grupo com 2 exercícios fica aberto no 1º e fecha e abre o próximo no 2º, com aviso e sem registro duplicado;
  - reabrir um grupo concluído funciona e registrar nele não pula de grupo;
  - grupo feito fora da ordem abre o próximo pendente.
- **Ordem pessoal:**
  - janela com alças, arrastar grupos e a tela seguir a nova ordem;
  - arrastar exercícios dentro do grupo, plano intacto, ordem salva na conta;
  - exercício substituído no lugar certo, "Voltar à ordem original" e a opção do próximo grupo.
- **Tempo:**
  - pausa, navegar entre abas, **recarregar o app** (a sessão volta pausada com o mesmo início) e registrar com o tempo pausado retoma;
  - "Salvar treino" mostra o tempo e o histórico grava duração, total e pausa corretos;
  - segundo toque não duplica.
- **Casos longos:** "Começar agora", treino aberto mais de 4 h com a pergunta e a escolha "previsto", e sessão de ontem descartada.
- **Metamorfose:** os 4 cenários do item 0.

**Regressão** (mesmo ambiente, depois de todas as mudanças): `rc19-sazonais` 44/0, `rc19-cupons` 79/0, `rc18-etapa2` 26/0, `rc18-etapas345` 91/0, `rc3` 99/0, `navegador` 0 janelas com falha. `rc18-etapa1` 29/2: as **mesmas 2 falhas aparecem hoje na RC 18 e na RC 19 entregues** (o teste da importação FIT usa a data real do dia; em 03/12 passou 37/0) — não é efeito da RC 20; fica como pendência rever o teste. Detalhes em `RESULTADOS-TESTES-RC20-E1.txt`.

## 4. O que depende de celular real (não testado em aparelho)
- rolagem suave até o próximo grupo e o destaque num Android intermediário;
- arrastar pela alça com o dedo (o teste usou as mesmas funções do arrasto, não um dedo de verdade);
- tempo com o celular bloqueado de verdade e com o app fechado pelo sistema;
- dois aparelhos na mesma conta (a sessão vai pela conta; o último que salvar vale);
- a Metamorfose na recriação, em "Estou com dor" e na troca de equipamento num celular.

## 5. Pendências
- O botão "Organizar" na barra aparece sem a seta "↕" quando o app está no estilo de ícones minimalista, que tira os emojis. Funciona igual.
- O tempo das sessões antigas (antes da RC 20) segue a regra antiga, porque não havia sessão.
