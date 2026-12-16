# Auditoria de treinos — RC34

Pedido do Marcelo: “Melhoria nos treinos, tem vários sem contexto, verificar tabela de treino e
músculos trabalhados, se tem treinos repetitivos e etc.”

**Método (números reais, nada estimado à mão).** Harness Node descartável em `/tmp` que extrai e
executa o código real da RC33 — `MT32T`, `generatePlan`, `buildLiftExercises`, `liftQuantos`,
`liftSequencia`/`exPapel`, `EX_BANK`, `exPattern`/`forcaRank` (app.js), `EX_FICHAS`/`fichaExercicio`,
`MM_INFO`/`mmMusculosDe` já com o refinamento `MM_ENFASE` e `liftEscolheIndividual`
(fonte/app-plus/01-94-legado-extraido-rc28.1.js) — com stubs mínimos (`state` sem dor, perfil 30
anos, `window`). Não foi reimplementação da lógica. Simulação principal: **90 planos**
(2–6 dias × academia/halteres/casa × iniciante/intermediário/avançado × hipertrofia/força),
data fixada numa segunda-feira (14/12/2026) para a rotação semanal (`wkSeed`) ser determinística;
cobertura de seleção também medida em **4 semanas de rotação × 90 planos** e com **20 sementes de
conta** diferentes. Volume semanal por músculo = séries do principal ×1 + secundário ×0,5 via
`mmMusculosDe` (a mesma conta do mapa/`mmSeriesSemana`).

**Ressalva de leitura do volume:** `mmMusculosDe` marca alguns exercícios com **dois principais**
(ex.: remada = `costas` + `dorsal`; agachamento = `quadriceps` + `gluteos`), e os dois contam
série cheia. Isso infla glúteos/costas nos números abaixo. Por isso a auditoria mostra também as
**séries diretas por grupo** (sem dupla contagem), que são a medida honesta de prescrição.

---

## 1. A tabela real (EX_BANK: 123 exercícios, 10 grupos)

Disponibilidade = o que o gerador realmente pode escolher (academia: todos; halteres:
`equip` halteres/casa sem `improv`; casa: `equip` casa, improvisados entram).

| Grupo | Total | Academia | Halteres | Casa | Papéis (exPapel) |
|---|---:|---:|---:|---:|---|
| Peito | 16 | 16 | 9 | 5 | press 6 · inclinado 4 · crucifixo 4 · pullover 1 · fechado 1 |
| Costas | 16 | 16 | 5 | 5 | remada 8 · puxada 5 · pullover 1 · terra 1 · lombar 1 |
| Ombro | 14 | 14 | 7 | 4 | desenvolvimento 6 · lateral 4 · posterior 3 · frontal 1 |
| Bíceps | 12 | 12 | 5 | 4 | pico 5 · rosca 4 · martelo 2 · chin 1 |
| Tríceps | 12 | 12 | 5 | 4 | acima 4 · polia 4 · composto 4 |
| Pernas | 23 | 23 | 12 | 9 | agachar 7 · unilateral 5 · dobradica 3 · adutor 3 · quadriceps 2 · posterior 2 · explosao 1 |
| Glúteos | 10 | 10 | 7 | 6 | quadril 3 · abducao 3 · extensao 3 · agachar 1 |
| Panturrilha | 6 | 6 | 2 | 2 | em-pe 5 · sentada 1 |
| Trapézio | 3 | 3 | 1 | 1 | encolhimento 3 |
| Core | 11 | 11 | 10 | 9 | flexao 4 · estabilidade 3 · rotacao 3 · carregada 1 |

Sem IDs duplicados entre grupos. Calistenia (mesmo arquivo legado): **25 cadeias, 100 itens**,
todos com músculo/execução/erro cadastrados (0 sem contexto) — é o padrão de contexto que a
musculação não atinge (ver §2). A calistenia não foi simulada aqui; os achados são da musculação.

O gerador é bem estruturado no básico: sequência de papéis por grupo (principal primeiro,
isolador nunca abre), `usadosSemana` empurra exercício já usado para o fim, rotação semanal
dentro do papel, teto de séries/sessão (20/26/30) e de tempo, iniciante sem exercícios da lista
`LIFT_AVANCADO` (0 ocorrências nos 30 planos de iniciante) e **nenhum grupo grande nem músculo
principal repetido em dias consecutivos nos 90 planos** (dias padrão). Os problemas estão em
cobertura, equilíbrio e repetição onde o pool é pequeno — abaixo, por impacto.

