# Relatório 2027 RC 12

## Etapa 1 — temas Ardósia e Natal

### Arquivos
- `index.html`:
  - variáveis dos dois temas, ao lado de Ametista e Coral;
  - ajustes de identidade (`html[data-theme=...]`);
  - script inicial: lista de temas, cor da barra do sistema e regra da temporada, para não piscar a cor errada ao abrir.
- `fonte/app-plus/87-rc12-temas-natal-ardosia.js` (nova):
  - `natalTemporada(d)`, que usa o fuso America/Sao_Paulo;
  - `temaVisivel`, `temaForaNatal`;
  - ganchos em `applyTheme`, `currentTheme` e `setTheme`;
  - inclusão em `TEMAS_GRATIS`, `TEMAS_NOTURNOS` e `TEMA_ORDEM_CAD`;
  - enfeites `#natal-orn` e o acréscimo à `cenaInicio`.
- `fonte/app-plus/45`: o carrossel filtra os temas com `temaVisivel`.
- `fonte/app-plus/36`: textos do plano Básico.

### Regra da temporada
- Disponível quando o mês é 11 ou 12, ou no dia 1º/1, na data de Brasília.
- A escolha "natal" continua guardada (no aparelho e em `state.prefs.tema`).
- Fora da temporada, aplica `temaForaNatal()`: o tema que a pessoa usava antes de escolher o Natal (guardado em `state.prefs.temaForaNatal` e no aparelho), se liberado para o plano dela; senão, Brasa.

### Contraste (WCAG, medido no teste)
| Par | Mínimo exigido |
|---|---|
| texto × fundo e × cartão | 7:1 |
| texto secundário × cartão | 4,5:1 |
| legenda × cartão | 3,5:1 |
| texto do botão × botão | 4,5:1 |
| cores de destaque, sucesso e erro × cartão | 3:1 |

Os dois temas passam.

### Testes
- `testes/rc12-temas.py`: 21 ok.
- Regressão: RC 11, 10, 9, 8, 7, 6, 5 e 4; beta39, 46, 51, 54, 55 e 58; acabamento; sincronização; semana. Todas ok.
- `rc3` mantém a falha antiga de ambiente ("tema da conta A"), que já existia antes.

Testado em navegador simulado (Chromium, 360 e 412 px); não em aparelho real.

## Etapa 2 — barra do modo de edição

### Causa
O `#ed-barra` usava `background:var(--surface)`, que é rgba (0,86–0,9) em quase todos os temas. Com a barra fixa sobre os blocos, o texto dos cartões aparecia através dela. Além disso, a barra ficava 96 px acima do rodapé e cobria uma faixa da lista.

### Correção (parte 85)
- Fundo: `linear-gradient(var(--surface-2),var(--surface-2)), var(--bg)`. O `--bg` é opaco em todos os temas, então o resultado é sólido.
- A barra fica encaixada em `bottom:0` (com área segura do aparelho). `#tabbar` e `#ma-fab` saem enquanto edita, só no celular: no computador a barra é um painel à direita.
- `--ed-h`: a altura real da barra vira o `padding-bottom` do `.wrap`.
- Instruções em duas linhas, com ícones. Botões secundários numa linha; Concluir largo embaixo.
- ✕ de 30 px com anel `--border-strong` e área de toque ampliada. Nos temas claros, fundo escuro.
- O "engolir clique" depois de arrastar ou do toque longo agora vale só dentro de `#scr-home` e `#scr-perf`.

### Testes
- `testes/rc12-cards.py`: 41 ok. Cobre:
  - 1, 2 e 3 blocos em 360 e 412 px;
  - último bloco acima da barra e todos os ✕ tocáveis (`elementFromPoint`);
  - botões sem texto cortado;
  - esconder, Desfazer, arrastar, Padrão logo depois do arraste, último bloco protegido e Concluir;
  - contraste da barra e do ✕ nos 12 temas.
