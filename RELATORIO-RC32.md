# MetaTreino 2027 RC 32 — Pacote completo pós-auditoria

Versão anterior: **2027 RC 31** → nova: **2027 RC 32** (`2027-rc.32`).
Partes novas `fonte/app-plus/99999-rc32-a-vibracao.js` a `99999-rc32-d-visual-home.js`
(47 partes no total), montadas com `python3 fonte/montar.py --versao 32`.
Nada foi removido; nenhuma regra de negócio (Premium/Básico, cupons, admin, biblioteca,
alimentação, histórico, personalização, autenticação) foi alterada; nenhum plano de aluno
é trocado silenciosamente. Nenhum deploy e nenhum acesso ao Firebase de produção.

Origem: auditoria opinativa da RC31 + autorização de Marcelo do pacote completo
(correção dele registrada: **WhatsApp é só contato e não tem que mudar treino nenhum** —
na RC32 ele está rotulado assim no cadastro).

## Ledger (entrada do usuário → estado → uso → teste)

### 1. Vibração + notificação local
- **Armadilha desarmada**: "não senti" no teste valia para sempre e escondia os controles,
  com o interruptor do Perfil visível mas sem efeito. Agora o "não senti" vale **30 dias**
  (`mt_vib_ok` + `mt_vib_ok_em`; registro antigo sem data = vencido na hora), o botão de
  testar está sempre visível na tela de som e o Perfil reflete o estado real.
- **Notificação local de fim de descanso** via service worker
  (`showNotification` com `vibrate:[300,120,300]`, tag `mt-descanso`): permissão pedida
  só num gesto, no botão da tela de som, com explicação e estado da permissão visível.
  Respeita "Sem vibrar". Voltou ao app até 60 s depois do fim sem ter sido avisado →
  vibra/notifica uma vez. Texto honesto na tela: com o app totalmente fechado não há
  garantia sem servidor de push — isso **não** foi prometido.
- **Comunidade espelhada**: notificações internas novas (não lidas, de outras pessoas,
  ≤48 h, teto 3 por checagem, dedupe por id) viram notificação do sistema com o app vivo
  e permissão concedida. Depende das regras RC31 publicadas (ver passos manuais).
- **Diagnóstico** na tela de som: último teste, permissão, e orientações para silencioso/
  Não Perturbe, intensidade de vibração (Motorola), permissão do Chrome e economia de
  bateria (Xiaomi/HyperOS).
- Service worker: toque na notificação foca/abre o app na raiz.

### 2. /conheca no app instalado
- Abrir `/conheca` dentro do app instalado (display-mode standalone) redireciona para o
  app antes de renderizar; `?ver=1` é o escape para ver a divulgação. No navegador, a
  página e o botão de instalar continuam como antes.
- Assistente renomeado para **Vetor** em toda a página, com o diferencial offline/grátis.
- `comunidade: false` **mantido** (regras RC31 ainda não publicadas) e nenhum preço ou
  depoimento inventado.

### 3. O que a RC31 deixou morto, ligado
- **Memória do Vetor**: o chat agora grava dor/região, cansaço, equipamento, prova e
  preferências na mesma chave local da RC31 e **usa** nas respostas seguintes (ex.: joelho
  relatado → sugestão sem impacto ao falar de corrida; dor >21 dias e cansaço >2 dias
  param de ser citados). Round-trip provado em navegador: falar → recarregar → resposta usa.
- **Semana de corrida** com botão na aba Treinos, no cartão do Vetor e chip no chat.
- **Identidade na fonte**: "Meta Assistente" varrido de `app.js`, `index.html`, todas as
  partes e `conheca/` (aria-label, title, toasts, personalidade, FAB). O MutationObserver
  de troca de nome em runtime da RC31 foi **removido**.

### 4. Musculação mais adaptativa
- **2 dias/semana** corpo inteiro A/B (pernas 2x), opção no setup; planos 3–6 intactos.
- **Divisões alternativas como escolha**: upper/lower em 4 dias e upper/lower+PPL em
  5 dias (grupos grandes 2x/semana); a divisão atual continua padrão e ninguém é migrado
  sem confirmar (troca também em Meu plano, histórico mantido).
- **Volume autorregulado com confirmação**: cartão com motivo (cumprimento, esforço,
  progressão) propõe ±1 série por grupo; aceitar grava e regenera, recusar silencia
  14 dias. Nunca silencioso; dá para zerar em Meu plano.
- **Deload real** (séries −1 de fato por 7 dias, banner e botão de encerrar) e
  **retomada gradual** após 10+ dias sem musculação, sempre com confirmação.
- **Ênfase em pernas e glúteos** como preferência declarada de qualquer pessoa (abre o
  treino e ganha volume), sem regra por sexo. **Cargas baixas**: degrau grande demais
  sugere +2 repetições antes de subir o peso.
- **Onboarding honesto**: objetivo/nível explicam o que viram ("tonificar = hipertrofia
  leve"), sexo/altura explicam o uso real (calorias, mapa, TPM, força relativa, IMC —
  nunca mudam músculos nem divisão) e WhatsApp rotulado como contato opcional.

