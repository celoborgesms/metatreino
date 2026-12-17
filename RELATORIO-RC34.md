# MetaTreino RC34 — relatório de entrega

Sobre o ZIP da RC33 enviado pelo Marcelo. Versão do app e do service worker
subiram juntas para **2027 RC 34** (`2027-rc.34`) pelo `fonte/montar.py --versao 34`.
`conheca/` e `firestore.rules` **intocados** (conferido por comparação de árvore:
235 arquivos na RC33 → 256 na RC34, nenhum removido; alterados só `index.html`
(CSS no fim do head), `app-plus.js` (gerado pelo montar.py) e as linhas de versão
em `app.js`, `service-worker.js` e `00-base-utilitarios-ganchos.js`).

## O que já existia × o que mudou (auditoria antes de codar)

Já existia: mapa frente/costas com chips e ficha, modo Recuperação e cor por
intensidade; prontidão com regra transparente; 4 personas com redação por cima;
vídeo do admin vencendo e botão de busca manual sem redirecionar sozinho; troca
manual de exercício; gerador com divisões, papéis por grupo e tetos.
Não existia: rotação 360°/vista lateral; bloqueio de músculo não treinado (o
comentário citado perto da linha 19682 não está na RC33 — chips só listavam
treinados, mas o corpo inteiro respondia ao toque); registro de exercício
pulado/incompleto com motivo (`state.skips` é só treino inteiro); padrão de
falhas/proposta; busca no painel de vídeos; vídeo automático; config de chave
YouTube. Deltoide era peça só.

## Item 1 — Mapa muscular 360° (`999999-rc34-a-mapa.js`)

- Arrastar gira continuamente frente → lado → costas → lado → frente, com
  botões ‹ › (45° por toque), rótulo “Frente/Lado/Costas · N°” e inércia suave
  ao soltar. Três camadas SVG (frente/lado/costas) com opacidade e largura
  aparente por ângulo; a camada visível recebe o toque em qualquer ângulo.
  `mmVista('frente'|'costas')` continua funcionando (gira até lá). Chip de
  músculo das costas com o corpo de frente gira até ele (e o contrário).
- Vista lateral própria, com placas tocáveis (trapézio, dorsal, lombar, glúteo,
  posterior, panturrilha, peito, serrátil, abdômen, oblíquos, adutores,
  quadríceps, tibial, tríceps, bíceps, antebraço, deltoide). Gradientes com
  sombreamento em todas as placas; na semana, intensidade por séries;
  Recuperação reaplica as cores da RC29.
- Deltoide dividido em subzonas tocáveis anterior/lateral/posterior; a ficha
  ganha a seção “Parte tocada” explicando a cabeça.
- **“Treino de hoje” e “Últimos 7 dias”: músculo não treinado fica bloqueado**
  (cinza, opaco, `pointer-events:none` + trava em `mmSel`/`mmToque`), com
  legenda “não treinado (bloqueado)”.
- **“Deixou de treinar”**: músculo com exercício pulado/incompleto no período
  ganha contorno âmbar tracejado, legenda e chip ⚠; continua tocável (exceção
  do bloqueio) e a ficha lista quais exercícios ficaram de fora, com
  pulado/incompleto, séries e motivo/data.
- Prints: `rc34-mapa-frente.png`, `rc34-mapa-lado.png`, `rc34-mapa-costas.png`,
  `rc34-mapa-deixou.png`.

## Item 2 — Falhas e substituição (`999999-rc34-b-falhas.js`)

- Não existia registro por exercício; criado: `state.exFalhas` (até 200,
  mesmo exercício/dia/tipo atualiza sem duplicar), salvo com o estado da conta.
  Botão **Pular** em cada cartão do treino; motivo em um toque (dor, sem
  equipamento, difícil demais, sem tempo, não gosto, outro). Ao salvar o
  treino, exercício com séries abaixo do planejado entra como **incompleto**
  (zero séries = pulado), sem duplicar registro do dia. Selo “pulado hoje”.
- Padrão: 2+ falhas no mesmo exercício ou 2+ com o mesmo motivo em 60 dias →
  proposta de troca por exercício do **mesmo grupo/músculo e equipamento
  compatível** da biblioteca (até 3 opções), em modal e em cartão no topo do
  treino. **Nunca troca sozinho**; recusar silencia o par por 30 dias.
