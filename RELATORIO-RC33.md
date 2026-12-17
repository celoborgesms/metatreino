# MetaTreino 2027 RC 33 — correções do Marcelo

A partir da RC32.2 publicada (ZIP de 230 arquivos; 245 entradas contando pastas).
Pedido literal (2026-12-15): tirar a opção de ouvir voz; espaçamento inferior
grande; personagem ora aparece ora não na conversa; prontidão duplicada na
Home; "Tudo" e "Padrão" iguais na personalização; vibração sem pegar mesmo
fazendo de tudo; mapa muscular com flash de outras cores ao clicar; nome
voltar para **Meta Assistente**; símbolo do boné virar a letra **M**; polimento
visual e ideias boas bem-vindas.

## O que foi encontrado (causa, com evidência) e o que mudou

### 1. Voz removida
Causa: TTS em dois lugares — botão "Ouvir" injetado em cada resposta
(`99999-rc32-b-vetor.js`) e configuração "Voz do Vetor" masculina/feminina
(`99999-rc322-personagem.js`). A voz real depende das vozes do aparelho e no
Moto do Marcelo continuava feminina/robótica.
Mudança: código e UI de voz removidos na fonte. Grep final:
`speechSynthesis|SpeechSynthesisUtterance` = **zero** no app e na conheca.
A preferência antiga `mt_vetor_voz_genero`, se existir no aparelho, é só
ignorada (nada quebra). O botão "▶ Ouvir" da prévia do som do cronômetro
virou "Testar som" para não confundir (é o som do descanso, não voz).

### 2. Espaçamento inferior
Causa medida no render (390×844, tema laranja): reserva empilhada de **186px**
depois do último cartão — `::after` de 56px para o botão do assistente
(`9994-rc251`) + gap de 14px + padding do wrap (20px) + padding do body
(96px). Vazio visível até a barra inferior: **108px**.
Mudança: reserva de 56px removida; body 96→80px; wrap 20→14px. Vazio medido
depois: **Home 16px, Treinos 20px, Progresso 28px** (Perfil com conteúdo
curto não rola — não é reserva). O botão flutuante pode sobrepor o cartão,
como o Marcelo aceitou; o CTA principal continua alcançável rolando até o fim.

### 3. Personagem consistente no chat
Causa: três sistemas brigando — avatar era a letra "M" trocada para "V" por
pós-processamento (cabeçalho e lateral da bolha), e a RC32.2 injetava a foto
do personagem **dentro** da bolha. Resultado da captura dele: V num lugar,
personagem noutro, duplicado.
Mudança: `maAvatar` (app.js) agora é sempre a imagem do personagem; a injeção
dentro da bolha foi removida; o uniforme continua acompanhando o tema no
cabeçalho, nas bolhas, no botão flutuante e nos cartões de lembrete.

### 4. Home sem duplicação
O cartão do assistente no fim da Home (`#rc32-vetor-card`) repetia a prontidão
do topo e foi removido, junto com o cartão antigo da RC31 que já estava
oculto por CSS. Sem buraco no lugar. O acesso continua pelo botão flutuante
e por um botão novo e distinto, "Conversar com o Meta Assistente", dentro do
próprio cartão de prontidão.

### 5. Personalização: Padrão × Tudo × Personalizado
Causa: no Premium, "Tudo" gravava `ocultos=[]` e "Voltar ao padrão" gravava
`ocultos=[]` + ordem nula — visualmente a mesma coisa. No Básico, "Padrão"
escondia água/frase/plano (água nem existe mais como bloco) e a Home enxuta
da RC32 escondia o resto por cima dos presets.
Mudança (`99999-rc33-correcoes.js`): **Padrão** = enxuto de verdade (esconde
frase, plano, sugestão, calistenia, acesso, ajuste e evolução; mantém
prontidão, treino de hoje, semana, seus treinos e desafio); **Tudo** = todos
os cartões visíveis (e desliga a Home enxuta por cima); mexer num bloco ou na
ordem vira **Personalizado**. O estado (`state.inicioPreset`) persiste na
conta e sobrevive a recarregar — testado pelos botões reais, incluindo
conferir na Home que os blocos somem e voltam. Estados antigos
(`inicioBasico: padrao/essencial/completo`) são lidos e convertidos na
leitura, sem migração destrutiva.

