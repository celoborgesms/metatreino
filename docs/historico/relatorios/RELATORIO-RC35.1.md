# MetaTreino RC 35.1 — vibração e notificação do descanso

Versão: **2027 RC 35.1** (`2027-rc.35.1`) em app, `index.html`, app-plus e
service worker, subidas juntas por `python3 fonte/montar.py --versao 35.1`.
Base: ZIP limpo da RC35. A RC36 rejeitada e sua remodelação visual não entraram.
`conheca/` (15 arquivos) e `firestore.rules` estão byte a byte iguais à RC35.
Nenhuma regra nova do Firestore é necessária e nada foi publicado.

## O que estava acontecendo

No aparelho do Marcelo, o diagnóstico dizia: notificações permitidas, app
instalado, vibração no navegador disponível, interruptor ligado — e mesmo
assim "navegador aceitou; você não sentiu". Já o botão "Enviar notificação de
teste" fez a notificação "Descanso acabou" aparecer na barra/tela de bloqueio
e vibrar.

A causa provável estava no código da RC35: a notificação de teste pedia
vibração, mas o fim real do descanso, com o app visível, mandava a notificação
**silenciosa** e dependia do `navigator.vibrate` — justamente o caminho que
não vibra no aparelho dele. Com o app minimizado e o cronômetro congelado, o
aviso também podia ser suprimido se ele voltasse depois de 60 segundos.

## O que mudou

- **Fim do descanso pela notificação do sistema.** Com notificações permitidas
  e "Vibrar" ligado, o fim manda a mesma notificação do teste, com padrão
  forte e repetido (450-150-450-150-650 ms), `silent:false`, `renotify:true`
  e tag própria por horário de término, com o app aberto ou minimizado. O
  texto diz a próxima série e o exercício quando o app sabe. O
  `navigator.vibrate` vira reserva: só entra sem permissão ou se o envio da
  notificação falhar, para não duplicar o buzz onde ele já funciona. Som,
  toast e flash visual do fim foram preservados.
- **Teste igual ao fim real.** "Enviar notificação de teste" usa o mesmo
  payload essencial (título, vibração, `silent:false`, `renotify:true`), só
  mudando tag e o texto que avisa que é teste.
- **Notificação persistente do cronômetro.** Ao iniciar o descanso, com
  permissão concedida, nasce uma notificação silenciosa (nunca vibra durante
  a contagem) com tempo restante e, principalmente, o **horário exato de
  término** ("termina às 12:38:45"), para continuar útil mesmo se o Android
  congelar as atualizações. Ela atualiza em marcos de 15 segundos enquanto a
  página vive, ao ajustar, pausar, continuar, minimizar e voltar — nunca a
  cada segundo. Ao pular, cancelar ou terminar, ela fecha; no fim, quem
  aparece é a notificação vibrante, sem duplicar. Dá para desligar no
  interruptor "Notificação do cronômetro" na tela de som (padrão: ligado
  quando há permissão). "Sem vibrar" desliga a notificação vibrante do fim;
  a silenciosa do cronômetro segue esse interruptor próprio.
- **Ações na notificação**, quando o aparelho oferece (`maxActions`): Abrir,
  +30s e Pular. +30s e Pular falam com a página viva sem roubar o foco; sem
  página viva, abrem o app com uma intenção segura, consumida uma única vez
  e só se o descanso exato que gerou a notificação ainda estiver válido.
  Sem suporte a ações, tocar na notificação continua abrindo o app. Para
  isso o `service-worker.js` foi editado de forma mínima, só no
  `notificationclick`, além da versão.
- **Voltar depois do fim.** Se o cronômetro congelar minimizado ou o app
  reabrir depois do término, o aviso ainda sai uma única vez se ele voltar em
  até **5 minutos** (antes: 60 segundos). Descanso velho, de horas, não
  apita do nada. O timer continua contando pelo horário real (`restFimEm`).
- **Agendamento pelo sistema (Notification Triggers).** Só é usado com
  suporte real detectado no navegador (`TimestampTrigger` + `showTrigger`):
  ao minimizar, a notificação final fica agendada para o horário exato, com
  a mesma tag e `renotify:false`, para não vibrar duas vezes se a página
  também acordar. Ajustar, pausar ou cancelar cancela/reagenda. Na maioria
  dos navegadores esse recurso ainda não existe — a tela de som mostra se
  está disponível neste aparelho.
- **Tela de som/vibração** explica o caminho novo, mostra permissão,
  interruptor do cronômetro, suporte a agendamento e o último envio de
  notificação (tipo, hora, aceito ou falha). Envio aceito **não confirma que
  o motor vibrou** — quem confirma é sentir o aparelho. Permissão só é
  pedida num toque, como antes.