- `testes/rc10-cards.py`: o teste ganhou esperas pela inércia da rolagem simulada e pela janela "Treino concluído", que o deixavam instável sob carga. O comportamento do app nesses pontos não mudou.

## Etapa 3 — desafio apagado, avatares e pisca-pisca

### Desafio apagado (parte 88)
- **Causa:** `apagarEventoAdmin` apagava só `desafiosTematicos/{id}`. O registro `state.eventos['adm-{id}']` do aluno continuava; `openHistoricoEventos` lista tudo o que está em `state.eventos`, e sem data de fim no passado ele aparecia "em andamento".
- **`loadEventosCustom`:**
  - lê com `get({source:'server'})`;
  - só quando a lista vem do servidor (e com rede), guarda os ids existentes (inclusive os desativados) e chama `mtLimpaEventosOrfaos()`.
- **`mtLimpaEventosOrfaos`:**
  - só mexe em chaves `adm-` que não existem mais e não foram concluídas;
  - personalização: migra a inscrição para `substitui`;
  - apaga a inscrição, a recusa e a participação do próprio aluno;
  - grava `state.eventosApagados[key]`, uma marca sincronizada pela conta (descartada depois de 400 dias).
- **`checkEventos`:** também aplica as marcas vindas de outro aparelho (`mtAplicaEventosApagados`).
- **`todosEventos`:** ignora desafios do administrador marcados como apagados, para que um aparelho com a lista antiga em cache não mostre nem inscreva de novo (a inscrição automática da parte 51 usa essa lista). Sem essa marca, o teste com dois aparelhos mostrou o desafio voltando.
- **Painel:** lista os participantes antes de apagar e mostra o resumo na confirmação. Depois de apagar, tenta remover as participações em andamento.
  - Pelas regras atuais, só o dono do app pode apagar participações de outros. Para os outros administradores, a falha é ignorada e cada aluno apaga a própria ao abrir o app.
  - As regras não mudaram.

### Imagem do perfil (parte 88 + uma linha no `app.js`)
- `profile.imgModo` (`foto` | `avatar` | `nenhuma`) e `profile.avatar`. Contas antigas: foto se houver, senão a inicial.
- `renderAvatar` (Início, Perfil, computador) e a ficha do aluno no painel (`mtAvatarDoPerfil`) seguem a escolha.
- Foto: mesmo recorte e redução de antes (160 px, JPEG). `onPhotoPicked` agora abre a prévia em vez de salvar direto.

### Pisca-pisca (parte 87)
- As 7 luzes do fio e a estrela piscam por opacidade e escala, via CSS, sem JavaScript por quadro.
- `prefers-reduced-motion` desliga. O navegador pausa animações em segundo plano.

### Testes
- `testes/rc12-desafios-avatares.py`: 38 ok. Cobre:
  - participação ativa → exclusão pelo painel → some do Histórico, de Desafios e do Início;
  - medalha concluída preservada; calendário intacto; órfão antigo limpo; offline não limpa;
  - personalização migra; recarregar não traz de volta;
  - foto, avatar e "Sem imagem" com prévia; troca com confirmação; foto guardada preservada; apagar com confirmação; persistência em 360 e 412 px.
- `testes/rc12-dois-aparelhos.py` (`python3 testes/rc12-dois-aparelhos.py . [porta]`): 15 ok, com nuvem simulada, celular, computador e administrador. Cobre:
  - remoção chega ao celular aberto e não volta quando ele salva de novo;
  - avatar e foto passam de um aparelho ao outro;
  - sair, limpar o aparelho e entrar mantém a escolha.
- `testes/rc12-temas.py`: 23 ok (agora inclui o pisca-pisca e "reduzir movimento").
- Regressão:
  - RC 4 a 11; beta39, 46, 51, 54, 55 e 58; acabamento;
  - regras 61; sincronização 18; semana 34; dois-aparelhos 20; corrida; troca.
  - Todas ok. `rc3` mantém a falha antiga de ambiente.

Testado em navegador simulado; não em aparelho real.