### 6. Vibração (sem promessa — ler as limitações)
Auditoria: além do que a RC32 já tinha corrigido, restava uma trava real —
`restVibrarLigado` era embrulhado por `mtVibOferecer()`: responder "Não
senti" no teste desligava **toda** a vibração por 30 dias, gravava o
interruptor como desligado e o interruptor do Perfil voltava sozinho ao
tentar religar. Para quem testou no silencioso e não sentiu, era uma
armadilha: "fiz de tudo e continua sem pegar" é compatível com isso (não é
causa provada no aparelho dele — pode haver também o sistema segurando).
Mudanças:
- Quem governa é o interruptor (`mt_descanso_vibrar`), sempre. O resultado
  do teste vira só diagnóstico; "não senti" não desliga nada.
- Teste síncrono no toque, padrão forte (500/150/500/150/700ms), com o
  retorno visível: navegador aceitou/recusou + "sentiu?".
- Pulso curto de confirmação no toque que inicia o descanso (priming) e
  padrão forte + alerta visual (moldura piscando) no fim, além do som e da
  notificação local já existentes.
- Seção **Diagnóstico de vibração** na tela de som: API disponível ou não,
  interruptor, último teste (data, aceitou/recusou, sentiu ou não), permissão
  de notificação, app instalado × navegador, e instruções curtas para
  Motorola (intensidade da vibração), Xiaomi/HyperOS (notificações do
  Chrome/app + bateria) e silencioso/Não Perturbe.

**Limitação honesta:** sem teste no aparelho físico, não dá para afirmar que
agora vibra no Moto Edge 60 Fusion nem no Xiaomi. O navegador aceita o pedido
sem confirmar se o motor girou; modo silencioso, intensidade do sistema e
economia de bateria podem segurar. O roteiro de 1 minuto abaixo separa as
causas. Push com o app totalmente fechado continua exigindo servidor.

### 7. Mapa muscular
Causa do flash: cada clique redesenhava o SVG inteiro (`mmPintar(true)`), com
`transition: fill .2s` e pintura em duas camadas (primeiro a cor própria de
cada músculo, depois a escala de intensidade) — as outras cores apareciam
"bem rápido" na transição. No modo Explorar, os não selecionados ainda
guardavam a cor anterior.
Mudança: sem redesenho quando a vista não muda, sem transition de fill, só o
selecionado colorido no Explorar, seleção evidente (contorno na cor do tema
+ brilho, resto esmaecido), palco com fundo suave, chips/abas com alvo de
toque maior e busca do músculo num raio maior ao redor do dedo. Testado
clicando em peito, bíceps, abdômen e quadríceps conferindo o estado final.

### 8. Nome: Meta Assistente + símbolo M
Varredura completa do nome visível: app, chat, Home, configurações, toasts,
notificações, acessibilidade (aria-label/title), página conheca (textos, meta
description, dados estruturados, alt). Grep final de `Vetor` no código do app
e da conheca: **só** um comentário histórico em `fonte/gerar-vetor.py`
explicando a troca. O que continua com "vetor" é interno/compatibilidade e
não aparece para o aluno: nomes de função (`vetor32*`, `vetorPergunta`),
chaves de armazenamento (`mt_vetor_mem_*`, `mt_vetor_ctx_*`,
`mt_vetor_card32_*`, `mt_vetor_voz_genero`), classes/ids (`vetor-avatar`,
`#vetor-card`), pasta/arquivos (`img/vetor/*.webp`, `conheca/img/vetor.webp`,
`99999-rc31-b-vetor.js`, `99999-rc32-b-vetor.js`, `fonte/gerar-vetor.py`) e o
histórico de relatórios/notas das versões anteriores.
Símbolo: o V com seta do boné, da aba e do peito virou a letra **M dourada**
(decisão do Marcelo; a comparação com bandeira não foi necessária).
`fonte/gerar-vetor.py` agora apaga o V interpolando a cor do tecido e desenha
o M antes dos recortes — as 7 variantes de tema e a conheca foram regeneradas
(51 KB no total). O cache do service worker é da versão (RC33), então o
avatar antigo sai no activate e o novo é baixado na instalação.

### 9. Polimento visual
Chat: chips sem scrollbar feia (com desvanecimento na borda), botão "Limpar"
rotulado (antes era um botãozinho misterioso), subtítulo em uma linha
("100% no aparelho · sem custo"), conversa um pouco mais alta. Vídeo/ficha do
exercício: ferramentas e fechar com alvo de toque maior, título mais firme.
Treinos/Home/configurações: linhas e interruptores com alvo mínimo maior.
Temas claro e escuro conferidos em render.

