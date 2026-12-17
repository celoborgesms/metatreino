# MetaTreino RC 35.12 — travamento ao desbloquear + varredura + ZIP enxuto

Base: RC 35.11. Sem RC36/remodelação. Nada publicado.
`firestore.rules` byte a byte igual ao da 35.11; `conheca/` idêntica.
Nenhuma leitura/escrita nova no Firestore.

## Travamento relatado

Sintoma: bloquear a tela, deixar o app parado e, ao voltar, não rolar
nem clicar em nada.

**Limitação honesta:** a causa exata no aparelho não reproduziu no
Chromium headless. A auditoria encontrou mecanismos reais capazes de
produzir exatamente esse sintoma; a correção elimina esses mecanismos e
reconcilia o estado no retorno, sem declarar causa provada no aparelho.

Mecanismos encontrados e corrigidos:

1. **Overlays invisíveis interceptando tudo.** `#building-ov.mt-build`,
   `#mt-monta-ov`, `#mt-etapas-ov`, `.sa-stage`, `.sa-intro` e
   `.cq-aviso` ficavam `position:fixed; inset:0; opacity:0` sem
   `pointer-events:none`, e a remoção dependia só de
   `setTimeout`/`requestAnimationFrame` — congelados com a tela
   bloqueada. CSS novo no fim do `index.html`: estado invisível nunca
   intercepta toque/rolagem; overlay visível (`.on`) mantém os cliques.
2. **Classe órfã `nr-aberta`** mantinha `body{overflow:hidden}` sem
   folha aberta (inclusive `nrFechar` retornando antes de remover a
   classe se a folha sumisse). No retorno, a classe só fica se
   `#nr-fundo.on`/`#mc-fundo.on` existir; `nrFechar`/`mcFechar`
   reconciliam ao fechar.
3. **Voltar com folha numérica aberta** agia por baixo dela na guarda
   da 35.11. Agora o Voltar fecha a folha e repõe a guarda da raiz,
   para o próximo Voltar continuar pedindo confirmação.
4. **Arrasto do Personalizar interrompido pelo bloqueio** deixava
   `touchmove` com `preventDefault` permanente (rolagem morta). Ao
   ocultar e ao voltar, arrasto/toque longo pendente é cancelado sem
   sair do modo de edição e sem salvar ordem parcial.
5. **Atualização automática ao ocultar** podia recarregar a página ao
   bloquear a tela com modal/folha/edição/vídeo aberto. Com camada
   aberta, a atualização espera; sem camada, a regra antiga vale.
6. **Reconciliação no retorno** (`visibilitychange` visível,
   `pageshow`, `focus`, `resume`, `online`, coalescidos, com segunda
   conferência curta após bloqueio longo): remove só órfão comprovado —
   modal vazio sem conteúdo, overlay invisível/vencido, classe de
   sheet sem sheet, travas inline de rolagem/clique sem camada
   legítima, tela ativa ausente/duplicada e barra inferior oculta em
   tela principal. **Modal/ficha/registro com conteúdo, folha visível
   e valores digitados são preservados**; nenhum render completo é
   forçado.
7. **Rajada de desbloqueio reduzida:** tema já aplicado não reconstrói
   a grade de temas nem acorda observers a cada retorno; conferência
   de plano no retorno no máximo a cada 5 min (entrada, hora em hora e
   virada de dia continuam); `hidden`+`pagehide` não serializam/gravam
   o documento inteiro duas vezes; ciclo inserir/remover da dica de
   progressão do registro (35.9 removia a cada 5 s, 35.10 reinseria)
   encerrado mantendo o mesmo visual.

## Varredura completa (sem declarar “zero bugs” absoluto)

Varrido e testado em Chromium headless com Firebase simulado e dados
semeados: Início, Treinos musculação e corrida, Desafios, Progresso/
gráficos/mapa Frente/Costas, Perfil, Biblioteca, Plano, Histórico,
registro de séries, planos Premium/Básico, comunidade, configurações,
temas claro/AMOLED/Natal/Ano Novo, 320/360/412px, fonte ampliada,
clique real na barra, rolagem, modal, barra inferior opaca e erros de
página. Também: handlers inline sem definição (nenhum real), IDs
duplicados (nenhum), `firestore.rules`/`conheca` intactos.

