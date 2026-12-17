# MetaTreino RC 35.3 — treinador silencioso e contador de comentários

Base: RC 35.2. Sem RC36/remodelação. Nada foi publicado por Muse.
`conheca/` e `firestore.rules` conferidos byte a byte contra a RC 35.2: iguais.

## O que saiu da interface

- Chat com o assistente: modal/thread, campo de escrita, botão enviar, limpar conversa,
  sugestões de pergunta e qualquer caminho de resposta por mensagem escrita para o assistente.
- Botão flutuante e balão do assistente, sem reserva de espaço inferior por eles.
- Botões “Conversar com o Meta Assistente” / “Conversar sobre hoje” e textos internos que
  prometiam perguntar qualquer coisa.
- Personas: a configuração de personalidade saiu da interface. Tom único e neutro nos avisos.
- Personagem: foto, avatar, ilustração, boné M, uniforme e círculo com M representando o
  assistente saíram de Home, prontidão, treino, resumo, sino/avisos, Perfil, Configurações,
  Ajuda/FAQ, onboarding, estados vazios, modais e notificações internas. Sem espaço reservado
  onde o avatar ficava.
- Assets `img/vetor/*.webp` da raiz saíram do ZIP e do cache do service worker. Auditoria:
  `conheca/` usa arquivo próprio (`conheca/img/vetor.webp`), que ficou intacto. Por isso a
  página pública `/conheca` continua apresentando personagem/chat e ficou divergente do app;
  corrigir isso exige decisão separada, porque a regra do projeto é não tocar em `conheca/`.
- Funções antigas (`openAssistant`, `maAsk`, `maAskText`, `vetorPergunta`, `maClearThread`,
  `updateFab`, `updateFabNudge`, `maNudge`, `mtPersonaTela`) foram neutralizadas na camada nova:
  clique residual abre avisos guiados ou não faz nada, nunca chat vazio.
- Dados antigos de thread/persona no Firestore/localStorage não foram apagados. Apenas deixaram
  de ser exibidos/usados para conversa. Rollback para a 35.2 continua lendo esses dados.

## O que continua por trás

- Inteligência local gratuita/offline: prontidão, carga combinada, falhas/substituição,
  equipamentos de casa, progressão, equilíbrio, deltoide em três partes, resumo semanal,
  observações proativas e notificações/descanso da 35.1.
- Avisos neutros: “Aviso do treino”, “Prontidão de hoje”, “Resumo da semana”,
  “Proposta de ajuste”. Sem fingir uma pessoa falando e sem prometer IA generativa.
- Sino na Home abre a central de avisos. Um aviso principal por vez na Home; a proposta de
  carga fica dentro de “Ver ajuste”/sino, sem empilhar cartão duplicado. Aviso dispensado com
  “Entendi” não volta no mesmo dia/contexto (estado local, sem escrita extra no Firestore).
- Configurações: seção virou “Avisos do treino”, com interruptores dos tipos de aviso usando a
  preferência existente. FAQ explica a comunicação por botões.
- Premium/Básico: nenhum gate foi criado ou removido; o recurso passou a se chamar
  “Avisos e análises do treino”.
- Comunidade continua com mensagens/comentários próprios. Isso não é o assistente.

## Fluxos guiados

- **Prontidão:** motivos visíveis, “Por quê?”, “Ver ajuste”, “Entendi”, “Carga da semana” e
  chips Estou cansado / Pouco tempo / Estou com dor / Resumo da semana.
- **Cansaço:** leve mantém e limita esforço; moderado tira 1 série dos exercícios de 3+ séries;
  muito propõe versão bem leve ou descanso. Aceitar/Agora não/Desfazer. Vale só hoje.
- **Pouco tempo:** 20/30/45/60 min. Versão curta mantém principais, omite acessórios só após
  aceite, registra omitidos como pulados por falta de tempo e desfaz restaurando as falhas.
- **Dor:** região e intensidade por botões. Dor no peito ou forte para e recomenda procurar
  ajuda, com SAMU 192 em emergência. Dor leve/moderada propõe adaptação existente com
  Aceitar/Agora não/Desfazer. Sem diagnóstico.
- **Exercício/treino:** barra guiada na tela de Treinos; propostas de carga, troca, progressão e
  equilíbrio continuam nos motores existentes, com aceite/recusa/desfazer. Progressão aceita
  abre folha neutra com “Desfazer progressão”.
- **Resumo da semana:** folha contextual com aderência, equilíbrio, deltoide, falhas/dor,
  carga e um próximo ajuste, sem chat.
- **Notificações:** descanso/persistente/vibração da 35.1 preservados. Nenhum push novo foi
  inventado; sem servidor, app fechado continua sem promessa de entrega.

## Comunidade: contador de comentários

- Cartão da publicação no feed/perfil mostra curtidas (inclusive 0) e quantidade de
  comentários/respostas ao lado do ícone, com “Comentar” visível.
- Modelo: contador denormalizado `posts.comentariosTotal`. O feed não carrega a subcoleção de
  comentários de cada publicação só para contar.
- Comentar/responder incrementa; apagar decrementa sem ficar negativo; a interface atualiza na
  hora, sem recarregar o feed inteiro. Respostas contam junto com comentários.