## 2. “Sem contexto”: onde o Marcelo tem razão

Contexto de um exercício hoje = `sub` (ênfase exibida na Biblioteca/ficha), ficha de execução
(`EX_FICHAS` por padrão de nome + correções `MT_FICHA_FIXA`), e `enf`/`mov` do `MM_ENFASE`
(exibidos na ficha como “Ênfase”/“Movimento”). Medido nos 123:

| Falha de contexto | N | Detalhe |
|---|---:|---|
| `sub` genérico (= nome do grupo, sem ênfase) | **20/123 (16%)** | Tríceps 5 (ex.: Mergulho no Banco, Flexão Fechada), Ombro 3, Bíceps 3, Trapézio 3/3, Peito 2, Panturrilha 2, Costas 1, Glúteos 1 |
| Sem `enf` (ficha sem linha “Ênfase”) | **44/123 (36%)** | Pernas 12, Bíceps 9, Tríceps 8, Core 5, Ombro 3, Trapézio 3, Peito 2, Costas 1, Glúteos 1 |
| Sem `mov` (ficha sem linha “Movimento”) | **9/123** | Flexão de Braço, Flexão Arqueiro, Superman, Elevação Y, Face Pull, Elevação Posterior Curvado, Supino Pegada Fechada, Mergulho nas Paralelas, Cadeira contra parede |
| Ficha de execução genérica | **1/123** | Só a **Cadeira Adutora** cai no texto genérico (“ajuste o equipamento…”). Superman/Elevação Y/posterior curvado/cadeira contra parede já têm ficha fixa própria |
| Sem músculo principal no mapa | 0/123 | `mmMusculosDe` sempre devolve principal |
| Principal difuso (≥3) | 1/123 | Levantamento Terra (lombar+glúteos+posteriores — correto para o exercício) |
| `exPattern` = “outro” | 11/123 | Todos os de Core (o padrão de movimento não classifica core; afeta só ordenações secundárias) |
| `sub` idêntico repetido no grupo | 19 textos | “Quadríceps / Glúteos” ×8, “Peito Superior” ×5, “Tríceps” ×5, “Costas Média” ×4… o `sub` não distingue os exercícios entre si |

Inconsistências pontuais de classificação (afetam mapa, contagem de séries e a substituição do
item 2 da RC34, que usa “mesmo músculo”):

- **Cadeira Abdutora** (grupo Pernas) tem papel `adutor` (a regex casa `abdutora` no papel
  adutor) mas principal `gluteos` — papel e músculo contam histórias opostas.
- **Elevação Y** tem papel `posterior`, mas principais `deltoide`+`trapezio` (pelo `sub`
  “Trapézio Inferior”); na prática é ela, e não o Face Pull, quem ocupa o slot “posterior” do
  ombro nos planos simulados (Face Pull: 0 seleções em 4 semanas × 90 planos com a semente fixa).
- **Deltoide é um músculo só** no `MM_INFO` (anterior/lateral/posterior não existem como
  músculos). O plano de ombro é desenvolvimento + lateral + “posterior”, mas o deltoide anterior
  também recebe o secundário de todos os supinos — e nada no app consegue mostrar esse
  desequilíbrio (relaciona com o item 1b da RC34).
- **Oblíquos, serrátil, lombar e tibial têm volume 0 em 90/90 planos** (nem principal nem
  secundário). Adutores nunca são principal (só secundário 0,5 do agachamento/leg press).

## 3. Repetição: o problema é halteres/casa e os papéis fora da sequência

**Mesmo exercício repetido na semana** (planos com ≥1 repetição, de 6 por célula):

| Dias | Academia | Halteres | Casa |
|---:|---:|---:|---:|
| 2 | 0/6 | **6/6** | **6/6** |
| 3 | 0/6 | **6/6** (média 2,7 repetições) | **6/6** (1,7) |
| 4 | 0/6 | 0/6 | 0/6 |
| 5 | 2/6 | **6/6** | **6/6** |
| 6 | 2/6 | **6/6** (3,7) | **6/6** (2,7) |