- Dor → alternativa guiada/mais segura no topo da lista e texto que nunca diz
  “tente de novo” (com orientação de procurar profissional se persistir).
  Difícil → guiado/assistido; sem equipamento → opções de casa; sem tempo →
  composto; não gosto → padrão de movimento diferente.
- Pós-troca: `state.exTrocas` acompanha se o aluno completou o novo exercício
  (**adaptou**, com aviso) ou falhou nele (**falhou de novo** → nova proposta
  excluindo o que já falhou).

## Item 3 — Card “Prontidão de hoje” (`999999-rc34-c-prontidao-personas.js` + CSS)

Layout refeito em **grid, sem `position:absolute`**, `min-width:0` em tudo,
quebra de linha correta e fontes em **rem** (acompanha a fonte ampliada do
sistema). Selo de nível (Boa/Manter cargas/Pegue leve) ao lado do título; em
320px o selo desce para a linha de baixo em vez de apertar o título. Cálculo,
textos, motivos e a nota “não é avaliação médica” inalterados; botão
“Conversar” (RC33) e “Carga da semana” (RC27) preservados.
Prints antes/depois em 360px com fonte ampliada (125%):
`previa-rc34-prontidao-antes.png` / `previa-rc34-prontidao-depois.png`.
Honestidade: no Chromium headless o layout antigo não reproduziu a sobreposição
relatada no aparelho; o novo é correto por construção (grid + rem) e foi
conferido sem transbordo em 320/360/412px, claro e escuro.

## Item 4 — Personalidade do Meta Assistente (mesmo arquivo do item 3)

Cada persona ganhou **voz própria** (antes a troca só reescrevia por cima e o
parceiro era o texto original): vocabulário, tamanho de frase, emoji, nível de
cobrança, abertura e fechamento próprios, com **banco de variações por
categoria** (progresso, carga, cansaço, falta, treino de hoje, geral) —
parceiro acolhedor com incentivo; direto seco, sem emoji/enfeite, cobrando
execução e registro; calmo sem exclamação e sem culpa; analítico abrindo pela
leitura dos registros e fechando com conclusão/critério (com linha “Base:”
quando há dado). **Números, cargas e dados nunca mudam** (aberturas/fechos não
contêm dígitos); frases de segurança (dor, médico, diagnóstico) passam
intactas; botões/inputs/onclick preservados. Exemplos da tela de escolha
atualizados para a voz real. Teste obrigatório incluído: mesma resposta nas 4
personas gera 4 textos claramente diferentes com números idênticos.

## Item 5 — Vídeos automáticos (`999999-rc34-d-videos-adm.js`)

- Exercício sem vídeo do admin: ao abrir a ficha, busca automática com a
  **YouTube Data API v3** (`search.list`, `videoEmbeddable=true`,
  `videoSyndicated=true`, `relevanceLanguage=pt`, consulta
  “<exercício> como fazer execução”). Pontuação: título contendo o nome
  (mandatório na prática), **duração entre 20 s e 6 min** (fora disso elimina),
  inscritos do canal e visualizações desempatando (log). Duração/inscritos via
  `videos.list`/`channels.list` (1 unidade cada).
- Escolhido é salvo em **`videosAutomaticos/{id}` marcado `automatico:true`**
  (videoId, título, canal, inscritos, duração, pontos) para nunca buscar de
  novo; **vídeo do admin sempre vence** o automático em qualquer aparelho.
- Cota: cada `search.list` custa 100 das 10 mil unidades/dia; **limite de 40
  buscas/dia por aparelho**, fila sequencial (uma por vez), busca só ao abrir a
  ficha. Sem chave, sem cota ou sem vídeo bom → fica o aviso discreto com o
  botão de busca manual atual. **Nunca redireciona sozinho para fora do app.**
- Variações só se a primeira consulta não render vídeo bom: sem equipamento no
  nome e nome em inglês dos termos comuns (supino→bench press etc.), no máximo
  3 consultas.