- Posts antigos sem o campo não inventam zero: mostram “—” com título explicando que a
  quantidade ainda não foi sincronizada. Ao abrir os comentários, o total exato é gravado em
  cache local e sincronizado no servidor de forma best-effort.
- **Dependência de regra, sem esconder:** as regras publicadas atuais restringem campos/update
  do post e negam `comentariosTotal`. Por isso o contador é best-effort até a regra nova entrar:
  comentar, responder, apagar e publicar continuam funcionando mesmo se a atualização do
  contador for negada. Posts novos tentam nascer com contador 0 por atualização posterior; sem a
  regra, o cache local mostra 0 no aparelho de quem publicou e os demais veem “—” até abrir.
- Arquivo separado entregue: `firestore-regras-completas-rc35.3.rules`, baseado nas regras
  completas RC34 já preparadas (RC33 + `videosAutomaticos`) com somente o acréscimo do contador:
  criação aceita `comentariosTotal == 0`; quem pode ler anda de 1 em 1 ao comentar/apagar, sem
  ficar negativo; autor/admin sincroniza o total exato ao abrir. `firestore.rules` do projeto
  não foi alterado nem publicado. Passo manual em `PUBLICAR-REGRAS-RC35.3.md`.
- Limite honesto: a lista de comentários carrega até 100; acima disso o cartão mostra `100+`
  pelo cache local e não grava total exato incompleto no servidor.

## Arquitetura

- Camada nova no fim: `fonte/app-plus/999999-rc353-treinador-silencioso.js`.
- CSS no fim do `index.html`. `app-plus.js` gerado por `fonte/montar.py --versao 35.3`.
- Versão `2027 RC 35.3` / `2027-rc.35.3` em app, index, app-plus e service worker.
- Service worker: versão + remoção mínima das entradas `img/vetor/*.webp` do cache, porque os
  assets do personagem saíram. Nenhuma outra lógica do service worker foi alterada.
- Estado novo: `state.rc353Hoje` aditivo (ajuste só de hoje) e chaves locais de avisos
  dispensados/contadores. Sem leituras/escritas extras no Firestore além do contador
  best-effort da comunidade.

## Testes

- Lógica nova: `testes/rc353-treinador-silencioso.test.js` — **21 ok / 0 falhas**
  (seleção/dedupe/dispensar, cansaço, tempo, dor/peito, contador 0/antigo/cache/decremento).
- Navegador Chromium headless com Firebase simulado: `testes/rc353.py` — **32 ok / 0 falhas**.
  Cobre ausência de FAB/chat/input/thread/avatar/personagem, prontidão guiada, sino/central,
  por quê, resumo, cansaço/tempo/dor com aceite e desfazer, treino, mapa Frente/Costas,
  configurações/FAQ neutros, comunidade 0/1/vários/antigo/permissão negada e matriz
  320/360/412px × claro/escuro/Natal com fonte ampliada.
- Regressões de lógica: RC31 17/0, RC32 treino 19/0, RC32 vibração 24/0, RC33 21/0,
  RC34 falhas 20/0, RC34 treinos 29/0, RC34 vídeos 29/0, RC35 mapa 23/0,
  RC35.1 descanso 14/0, RC35.2 62/0.
- Regressões de navegador: RC35.1 descanso/notificação simulada **27/0** e RC35 mapa **25/0**
  (asserções de versão atualizadas para 35.3). Testes antigos que esperavam chat/personagem
  foram substituídos pela prova de remoção no `rc353.py`, sem enfraquecer o restante.
- Capturas inspecionadas no tema AMOLED/verde-limão: `rc353-inicio-amoled.png`,
  `rc353-fluxo-cansaco-amoled.png`, `rc353-treino-amoled.png`,
  `rc353-resumo-amoled.png`, `rc353-comunidade-amoled.png`.
- **Não testado:** aparelho físico, Firebase real, regra nova publicada, notificação real do
  Android, YouTube Data API real e publicação no site.

## Passos manuais para Marcelo

1. Publicar o ZIP completo da RC 35.3.
2. Conferir **“2027 RC 35.3”** no Perfil.
3. Confirmar que não há botão flutuante, chat, campo de escrita para o assistente nem foto do
   personagem. Abrir o sino, “Ver ajuste”, Estou cansado/Pouco tempo/Estou com dor e
   “Resumo da semana”.
4. Na Comunidade, conferir curtidas e comentários no cartão. Sem publicar a regra nova,
   posts antigos podem mostrar “—” até abrir os comentários; comentar continua funcionando.
5. Para o contador ficar compartilhado para todos, publicar
   `firestore-regras-completas-rc35.3.rules` seguindo `PUBLICAR-REGRAS-RC35.3.md`
   (guardar cópia das regras atuais antes). Isso também inclui o bloco `videosAutomaticos`
   da RC34; se ele já foi publicado, não muda nada além do contador.
6. Testar no aparelho o descanso minimizado/persistente/vibração da 35.1, ainda pendente.

## Rollback

Republicar o ZIP completo da RC 35.2. Campos novos são aditivos; ajuste de hoje aceito e
adaptação de dor aceita não são desfeitos automaticamente só por voltar a versão. O contador
`comentariosTotal`, se já gravado, é ignorado pela 35.2.