Causa: pool do papel com 1 opção “com carga” — Peito halteres: `press`/`inclinado` só têm o
supino com halteres (flexão é excluída pelo filtro peso-corporal); Pernas halteres: `agachar`
só o Goblet; casa: `inclinado` só a Flexão Inclinada e `agachar` só o Agachamento Livre. No 2º
dia do grupo, `usadosSemana` não tem para onde fugir e repete o mesmo exercício (ex.: 6 dias
halteres intermediário repete Supino Reto c/ Halteres, Supino Inclinado c/ Halteres, uma remada
e o Goblet — nas 4 semanas de rotação, sem exceção). Academia quase não repete (só panturrilha
sentada no upper/lower e 5–6 dias em alguns níveis).

**Exercícios que o gerador nunca escolhe:** 69–73 dos 123 aparecem numa semana; união de
4 semanas × 90 planos = **89/123**; com 20 sementes de conta = 99/123. **34 nunca são gerados**
na janela de 4 semanas, porque a sequência de papéis (`liftSequencia`) não chega neles com o
`need` atual (`liftQuantos`): Core `rotacao` (0 de 720 exercícios de core gerados — **oblíquos
nunca treinam**; prioridade em Core também não muda, `liftQuantos` ignora prioridade para Core),
Pernas `posterior`/flexora (0 de 1.344), `quadriceps`/extensora (0; só entra com prioridade em
Pernas), `adutor` e `explosao` (0), Costas `terra` (0 — na força o `need` cai 1 e a sequência
para em puxada+remada; terra só entra com prioridade em Costas + força), `lombar`/Superman,
Peito `pullover`, Ombro `frontal`, Bíceps `chin` e quase todos os `pico` (Scott/Spider/
Concentrada), Tríceps `composto` de academia (Supino Pegada Fechada, Mergulho nas Paralelas).
Ou seja: ~1/4 do catálogo é só Biblioteca/troca manual, e três estímulos (rotação de core,
flexão de joelho isolada, adução) simplesmente não existem no plano gerado.

**Repetição de estímulo** (mesmo grupo/papel >1× na semana) é em geral intencional e boa
(2º dia do grupo grande em 3/6 dias), mas com dois excessos: em **casa, Ombro vira 2×
desenvolvimento** (Pike Elevada + Pike Push-up) porque não há papel `posterior` em casa — o
ombro posterior some e o empurrar vertical dobra; e Panturrilha em halteres/casa vira **2×
em-pe** (não há `sentada` fora da academia), com o sóleo nunca isolado.

**Variação entre semanas:** posições que mudam de uma semana para outra: 4 dias academia
intermediário 29/72 (40%), 6 dias academia avançado 39/87 (45%), mas **3 dias casa iniciante
9/42 (21%) e 5 dias halteres avançado força 6/63 (10%)** — onde o pool é pequeno, a “variação
semanal” quase não varia (e o líder do grupo, que a variação de semana preserva de propósito,
nunca gira até o bloco de 4 semanas).

## 4. Equilíbrio e volume (intermediário, hipertrofia, academia — padrão mais provável)

Séries diretas por grupo/semana e volume por músculo (principal + 0,5×secundário):

| Dias | Séries diretas (maiores) | Empurrar:puxar* | Quadríceps:posteriores | Destaque |
|---:|---|---:|---:|---|
| 2 | Pernas 12 · Peito 8 · Costas 8 · Ombro 6 | 1,42 (média dos 18) | 1,40 | Sessão de 9 ex./26 séries/73 min (avançado: 30 séries, 81–88 min, acessórios cortados a 2 séries) |
| 3 | Pernas 19 · Peito 16 · Costas 16 | 1,38 | 1,22 | Peito/dorsal 16 séries em 3 dias — mais que nos 4 dias |
| 4 | Peito 12 · Costas 12 · Pernas 12 · Ombro 12 · Core 12 | **1,47** | 0,90 | Pernas 1×/semana: quadríceps 8, posteriores 6 vs deltoide 20, tríceps 16 |
| 5 | Pernas 20 · Glúteos 12 · Peito 12 | 1,47 | 0,89 | Glúteos volume 24 (com dupla contagem) vs quadríceps 12 |
| 6 | Peito 20 · Costas 20 · Pernas 20 | 1,28 | 0,89 | Deltoide 24, tríceps 20, glúteos 24 vs bíceps 16, posteriores 12 |