- Arquitetura: camada nova no fim de `fonte/app-plus/`
  (`999999-rc351-descanso-notificacao.js`), CSS só no fim do `index.html`,
  `app-plus.js` gerado por `fonte/montar.py`, nunca editado direto. O fim do
  descanso foi substituído explicitamente (`window.restTermina`) para a
  decisão antiga da RC32/RC33 não competir com a nova; comunidade, mapa
  Frente/Costas, temas, dados e Firebase foram preservados, sem leituras ou
  escritas extras no Firestore.

## Como fica ao minimizar — e o limite real

Com o descanso rodando e notificações permitidas, minimizar o app mantém a
notificação silenciosa do cronômetro na barra, com o horário de término e as
ações. No fim, a notificação vibrante substitui o aviso. Se o Android
congelar a página, o horário exato continua legível e, ao voltar em até
5 minutos, o aviso sai uma vez; com Notification Triggers disponível, o
próprio sistema entrega a final no horário.

Limite real, sem promessa falsa: o MetaTreino é um PWA sem servidor de push.
Se o app for **removido dos recentes** ou o celular **reiniciar**, o
navegador pode não entregar o fim do descanso. Com o app aberto ou
minimizado (nos recentes), o aviso vai pelo caminho da notificação de teste,
que já vibrou no aparelho do Marcelo.

## Testes

- Lógica + fiação simulada nova (`testes/rc351-descanso.test.js`): **14/0** —
  payload final visível/escondido, teste igual ao fim, sem permissão,
  vibrar desligado, dedupe, janela de 5 min, persistente silenciosa com
  término exato e ações por `maxActions`, marcos de 15 s, interruptor,
  trigger só com suporte, intenção só no descanso exato, iniciar/ajustar/
  pausar/pular, fim uma vez, ações +30s/pular e agendamento sem buzz
  duplicado.
- Regressões de lógica: RC35 mapa 23/0; RC34 falhas 20/0, prontidão/personas
  36/0, treinos 29/0, vídeos 29/0; RC33 21/0; RC32 treino 19/0, Vetor 21/0,
  vibração 24/0 (contrato histórico da RC32 e comunidade; a expectativa
  antiga de notificação silenciosa com app visível foi substituída no
  caminho real pela RC35.1); RC32.2 personagem 16/0; RC31 núcleo 17/0.
- Chromium headless com Firebase, Notification e serviceWorker **simulados**
  (`testes/rc351.py`): **27/0** — versão 35.1, tela de configuração,
  persistente ao iniciar/minimizar/ajustar/pausar, ação +30s chegando à
  página, fim vibrante uma vez fechando a persistente, teste pelo mesmo
  caminho, voltar após fim escondido sem permissão, comunidade espelhando,
  mapa só Frente/Costas e matriz 320/360/412 px em tema claro e escuro
  (configuração e banner sem transbordo). Captura inspecionada:
  `rc351-configuracao.png`.
- Regressões de navegador sobre a RC35.1: RC35 **25/0**, RC34 **29/0**,
  RC33 **34/0**, sem erros de página.
- Sintaxe de `app.js`, `app-plus.js` e `service-worker.js` conferida pelo
  `montar.py`; versões iguais nos cinco lugares.
- **Não testado:** aparelho físico, notificação real do Android, Firebase
  real e publicação. Só o aparelho confirma se a notificação do fim vibra
  durante o treino, se a persistente fica na barra ao minimizar e se as
  ações +30s/Pular aparecem no Moto Edge 60 Fusion.

## Como testar no aparelho

1. Publique o ZIP completo da RC35.1 e abra o app pelo atalho instalado.
2. Confira **"2027 RC 35.1"** no Perfil.
3. Em Perfil › Som do cronômetro, deixe **Vibrar** ligado, notificações
   permitidas e **Notificação do cronômetro** ligada. Toque em "Enviar
   notificação de teste" e confirme que vibra.
4. Inicie um descanso curto (por exemplo, conclua uma série) e minimize o
   app sem remover dos recentes.
5. Confira na barra de notificações a silenciosa "Descanso em andamento",
   com o horário exato de término. Se aparecerem, teste **+30s**, **Pular**
   e **Abrir**.
6. Repita e deixe terminar minimizado: deve chegar "Descanso acabou"
   vibrando forte e repetido, e a do cronômetro deve sumir.
7. Repita com o app aberto na tela do treino: o fim também deve vibrar pela
   notificação.
8. Não mexa nas regras do Firestore por esta versão.

Rollback: republicar o ZIP completo da RC35. Nenhum formato de dado mudou;
as preferências novas são locais do aparelho.
