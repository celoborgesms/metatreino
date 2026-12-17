# MetaTreino RC 35.2 — prontidão, Meta Assistente contextual e musculação

Versão: **2027 RC 35.2** (`2027-rc.35.2`) em app, `index.html`, app-plus e
service worker, subidas juntas por `python3 fonte/montar.py --versao 35.2`.
Base: RC 35.1 limpa. A RC36 rejeitada e sua remodelação visual não entraram.
`conheca/` (15 arquivos) e `firestore.rules` estão byte a byte iguais à
RC 35.1. Nenhuma regra nova do Firestore é necessária e nada foi publicado.

Capturas inspecionadas: `rc352-prontidao-deload.png`,
`rc352-conversa-contextual.png`, `rc352-equipamentos-casa.png` e
`rc352-prontidao-claro-320-fonte-ampliada.png`.

## Causa do card ruim e da conversa genérica

O rodapé do card não era uma peça só. A RC34 gerava o card e um botão inline
“Carga da semana”; depois, a RC33 anexava “Conversar com o Meta Assistente”
ao mesmo cartão. Os dois disputavam a mesma linha, o selo repetia o título
(“Manter cargas — semana leve” + selo “Manter cargas”) e o “Por quê” fechado
deixava espaço morto.

O botão antigo só chamava `openAssistant()`. Nenhum dado da prontidão era
passado: com conversa salva, ele retomava a conversa anterior; sem conversa,
caía na saudação genérica. Também havia uma armadilha: aviso proativo
pendente fazia a abertura zerar a thread, então uma mensagem contextual
empurrada sem cuidado podia apagar o fio anterior.

## Card de prontidão refeito

- Um rodapé só, em grid próprio: **Carga da semana** e **Conversar sobre
  hoje**, sem botão injetado por cima. A injeção antiga da RC33 é neutralizada
  no CSS e removida da Home.
- Selo só aparece quando não repete o título.
- Até dois motivos principais ficam visíveis em “Por quê”; o restante abre em
  “Ver todos os motivos”, com a nota de que não é avaliação médica.
- Em 320 px os botões empilham; em 360/412 px dividem a linha. Testado com
  fonte ampliada, tema claro, escuro e Natal, sem transbordo nem sobreposição.

## Meta Assistente sem IA paga

Continua sendo regras + contexto local, sem chave e sem custo por conversa.
Ele não finge ser IA generativa: quando não entende, diz isso e oferece
caminhos úteis.

- **Conversar sobre hoje** abre já falando do caso real: nível/título,
  motivos, ciclo/deload, treino de hoje e carga da semana quando há registro
  suficiente. Sem dado, não inventa.
- Conversa anterior é preservada, inclusive quando há aviso proativo
  pendente. Clique repetido no mesmo dia/nível/motivos não duplica a
  mensagem contextual.
- Atalhos contextuais: “Por que manter?”, “Posso subir a carga?”, “Como
  adapto hoje?”, “Estou cansado ou com dor” e “Ver carga da semana”.
  Respostas passam pela persona escolhida, sem mudar números.
- Memória de tópico local por conta para continuações curtas: “e se eu subir
  só no último?”, “e amanhã?”, “troca esse aí”, “posso subir?”, “quantas
  repetições?” e “explica a decisão”. Sem contexto fresco, ele pede
  esclarecimento em vez de fingir memória.
- Lacunas reais de português foram fechadas sem reescrever o motor antigo:
  “quero treinar hoje”, “o que eu faço hoje?”, “abre o treino”, “pula hoje”,
  “adiar pra amanhã”, “tá doendo meu joelho”, “meu joelho dói”, “tô morto”,
  “desfazer” e negações como “não estou cansado” / “sem dor hoje” — estas
  apagam o fato local em vez de renová-lo. “Sim/não” nus continuam do fluxo
  antigo, para não roubar confirmação pendente. Dor no peito continua no
  caminho de segurança existente.
- **Resumo do treinador** acionável, sem criar um quarto resumo desconectado:
  aderência de 7/28 dias, empurrar:puxar, quadríceps:posteriores, músculos
  zerados, deltoide em três partes, prontos para subir, parados, falhas/dor
  em 28 dias e carga da semana. Propõe **um ajuste principal por vez**, com
  aceite/recusa quando altera algo. “Explica a decisão” separa dado real de
  recomendação.
- Chip duplicado “Resumo da semana” foi deduplicado. Nenhum gate
  Premium/Básico foi criado ou removido nesta versão; a análise antiga
  Premium continua como estava e o resumo novo usa dados locais pelo caminho
  já existente dos chips do assistente.
- Adaptação de carga do dia reutiliza a proposta de carga combinada já
  existente, com aplicar/agora não/desfazer. Nada muda silenciosamente.

## Musculação: o que entrou

### P5 — equipamentos reais em casa/halteres