\* Empurrar = peito+deltoide+tríceps; puxar = dorsal+costas+bíceps, no volume com 0,5.
Nos 90 planos, empurrar:puxar varia **1,17–1,70 e nunca fica ≤1,1**: o plano sempre empurra
mais do que puxa (ombro tem dia próprio + secundário do peito; trapézio/lombar não entram na
conta do puxar e mesmo assim não fecha). Quadríceps:posteriores varia 0,67–1,54; o extremo
ruim é o **3 dias clássico** (sem folga): 2,0, com panturrilha e trapézio em zero. Nos splits
alternativos (upper/lower 4d, UL+PPL 5d) o quadro melhora pouco (1,35/1,50) e aparece repetição
da Panturrilha Sentada.

Outros desequilíbrios medidos:

- **4 dias clássico é o plano mais torto**: membros inferiores 1×/semana (quadríceps 8,
  posteriores 6, glúteos 12 com dupla contagem) contra deltoide 20 e tríceps 16; core 12 séries
  diretas (2 dias × 2 exercícios) — mais core que posterior de coxa.
- **Glúteos sobem demais em 5–6 dias** (volume 24–26,5) porque somam dia próprio + principal
  de todo agachamento/afundo; quadríceps fica em 12–14 e posteriores em 12–12,5.
- **Iniciante em 5–6 dias** recebe sessões de 31–37 min/10–11 séries e quadríceps 6/semana:
  frequência alta com volume de perna baixo (peito 12 em 6 dias). Não é perigoso, mas é
  ineficiente e “parece pouco treino” — risco de o aluno achar o plano fraco.
- **2 dias avançado/intermediário** bate no teto (26/30 séries) e o corte tira séries dos
  acessórios até 2 (ex.: Stiff 2× ao lado de Leg Press 5×): a sessão fica longa (73–88 min) e
  desproporcional dentro do próprio dia.
- **Força não usa o terra** (ver §3) e mantém isoladores com 4–5 séries (elevação lateral,
  rosca martelo 5× no avançado 6 dias): o `need` menor da força corta exercício, não série de
  acessório.
- **Casa pressupõe barra fixa e mesa/banco**: Barra Fixa/Pegada Neutra e Remada Invertida são o
  pool inteiro de puxada/remada em casa e halteres (Barra Fixa aparece em 75 dos 90 planos;
  em halteres, 4–5 exercícios do plano não usam halter nenhum). Quem treina em casa sem barra
  recebe um plano que não consegue fazer — o `equip:'casa'` não distingue “sem equipamento” de
  “com barra”. (O cadastro personalizado/`equipList` resolve, mas não é o caminho padrão.)
- **Mesma prescrição em casa e academia** (4×8–12 em flexão/agachamento peso corporal, sem
  progressão de variação): contexto de progressão só existe na calistenia.

O que está bom e não deve ser mexido: ordem por papel, nenhum isolador abrindo treino, nenhum
grupo grande em dias seguidos, tetos de sessão funcionando (duração máxima gerada 90 min, só no
3 dias avançado), iniciante protegido de exercício avançado, e academia com repetição quase zero.

## 5. Propostas (camada nova `fonte/app-plus/999999-rc34-*.js`, sem editar app.js)

Regra para todas: **plano de aluno existente não muda silenciosamente.** Correção de geração só
entra em plano novo ou por aceite do aluno (mesmo padrão da proposta de volume do MT32T); para
isso a camada grava uma flag no `setup` (ex.: `setup.rc34Treino=true`) ao criar/aceitar, e os
wrappers só agem com a flag — `regenLiftExercises`/variação semanal de quem não aceitou segue
idêntica à RC33.

### Recomendadas já na RC34 (máx. 3, seguras e testáveis)

**P1 — Contexto completo de exibição (resolve o “vários sem contexto”).**
Embrulhar `fichaExercicio` e `mmMusculosDe` (padrão já usado no legado): ficha própria para a
Cadeira Adutora; tabela de `enf`/`mov` para os 44 sem ênfase e 9 sem movimento; `sub` de
exibição enriquecido para os 20 genéricos (ex.: Mergulho no Banco → “Tríceps (peso do corpo)”)
sem alterar o `sub` gravado no plano. Opcional no mesmo pacote: corrigir o papel da Cadeira
Abdutora via wrapper de `exPapel` (`abdutora` ≠ `adutor`).
*Muda:* só texto/classificação exibida e contagem do mapa. *Risco:* baixo; não toca geração,
histórico nem IDs. *Teste:* varredura dos 123 exercícios assertando ficha não-genérica,
`enf`/`mov` presentes e principal não-vazio; regressão de `mmSeriesSemana` com histórico fictício.