- **Corrigido:** itens 1–6 acima.
- **Não reproduzido:** travamento exato do aparelho; itens de
  Biblioteca/Histórico com texto vazio na detecção automática eram
  ícones SVG com rótulo no HTML, sem defeito confirmado.
- **Depende de aparelho/Firebase real/YouTube real:** vibração e
  notificação de descanso, busca automática de vídeo/cota, login e
  sincronização reais, instalação/atualização do PWA no aparelho.
- Referência legada a `img/vetor/*.webp` continua no código antigo,
  mas o personagem foi removido nas camadas posteriores e nenhum
  asset de personagem entra no ZIP; não foi reintroduzido.

Preservados: musculação igual à RC29.1, tempo automático no primeiro
registro, boneco legível, voltar com “Toque novamente para sair”,
dados/Firebase/comunidade/Premium/dupla/conquistas/mapa/notificações
parcimoniosas e barra opaca.

## ZIP enxuto de publicação

Antes (RC 35.11): 361 arquivos, ZIP de 13.592.353 bytes.
Fonte de manutenção atual: 364 arquivos (24 runtime; 105 testes;
72 fonte; 49 docs; 69 capturas na raiz; 35 relatórios/docs na raiz;
6 regras na raiz + variantes antigas; `firebase.json` de manutenção).

O ZIP entregue contém só o que o site/app e `/conheca` carregam, mais
este relatório: 11 arquivos de runtime na raiz (`.nojekyll`, `CNAME`,
`index.html`, `app.js`, `app-plus.js`, `service-worker.js`,
`manifest.json`, `icon-512.png`, `icon.svg`, `jspdf.umd.min.js`,
`fit-parser.min.js`), os 13 arquivos de `conheca/` e
`RELATORIO-RC35.12.md`. Saíram do ZIP de publicação: testes, fonte de
manutenção duplicada, docs, capturas antigas, relatórios antigos e
regras antigas/obsoletas. **Nada foi apagado do workspace** — fonte e
testes ficam guardados para manutenção. Regras do Firestore não
entram porque a 35.12 não exige republicar regra nenhuma (as
publicadas continuam valendo); incluir cópia antiga só confundiria.

O ZIP enxuto foi extraído em pasta limpa e o app e `/conheca` foram
abertos a partir dele para provar que nada necessário ficou fora.

## Testes

- Lógica nova da recuperação: 16/0 (`testes/rc3512-recuperacao-varredura.test.js`).
- Chromium headless/Firebase simulado: 32/0 (`testes/rc3512.py`) —
  abas/subtelas, corrida, registro preservado após bloqueio longo
  simulado, órfãos removidos, rolagem/clique após retorno, modal
  vazio × legítimo, planos, mapa, comunidade, configurações, temas,
  matriz 320/360/412px com fonte ampliada, zero erros de página.
- Regressões de lógica: 35.11 11/0, 35.10 22/0, 35.9 9/0, 35.8 9/0,
  Premium 99/0, comunidade 61/0, mapa RC35 23/0, RC34 falhas 20/0,
  treinos 29/0, vídeos 29/0.
- Regressão de navegador 35.11: 15 ok; única falha é a asserção da
  versão antiga (esperava 35.11, app está em 35.12).
- Não testado: aparelho físico, Firebase real, YouTube real,
  notificação/vibração real.

## Passos manuais e rollback

1. Publicar o conteúdo do ZIP enxuto (é o site inteiro: app + `/conheca`).
2. Abrir o app e conferir a versão **2027 RC 35.12**.
3. Testar no aparelho: bloquear a tela por alguns minutos com o app
   aberto (e também com registro/ficha aberta) e voltar — rolagem e
   clique devem responder sem perder o que estava aberto.
4. Nenhuma regra do Firestore para publicar nesta versão.

Rollback: republicar o ZIP da RC 35.11. Dados e formato não mudaram.