### 10. Ideias: o que entrou e o que fica para depois
Entrou (baixo risco): botão Conversar no cartão de prontidão, alerta visual
no fim do descanso, pulso de confirmação ao iniciar o descanso, diagnóstico
de vibração. Para depois, priorizado e **não** feito nesta versão:
1. Expressões do personagem (comemorando/pensando) em poucos momentos certos.
2. Recorte/atualização das capturas da página conheca com o chat novo.
3. Lembrete agendado/push com app fechado (exige servidor — decisão de custo).
4. Revisão dos 13 temas para uma identidade mais enxuta.

## Preservação
Autenticação, Premium/Básico, cupons, admin, biblioteca, histórico,
alimentação, comunidade e expiração de 48h, corrida/musculação e a pasta
`conheca/` foram preservados. Nenhuma migração de dados: campos novos são
aditivos (`state.inicioPreset`, `mt_vib_ultimo`) e chaves antigas continuam
lidas. As regras do Firestore continuam as da RC31
(`firestore-regras-completas-rc31.rules`, ainda pendente de publicação pelo
Marcelo para os recursos sociais) — **nada novo para republicar**; sem elas o
app funciona e a expiração de 48h vale, mas publicação livre/respostas/
notificações seguem indisponíveis com aviso.

## Testes (por camada — ver RESULTADOS-TESTES-RC33.txt)
- **Lógica (Node)**: 6 suítes, 118 ok / 0 falhas (baseline RC32.2: 102/102;
  rc322 perdeu os testes de voz removida e ganhou o de ausência; rc33 novo
  com 21). Duas asserções antigas foram atualizadas para o comportamento
  novo (nome no rc31, trava da vibração no rc32) — documentado nos arquivos.
- **Navegador Chromium headless + Firebase simulado**: rc33.py 34/0 (botões
  reais de preset, chat, vibração, mapa), regressão rc32.py 16/0 e
  rc322.py 10/0, zero erros de página.
- **Render mobile inspecionado** (390×844): Home topo/fim da rolagem, chat,
  personalização, mapa (semana e peito selecionado), diagnóstico de
  vibração, ficha/vídeo do exercício, Treinos, Perfil, Home e chat em tema
  claro, conheca. Medição de espaçamento nas 4 abas.
- **Não testado**: Android físico (Moto Edge 60 Fusion e Xiaomi — vibração,
  espaçamento e avatar reais), Firebase real, iPhone.

## Como atualizar
1. Publique **todos** os arquivos do ZIP no mesmo lugar de sempre, incluindo
   `img/vetor/` (avatares novos com M) e `conheca/img/vetor.webp`. O service
   worker RC33 troca o cache e baixa os avatares novos.
2. No celular, confira no Perfil: **2027 RC 33**. Se o atalho abrir a versão
   antiga, feche e abra de novo (a atualização entra na abertura seguinte).
3. Nada a fazer no Firebase nesta versão. A pendência antiga continua:
   publicar `firestore-regras-completas-rc31.rules` para ativar os recursos
   sociais.
4. **Rollback**: restaure os arquivos da RC32.2. Os dados novos
   (`inicioPreset`, diagnóstico) são ignorados pela versão antiga; nada é
   apagado. A preferência de voz antiga, se existir, continua ignorada.

## Roteiro de teste no aparelho (1 minuto, Marcelo)
1. **Vibração**: Perfil › Som do cronômetro › **Testar vibração**. Anote: o
   app diz "aceitou" ou "recusou"? Sentiu? Se aceitou e não sentiu, saia do
   silencioso, suba a intensidade de vibração do sistema (Motorola:
   Configurações › Som e vibração) e teste de novo. Depois inicie um
   descanso curto: deve dar um pulso curto ao iniciar e vibrar forte no fim.
2. **Espaçamento**: role a Home até o fim — o vazio depois do último cartão
   deve ser curto, com o personagem sobrepondo só a borda.
3. **Chat**: toque no personagem — cabeçalho "Meta Assistente" com a foto
   dele, sem botão Ouvir, sem letra V, M no boné.
4. **Personalização**: Perfil › Personalizar início › toque **Tudo** (todos
   os cartões), depois **Padrão** (enxuto) e confira a Home nos dois.
5. **Mapa**: Progresso › Mapa muscular › toque em peito, bíceps e coxa — só o
   tocado acende, sem piscar outras cores.