- **Chave da API: nenhuma no código.** Fica em `config/youtube` no Firestore
  (leitura p/ logados, escrita só admin pelas regras atuais de `config`),
  cadastrada pelo painel de vídeos. Passo a passo para criar a chave restrita
  por referrer (`metatreino.app/*`) e restrita à YouTube Data API v3 em
  **`YOUTUBE-API-RC34.md`**. Sem chave, o recurso fica desligado e nada quebra.
- A coleção `videosAutomaticos` precisa da regra separada em
  **`firestore-regras-rc34-videos.rules`** (entregue à parte, **não
  publicada**). Enquanto ela não for publicada, o automático fica em cache no
  aparelho de quem buscou; aprovar no painel (item 6) o torna oficial mesmo assim.

## Item 6 — Painel adm: busca por nome (mesmo arquivo do item 5)

Campo de busca por nome (**sem acento, sem diferenciar maiúscula, tempo
real**), contador de resultados (“16 exercícios”) e filtro **“Sem vídeo”**,
funcionando também nas linhas de Calistenia (wrapper) e da rotina de trabalho;
cabeçalho de grupo sem resultado some. Automáticos aparecem com selo
**automático**, título e canal, com **Aprovar** (vira vídeo oficial em
`videosExercicios`), **Remover automático** (não volta sozinho) e **trocar**
colando o link próprio (admin sempre vence). Campo para salvar a chave da API
com status (configurada/limite ou desligado).

## Item 7 — Melhoria nos treinos (`999999-rc34-e-treinos.js` + `AUDITORIA-TREINOS-RC34.md`)

Auditoria com o código real da RC33: **90 planos simulados** (2–6 dias ×
academia/halteres/casa × 3 níveis × hipertrofia/força), cobertura em 4 semanas
de rotação. Achados principais: halteres/casa repetem o mesmo exercício na
semana em 100% dos planos de 2/3/5/6 dias; **34/123 exercícios nunca são
gerados** (rotação de core → oblíquos com volume 0 em 90/90 planos, flexora,
extensora, terra na força…); “sem contexto” é de exibição (20 `sub` genéricos,
44 sem ênfase, 9 sem movimento, 1 ficha genérica — Cadeira Adutora); todo plano
empurra mais do que puxa (1,17–1,70). Implementado, sem mudar plano de quem já
treina silenciosamente:

- **P1 Contexto completo**: ênfase/movimento para todos os exercícios na ficha
  (seção “Contexto no treino” com movimento, ênfase e papel no dia), `sub` de
  exibição enriquecido na Biblioteca (ex.: Mergulho no Banco → “Tríceps (peso
  do corpo)”), ficha própria da Cadeira Adutora e papel da Cadeira Abdutora
  corrigido (abdução ≠ adução). Só exibição/classificação.
- **P2 Anti-repetição + rodízio** (só plano novo/regenerado pelo aluno ou
  aceite da proposta — flag `setup.rc34Treino`): exercício já usado na semana
  (ou duplicado no dia) troca por papel vizinho do mesmo grupo/equipamento,
  preservando séries/reps/descanso; em semanas alternadas o 2º core vira
  **rotação** (oblíquos entram) e o 3º de pernas vira **flexora/extensora**.
  Conferido no navegador: plano novo de 3 dias halteres sem repetir exercício
  na semana. (A primeira versão da troca duplicava o crucifixo no mesmo dia —
  pego no teste de navegador e corrigido, com teste de lógica cobrindo.)
- **P3 Diagnóstico de equilíbrio com proposta**: calcula empurrar:puxar,
  quadríceps:posteriores e músculos zerados do plano atual; fora da faixa
  (≥1,40 empurrar:puxar, ≥1,70 quadríceps:posteriores ou oblíquos zerados),
  propõe **uma troca concreta** em cartão no topo do treino, com o porquê em
  números. Aceitar aplica só aquela troca (e liga o P2); recusar silencia por
  14 dias.
- Fila seguinte registrada na auditoria (não nesta RC): terra na força como
  opção, “casa sem barra fixa”, deltoide em 3 partes no mapa/contagem,
  rebalancear 4 dias clássico/2 dias avançado só por aceite, progressão em casa.

## Arquivos