### 5. Home enxuta + visual
- Quem nunca personalizou vê saudação + treino de hoje + semana + 1 cartão do Vetor, com
  o resto atrás de "ver mais" (escolha lembrada). Quem já personalizou mantém a tela salva.
- FAB do Vetor em SVG (sem 💬), respiro no fim das telas para nunca cobrir o botão
  principal, mini durante a execução do treino. Emoji-ícone removido dos pontos
  estruturais tocados (FAB, conquistas, saudação, chips do chat); escala de texto/raios
  mais fechada nos escopos novos, temas claro/escuro/personalização intactos.

### 6. Vetor que entende e age (100% local/offline)
- Sinônimos de academia (malhar=treinar, pegar peso, cardio, perna=inferiores…),
  tolerância a erro de digitação ("canssado", "joelhu"), desambiguação com botões quando
  a confiança é média e, quando não entende, 3 comandos próximos em botões que executam.
- Contexto de 2–3 turnos: "e amanhã?", "troca esse", "sobe quanto?" pelo plano e séries
  reais, sem inventar sem registro.
- Ações com confirmação sim/não e desfazer: iniciar o treino de hoje, registrar série
  por texto ("supino 40 por 10" grava no mesmo caminho do registro manual), pular e
  remarcar (remarcar = pular hoje + lembrete amanhã, limitação dita na resposta).
- Prontidão real no contexto, lembrete espaçado de foto de evolução, resumo semanal
  (consistência + 1 conquista + 1 ajuste + botão), respostas curtas com próximo passo e
  botão "Ouvir" (TTS do navegador) quando disponível. **STT não feito**: reconhecimento
  de voz no Android/PWA é inconsistente e pede microfone sem fallback confiável.

## Testes (por camada, honesto)

Ver `RESULTADOS-TESTES-RC32.txt`.

- **Unitário (Node)**: rc32-vibracao 24/0 · rc32-treino 19/0 · rc32-vetor 21/0 ·
  regressão rc31-nucleo 17/0.
- **Navegador real (Chromium headless, 360 px) + Firebase simulado**: rc32.py 16/0
  (FAB/identidade, Home enxuta, memória round-trip com recarregamento, typo, botões de
  desconhecido, semana de corrida, setup 2 dias, diagnóstico de vibração, /conheca
  standalone e `?ver=1`, zero erros de página). Regressão: rc31 22/0 · rc292 78/0 ·
  rc30 51/0 · rc302-config 13/0 · navegador 0 janelas falhando · conheca (ver resultados).
- **Não executado**: Firebase real, emulador oficial das regras, Android físico
  (Moto Edge 60 Fusion e Xiaomi — vibração/notificação de verdade só se provam no
  aparelho), iPhone. Nada disso é declarado como testado.

## Limitações e pendências

1. **Regras RC31 do Firestore ainda não publicadas** (passo manual abaixo): sem elas,
   publicação livre, respostas, curtida em comentário, notificações internas e o espelho
   de notificação da comunidade ficam indisponíveis com aviso; o resto da RC32 funciona.
2. Push com app fechado e lembrete de treino agendado continuam exigindo servidor
   (FCM + Cloud Functions/Blaze) — não implementado nem prometido.
3. Resumo do wizard de setup não lista divisão/ênfase (campos injetados); Meu plano
   mostra o estado e permite trocar.
4. Calistenia/Híbrido seguem 3–6 dias com divisões próprias; 2 dias e divisões
   alternativas são da musculação.
5. A sugestão de progressão da parte RC31-D ainda sugere carga direta em cargas baixas;
   a regra "reps antes do kg" entrou nos caminhos do `app.js`.

## Como atualizar

1. Publique os arquivos do ZIP no mesmo lugar de sempre (GitHub Pages), árvore inteira.
   O service worker novo (2027-rc.32) invalida o cache antigo sozinho.
2. Confira no celular: Perfil mostra "2027 RC 32"; Home enxuta; Vetor responde a
   "to canssado"; aba Treinos tem "Semana de corrida"; setup oferece 2 dias.
3. **Vibração no aparelho**: abra Sons e vibração, toque em testar fora do silencioso e
   permita notificações no botão da tela; repita no Xiaomi. Se não vibrar, a própria
   tela mostra o diagnóstico e as configurações do aparelho para conferir.
4. Para voltar atrás: restaure os arquivos da RC31. Dados novos da RC32 (memória do
   Vetor, ajustes de volume, divisão escolhida) são campos aditivos; a RC31 os ignora.

## Passos manuais de Marcelo (separados do que já está pronto)

1. Publicar `firestore-regras-completas-rc31.rules` no Console do Firebase
   (instruções em `COMUNIDADE-ATIVACAO.md`) para ligar os recursos sociais da RC31 e o
   espelho de notificações da RC32. Depois disso, ligar `comunidade: true` em
   `conheca/config.js` se quiser anunciar a comunidade na página.
2. Testar vibração e notificação de fim de descanso no Moto Edge 60 Fusion e no Xiaomi
   (roteiro no item 3 acima) e abrir o atalho instalado depois de visitar /conheca.