Antes, “casa” pressupava barra fixa, banco/mesa e paralelas; “halteres”
pressupunha banco e ainda recebia barra fixa/chin-up/paralelas pela tag
genérica `casa`. Pior: no personalizado, exercício com tag `casa` retornava
“nenhum aparelho exigido”, então quem não marcou barra fixa ainda podia
receber Barra Fixa.

Agora:

- No setup de casa/halteres, o aluno marca **barra fixa**, **banco/mesa/
  cadeira firme** e **paralelas**. Nada marcado = não tem.
- A resposta grava em `setup.casaEquip` e vale para plano novo, regeneração,
  variação, troca manual, proposta de falhas e proposta de equilíbrio.
- Remada Invertida aceita banco/mesa **ou** barra. Supino/crucifixo/pullover
  com halteres, Spider e elevação pélvica exigem banco; remada unilateral não
  exige, para não esvaziar costas de quem só tem halteres.
- Substituição preserva séries, repetições e descanso. Sem alternativa no
  grupo, remove o exercício e soma 1 série a outro do mesmo grupo.
- **Plano antigo sem resposta não muda sozinho.** Em Treinos pode aparecer um
  cartão opcional para informar os equipamentos e remontar só com aceite;
  recusar silencia por 30 dias. Ao recriar plano antigo, os três itens vêm
  marcados “como estava” para o aluno desmarcar o que não tem.
- Pin manual incompatível fica guardado, mas não é aplicado enquanto o
  equipamento não existir; se a pessoa passar a ter, ele volta.
- Mudança intencional no personalizado: quem declarou não ter
  barra/banco/paralelas deixa de receber esses exercícios em regeneração,
  porque a declaração dele passa a ser respeitada.
- Limite honesto: sem barra fixa, costas em casa fica com remada com
  toalha/mochila, remada unilateral com halteres quando houver e superman.
  Ombro posterior direto em casa continua fraco no catálogo atual; não foi
  inventado exercício novo nesta versão.

### P8 — progressão em casa nomeada

A dica genérica “+2 repetições ou variação mais difícil” virou proposta com
nome quando o critério fecha: 2 sessões no topo da faixa, séries planejadas
cumpridas, sem série de ajuste, sem dor recente naquele exercício e com
prontidão boa.

Exemplos: flexão com mãos elevadas → flexão; flexão → pés elevados com banco
ou diamante sem banco; pike → pike elevada só com banco; ponte → ponte com
uma perna; agachamento → afundo → búlgaro só com banco; remada com toalha →
invertida só com mesa/barra → barra fixa só com barra; panturrilha → unilateral
em degrau; mergulho no banco → paralelas só com paralelas.

Aceitar troca mantendo séries/descanso e grava faixa própria da variação
(`pin.reps`). Recusar silencia aquela proposta por 14 dias. Dá para desfazer
pelo assistente dizendo “desfazer”. Nada avança sozinho e nenhuma cadeia de
calistenia foi misturada ao histórico da musculação.

### P6 parcial — deltoide em três partes, só leitura

Anterior, lateral e posterior agora são lidos separadamente no diagnóstico,
no resumo do treinador e na ficha do deltoide no mapa, com principal ×1 e
secundário ×0,5. Desenvolvimento conta anterior principal/lateral secundário;
elevação lateral/frontal/posterior e face pull contam a parte principal;
elevação Y é só apoio posterior.

O mapa continua só Frente/Costas, sem placa nova, sem subzona que rouba toque
e sem mudar `prim/sec`, séries semanais, PDF ou contagens antigas. Trocar a
chave única `deltoide` por subchaves continua fora, porque quebraria mapa,
diagnóstico e históricos.

## O que ainda falta para chegar perto do ideal

Não é “perfeito” e não deve ser vendido assim. Fila priorizada:

1. **Catálogo de casa mais completo**, em versão própria: remada com mochila,
   elevação posterior com garrafas/elástico, supino com halteres no chão e
   alternativas reais para posterior de ombro e puxada vertical sem barra.
   Exercício novo entra na variação semanal de quem já treina, então precisa
   de auditoria própria.
2. **P4 — levantamento terra na força como opção**, cuidando lombar e dia de
   pernas vizinho, sem virar obrigatório.
3. **P7 — rebalancear divisões** (principalmente 4 dias clássico e 2 dias
   avançado) só como opção nova ou aceite, medindo empurrar:puxar e
   quadríceps:posteriores antes/depois.
4. **Halteres ajustáveis e faixa de carga**: hoje a pergunta é só
   barra/banco/paralelas. Saber peso máximo dos halteres ajudaria progressão
   e troca, mas exige campo novo e regra de prescrição testada.
5. **P6 completo na contagem** só se houver desenho de mapa e migração de
   históricos sem quebrar séries/PDF; a leitura derivada atual já resolve o
   diagnóstico sem esse risco.
6. **Assistente**: série por texto em linguagem mais livre (“fiz supino com
   40 kg, 10 reps”), memória de fatos com resolução/expiração mais completa e
   desfazer de regenerações antigas continuam fora. IA generativa de verdade
   custaria por uso e não entrou, conforme decisão de não pagar agora.