**P2 — Anti-repetição + rodízio dos estímulos que nunca entram (só plano novo/aceite).**
Embrulhar `buildLiftExercises`: (a) se um exercício do dia já está em `opts.usadosSemana` e
existe alternativa de papel vizinho do mesmo grupo/equipamento não usada (peito `press`→
`fechado`/`crucifixo`, pernas `agachar`→`unilateral`/`adutor`(sumô), costas `remada`→`pullover`/
`lombar`), trocar mantendo séries/reps; (b) rodízio por paridade de semana: 2º exercício de
Core alterna `flexao`↔`rotacao` (oblíquos entram), 3º de Pernas alterna `unilateral`↔
`posterior`/`quadriceps` (flexora/extensora entram) — mesmo nº de exercícios e séries.
*Muda:* halteres/casa 2/3/5/6 dias param de repetir o mesmo exercício; três estímulos zerados
passam a existir. *Risco:* médio-baixo; contido pela flag/aceite e por manter volume. Atenção:
`buildLiftExercises` também é chamado pela variação semanal — sem a flag, não agir.
*Teste:* repetir a matriz de 90 planos × 4 semanas no harness: repetição halteres/casa → 0 ou
só onde não há alternativa; `rotacao`/`posterior` >0; séries/semana e duração inalteradas;
plano sem flag byte a byte igual ao da RC33.

**P3 — Diagnóstico de equilíbrio com proposta aceita (não troca sozinha).**
Camada calcula, do plano atual, empurrar:puxar, quadríceps:posteriores e músculos em zero
(oblíquos/serrátil/lombar/adutores como principal) e, se fora da faixa, propõe um ajuste
concreto e reversível (ex.: “trocar 1 exercício de ombro por remada/face pull”, “2º dia de
pernas no lugar de core”), no mesmo fluxo aceitar/recusar/cooldown da proposta de volume.
*Muda:* nada sem aceite; ataca o desequilíbrio 1,17–1,70 sem reescrever o gerador.
*Risco:* baixo (UI + proposta). *Teste:* planos sintéticos tortos geram proposta; equilibrados
não; recusa silencia por 14 dias; aceite aplica só o item proposto e é desfazível.

### Fila seguinte (não nesta RC, ou só se sobrar fôlego)

- **P4 — Terra na força:** com flag, sequência de Costas na força vira puxada+terra (ou
  `need`+1 só nesse caso). Risco: lombar em dia de pernas vizinho — testar dias consecutivos.
- **P5 — Casa sem barra:** perguntar “tem barra fixa?” no setup e, sem barra, pool de costas
  cai para remada com toalha/mochila + superman (e o plano avisa a limitação). Risco: pool
  pequeno → combinar com P2. Sem isso, “casa” continua pressupondo equipamento.
- **P6 — Deltoide em 3 partes no `mmMusculosDe`** (anterior/lateral/posterior como chaves
  novas, mantendo `deltoide` como soma para compatibilidade): destrava o item 1b do mapa e a
  leitura do desequilíbrio de ombro. Risco: médio (mapa, PDF, séries) — exige migração de
  leitura, não de dados.
- **P7 — Rebalancear o 4 dias clássico e o 2 dias avançado** (2ª exposição leve de pernas;
  teto de séries por exercício acessório em vez de corte até 2): mexe em divisão/volume —
  só como opção nova de divisão ou aceite, nunca como troca do padrão de quem já treina.
- **P8 — Progressão em casa** (variação mais difícil ao fechar o topo da faixa, reaproveitando
  as cadeias da calistenia): maior, fica para RC própria.

## 6. Resumo para decisão

1. O gerador é sólido em academia; o “repetitivo” que o Marcelo percebe é real e concentrado:
   **halteres/casa repetem exercício em 100% dos planos de 2/3/5/6 dias**, e **34/123
   exercícios nunca são gerados** (oblíquos, flexora, extensora, terra, pullover de peito…).
2. “Sem contexto” também é real, mas é de exibição, não de estrutura: 20 `sub` genéricos,
   44 sem ênfase, 9 sem padrão de movimento, 1 ficha genérica — tudo corrigível em camada de
   exibição sem tocar no plano de ninguém (P1).
3. Todo plano gerado empurra mais do que puxa (1,17–1,70) e o 4 dias clássico subdosa pernas;
   corrigir isso sem quebrar quem já treina pede proposta com aceite (P3), não troca silenciosa.