Novos: `fonte/app-plus/999999-rc34-a-mapa.js`, `-b-falhas.js`,
`-c-prontidao-personas.js`, `-d-videos-adm.js`, `-e-treinos.js` (só arquivo
novo numerado no fim, como pedido; `app-plus.js` nunca editado à mão);
CSS RC34 no fim do `index.html`; testes `testes/rc34-*.test.js` (5) e
`testes/rc34.py`; `YOUTUBE-API-RC34.md`; `firestore-regras-rc34-videos.rules`;
`AUDITORIA-TREINOS-RC34.md`; prints `previa-rc34-prontidao-*.png` e
`rc34-mapa-*.png`; este relatório.

## Testes (por camada, honestamente)

- **Lógica (Node)**: RC34 mapa 27/0, falhas 20/0, prontidão/personas 36/0,
  vídeos/adm 29/0, treinos 29/0 — **141 verificações novas, 0 falhas**.
  Regressões de lógica: RC33 21/0, RC32 treino 19/0, Vetor 21/0, vibração
  24/0, RC31 núcleo 17/0.
- **Navegador Chromium headless + Firebase simulado** (`testes/rc34.py`):
  **29 ok / 0 falhas** — prontidão em grid sem transbordo em 320/360/412px;
  mapa 3 camadas, giro frente/lado/costas com camada tocável, bloqueado não
  seleciona, deixou de treinar com contorno/chip/legenda e ficha listando o
  exercício; botão Pular, motivos, falha salva com motivo, padrão 2+ gerando
  proposta; 4 personas diferentes com números intactos; ficha da adutora com
  contexto e botão manual sem chave; painel adm com busca sem acento, filtro,
  contador e campo da chave; diagnóstico do plano, plano novo halteres sem
  repetição, biblioteca com sub enriquecido; temas claro/escuro sem
  transbordo; zero erros de página. Renders inspecionados visualmente (mapa
  frente/lado/costas/explorar, prontidão antes/depois, proposta de troca,
  painel adm) — duas correções vieram da inspeção: vista lateral estreita
  demais (alargada) e setas sem glifo (trocadas por ‹ ›).
- **Regressão RC33 no navegador** (`testes/rc33.py` sobre a RC34): 30 ok /
  4 falhas, as 4 na mesma expectativa antiga (“só o selecionado fica colorido
  no Explorar”): na RC34 todos os músculos têm gradiente base cinza e o
  selecionado fica laranja — mudança visual intencional do item 1b, conferida
  no print; não é quebra de seleção (selecionar peito/bíceps/abdômen/quadríceps
  troca limpo, sem flash).
- **Não testado**: aparelho físico (Moto Edge 60 Fusion/Xiaomi — arrasto do
  mapa, vibração e fonte ampliada do sistema só se confirmam lá), Firebase real
  (regras novas não publicadas; escrita em `videosAutomaticos`/`config/youtube`
  não exercitada contra o Firestore de verdade) e YouTube Data API real
  (nenhuma chave foi criada/usada; pontuação/cota testadas com respostas
  simuladas). Emulador de regras não rodado para a regra nova.

## O que o Marcelo precisa fazer manualmente

1. **Publicar o ZIP inteiro** (todos os arquivos, incluindo `img/`, `conheca/`
   e os prints/docs novos) e conferir **“2027 RC 34”** no Perfil.
2. **Testar no aparelho** (1–2 min): mapa arrastando 360° e tocando músculo
   treinado/bloqueado/deixado de treinar; card de prontidão com a fonte do
   sistema ampliada; botão Pular num exercício; personas no Meta Assistente.
   Vibração continua dependendo dessa conferência (não foi mexida nesta RC).
3. **Vídeos automáticos (opcional, para ligar)**: criar a chave seguindo
   `YOUTUBE-API-RC34.md` (restrita por referrer + só YouTube Data API v3),
   colar no painel Painel → Vídeos dos exercícios → Salvar chave; e publicar o
   bloco de `firestore-regras-rc34-videos.rules` dentro das regras atuais no
   Console do Firebase. Sem isso, fica a busca manual de sempre. Depois,
   revisar os selos “automático” no painel e aprovar/remover os que quiser.
4. Nada a fazer no Firestore para os itens 1–4 e 7 (estado novo é aditivo:
   `exFalhas`, `exTrocas`, `exPropostasRecusadas`, `rc34EquilibrioAte`,
   `setup.rc34Treino`; contas antigas leem sem reset).