## Compatibilidade e dados

- Campos novos aditivos: `setup.casaEquip`, `setup.rc352Treino`,
  `state.rc352ProgRecusas`, `state.rc352CasaMigracaoAte` e `pin.reps`
  opcional. Conta antiga lê sem reset.
- Contexto do assistente fica local por conta; thread continua com TTL e
  dono existentes.
- Sem leituras/escritas extras no Firestore por conversa, diagnóstico ou
  equipamentos. Aceites usam os caminhos de salvamento já existentes.
- Comunidade, mapa Frente/Costas, notificações da 35.1, temas, Premium/
  Básico, planos existentes e Firebase foram preservados.
- Arquitetura: camada nova no fim de `fonte/app-plus/`
  (`999999-rc352-prontidao-assistente-treino.js`), CSS só no fim do
  `index.html`, `app-plus.js` gerado por `fonte/montar.py`, nunca editado
  direto. Service worker mudou só a versão.

## Testes

- Lógica nova (`testes/rc352-prontidao-assistente-treino.test.js`): **62/0** —
  dedupe da prontidão, atalhos, follow-ups, não roubar sim/não, dor no peito
  fora do interceptador, negação/resolução de fato, proposta expirada,
  requisitos de barra/banco/paralelas, plano antigo inalterado, custom sem
  barra, filtro preservando séries/reps/descanso, sem alternativa somando
  série, deltoide derivado e critério de domínio/regressão do P8.
- Chromium headless com Firebase **simulado** (`testes/rc352.py`): **32/0** —
  card deload/manter sem selo duplicado, motivos visíveis e completos,
  conversa contextual preservando thread anterior e sem duplicar, follow-up,
  negação, “quero treinar hoje”, não-entendi com caminhos, chips sem
  duplicar, resumo do treinador, 4 personas com números intactos, matriz de
  **76 planos** casa/halteres (8 combinações de equipamentos + variação de
  2–6 dias, 3 níveis e força/hipertrofia sem equipamentos) sem exercício
  proibido, sem duplicar no dia, sem estourar teto de séries e sem costas
  vazia; setup casa/academia; migração opcional; pin incompatível guardado
  sem aplicar; dica/aceite/desfazer do P8; mapa Frente/Costas com ficha do
  deltoide; Carga da semana; matriz 320/360/412 px em escuro/claro/Natal com
  fonte ampliada; sem erros de página.
- Regressões de lógica: RC35.1 descanso 14/0; RC35 mapa 23/0; RC34 falhas
  20/0, prontidão/personas 36/0, treinos 29/0, vídeos 29/0; RC33 21/0;
  RC32 treino 19/0, Vetor 21/0, vibração 24/0; RC32.2 personagem 16/0;
  RC31 núcleo 17/0.
- Regressões de navegador sobre a 35.2: RC35.1 **27/0** (notificação,
  comunidade e mapa), RC35 **25/0**, RC34 **29/0** e RC33 **34/0**. As
  expectativas antigas de versão/card foram atualizadas para a 35.2; o
  comportamento testado continua o mesmo.
- Um travamento real foi encontrado e corrigido durante os testes: a dica de
  progressão chamava o resumo completo, que chamava a dica de novo. Agora a
  proposta P8 lê só o nível de prontidão, sem recursão.
- Sintaxe de `app.js`, `app-plus.js` e `service-worker.js` conferida pelo
  `montar.py`; versões iguais nos lugares exigidos.
- **Não testado:** aparelho físico, Firebase real, publicação no site,
  notificação real do Android nesta versão e conversa com dados reais do
  Marcelo. Só o aparelho confirma layout final, toque e sensação da conversa
  no Moto Edge 60 Fusion.

## Como testar no aparelho

1. Publique o ZIP completo da RC 35.2 e abra pelo atalho instalado.
2. Confira **“2027 RC 35.2”** no Perfil.
3. Na Home, confira o card de prontidão: motivos visíveis, “Carga da semana”
   e “Conversar sobre hoje” sem um cobrir o outro.
4. Toque em **Conversar sobre hoje**: ele deve abrir falando da prontidão de
   hoje, sem apagar conversa anterior. Toque de novo e confira que não
   duplica a mesma mensagem.
5. Pergunte “e se eu subir só no último?” e “explica a decisão”. Depois peça
   “resumo do treinador”.
6. Se treina em casa/halteres e aparecer o cartão de equipamentos em
   Treinos, desmarque o que não tem e só aceite remontar se estiver certo.
   Sem responder, o plano atual fica como está.
7. Confira Progresso → Mapa muscular: só Frente/Costas; na ficha do deltoide,
   anterior/lateral/posterior aparecem como leitura separada.
8. Não mexa nas regras do Firestore por esta versão.

Rollback: republicar o ZIP completo da RC 35.1. Campos novos são aditivos e
ignorados pela versão anterior; plano remontado por aceite de equipamentos ou
progressão continua sendo um plano válido, mas voltar a versão não desfaz
automaticamente uma troca que o aluno aceitou.
