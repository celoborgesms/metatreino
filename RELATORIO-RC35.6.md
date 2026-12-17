# MetaTreino RC 35.6 — correções do teste no aparelho

Sobre a RC 35.5, sem RC36/remodelação, sem publicar nada por Muse.
`firestore.rules` byte a byte igual à 35.5 (`cmp` conferido); `conheca/`
intacta. Nenhuma regra nova do Firebase é necessária.

## O que mudou

1. **Personalizar Início/Progresso discreto** — saiu a pílula grande; ficou
   texto pequeno sublinhado pontilhado, com área de toque de 40px, no fim da
   tela. O gesto de segurar continua como atalho.
2. **Cronômetro da sessão com estados explícitos** (parado/rodando/pausado/
   encerrado). Causa do “volta a rodar sozinho”: abrir um exercício retomava
   a sessão pausada e mostrava toast — isso acabou; só Continuar/Começar
   agora, tocados por você, ligam a contagem. Reiniciar tempo zera mantendo
   o estado (pausado continua pausado). Novo botão **Encerrar sessão** com
   confirmação: para totalmente, some a notificação e as séries registradas
   continuam salvas; registrar série depois não religa sozinho. Notificação
   da sessão só enquanto rodando. Toasts repetidos são deduplicados. Tempo,
   botão e selo (Em andamento/Pausado) leem o mesmo estado — acabou o
   “em treino + Pausar” com selo PAUSADO.
3. **Descanso simplificado** — a notificação persistente do cronômetro de
   descanso saiu da barra (não compete mais). Fica um único aviso final pelo
   caminho do sistema, padrão forte repetido, som/flash conforme suas
   opções, sem duplicar com `navigator.vibrate`. Texto honesto nas
   configurações: o Android pode agrupar/atrasar; sem servidor de push, app
   removido dos recentes pode não entregar. **Vibração não está declarada
   resolvida** — só o aparelho confirma.
4. **Organizar equipamentos/dupla seguro** — causa do bug: organizar
   permutava a semana inteira, inclusive dias já passados/treinados.
   Agora mostra **prévia** do que muda e só aplica com aceite; treino já
   feito nesta semana (e dias passados) fica travado no dia e com os
   exercícios de antes. “Ficou para trás/faltou” lê o histórico real:
   treinou naquele dia ou fez aquele treino em outro dia da semana = não
   faltou, mesmo se o plano já estava deslocado. Histórico nunca é apagado.
5. **Acesso rápido × engrenagem** — Acesso rápido fica como está; a
   engrenagem não repete Conta/Aparência/Sons (já estão no Acesso rápido) e
   Personalizar saiu de dentro de Aparência. Na engrenagem ficam Treino e
   plano, Avisos do treino, Privacidade e comunidade, Seus dados, Ajuda e
   Administração (admin). Nada essencial foi escondido: os destinos
   continuam a um toque no Acesso rápido.
6. **Cliques no destino certo** — “Evolução → Ver minhas cargas” abria
   “Avisos do treino” porque o botão antigo chamava o assistente removido.
   Agora abre **Suas cargas** (análise real) + “Ver progressão das cargas”.
   Os outros botões do cartão (recuperação, retomada, corrida, consistência,
   análise da semana) vão para resumo/painel de corrida/ajuste — nunca para
   o aviso genérico. O sino continua sendo o caminho dos Avisos.
7. **Configurações sem sair do contexto** — Treino e plano → Corrida/
   Musculação troca a modalidade, mostra “Corrida selecionada” e continua
   nas configurações, na mesma categoria. Equipamento, terreno, dor, rotina,
   perfil e cancelar corrida também voltam para a categoria em vez de cair
   no Início/Treinos. Voltar continua um nível por vez (modal → categoria →
   menu → Perfil) e trocar de conteúdo no modal não fecha antes da hora.
8. **Menos piscada** — tocar na aba atual não refaz a tela com flash nem
   salta a rolagem; mesma tela não reanima; “reduzir movimento” do sistema
   é respeitado. A linha “Semana:” de Treinos mantém a leitura real do
   fechamento (sem voltar ao texto antigo por corrida de render).
9. **Diagnóstico de vídeos automáticos** — o card estava espremido na grade
   do campo da chave (metade da largura); agora é largura total. A
   classificação separa de verdade: **cota diária** (`quotaExceeded`, renova
   à meia-noite do Pacífico/EUA, de madrugada no Brasil; vídeos já
   encontrados continuam), **limite temporário** (`rateLimitExceeded`/429,
   esperar minutos), **restrição da chave** (referrer/serviço bloqueado),
   API não ativada, chave recusada e Firestore negado. Erro 403 genérico não
   vira mais “cota acabou” sem prova. Nenhuma busca cara sem clique: o teste
   continua sendo a menor chamada, só com o botão.
10. **Vídeo de execução no registro** — pill compacta **▶ Ver execução** no
    cabeçalho da folha de registro (ao lado/abaixo do título e do selo
    “0 de 3 séries”, antes dos avisos e de “Copiar a última vez”), mesmo sem
    série registrada. Sheet dentro do app, vídeo pausado só com capa + Play,
    player só após toque, resumo da série + “Voltar para marcar” preservando
    peso/reps. O **“Como fazer” duplicado saiu do fluxo de treino/registro**;
    continua na Biblioteca/ficha do exercício, fora da execução. Um botão só
    para o vídeo em cada tela.

## Arquitetura

- Camada nova no fim: `fonte/app-plus/999999-rc356-correcoes-aparelho.js`
  (núcleo puro `MT356` testável em Node) + CSS no fim do `index.html`.
- `app-plus.js` gerado por `python3 fonte/montar.py --versao 35.6`
  (60 partes). Versão **2027 RC 35.6** igual em app/index/app-plus/service
  worker. `app-plus.js` nunca editado direto.
- Estado novo aditivo: `state.rc356SessaoEncerradaDia`. Sem leituras/escritas
  extras no Firestore.

## Testes (honestos)

- Lógica nova: **50/0** (`testes/rc356-correcoes-aparelho.test.js`) — estados
  da sessão, organizar sem mover treino feito ontem (terça→sexta provado),
  falta reconciliada com plano deslocado, cliques e classificação de vídeos.
- Chromium headless + Firebase simulado: **24/0** (`testes/rc356.py`),
  clicando nos fluxos: Personalizar discreto, cargas no destino, sessão
  pausada sem retomar/reiniciar sem ligar/encerrar sem religar, selo
  sincronizado, organizar/falta, engrenagem sem duplicação, Corrida nas
  configurações sem sair, diagnóstico em largura total, Ver execução
  pausado sem iframe e pill no cabeçalho sem “Como fazer”, descanso sem
  persistente, matriz 320/360/412px × AMOLED/claro/Natal com fonte ampliada,
  zero erros de página.
- Regressões de lógica: 35.5 33/0, 35.4 23/0, 35.3 21/0, RC35 mapa 23/0,
  RC34 vídeos 29/0, treinos 29/0, falhas 20/0. A 35.1 marca 13/1 só pela
  asserção de versão fixa antiga (`35.[1234]`), esperada na 35.6.
- Regressões de navegador: 35.5 **21/0** (a falha “linha semana real” que
  também ocorria na 35.5 neste ambiente foi corrigida), 35.4 **21/0**.
- Capturas: `rc356-personalizar-natal.png`, `rc356-sessao-encerrada-amoled.png`,
  `rc356-perfil-amoled.png`, `rc356-engrenagem-amoled.png`,
  `rc356-diagnostico-amoled.png`, `rc356-registro-video-amoled.png`.
- **Não testado:** aparelho físico, Firebase real, YouTube Data API real,
  notificação/vibração real do Android, publicação.

## Passos manuais (Marcelo)

1. Publicar o ZIP completo da RC 35.6.
2. Conferir **“2027 RC 35.6”** no Perfil.
3. Treinos: começar o tempo, pausar, abrir um exercício — não pode retomar
   sozinho; selo e botão têm que concordar. Testar **Encerrar sessão** e
   confirmar que a notificação some e as séries continuam.
4. Descanso curto minimizado: não deve ficar notificação durante a
   contagem; no fim, um aviso só. Dizer se vibrou (uma vez/forte/nada).
5. Equipamentos/dupla → Organizar: conferir a prévia antes de aplicar;
   treino de ontem não pode mudar de dia nem virar falta na Home.
6. Perfil: Acesso rápido igual; engrenagem sem repetir Conta/Aparência/Sons.
   Treino e plano → Corrida tem que ficar nas configurações.
7. Home → Evolução → Ver minhas cargas: tem que abrir cargas, não Avisos.
8. Registro de séries: pill **▶ Ver execução** no cabeçalho, sem “Como
   fazer” no treino; na Biblioteca a ficha continua como antes.
9. Admin → Vídeos: diagnóstico em largura total; se disser cota diária, é o
   limite do Google do projeto (renova de madrugada no Brasil) — vídeos já
   encontrados continuam. Conferir a restrição da chave quando puder.

## Rollback

Republicar o ZIP completo da RC 35.5. Nenhum formato de dado foi alterado;
o campo novo é aditivo e ignorado pela versão anterior.
