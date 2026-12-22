# MetaTreino 2027 RC 36.15 — Etapa B: sistema visual

Base: RC 36.14 (cópia intacta em `backup-rc36.14.zip`). Nada foi publicado. Firebase e regras: nenhuma mudança. Motor de planejamento, IA, dupla, registros e histórico não foram alterados.

## 1. O que mudou

**Três temas, liberados para todos**
| Tema | Chave interna | Recebe quem usava |
|---|---|---|
| Noite (padrão) | `zepp` | Brasa, Clássico, AMOLED, Ametista, Aurora, Oceano |
| Cume | `ardosia` | Ardósia, Rubi |
| Dia (claro) | `areia` | Areia, Claro, Coral |

- As chaves antigas ficaram porque muitos pontos do app usam "zepp" e "areia" como reserva.
- A troca acontece na conta e no aparelho, com um aviso só. Brasa, Ardósia e Areia mudam de cara sem aviso, porque a chave é a mesma.
- Natal (1º/11 a 26/12) e Ano Novo (27/12 a 2/1) seguem com as regras de antes: entram sozinhos em 1º/12 e 27/12, e a escolha manual vale.
- O roxo saiu. "Todos os temas" saiu dos textos do Premium, no app e em `/conheca`.

**Cenário vivo** (`99999999-rc3615-b-cenario.js`)
- Uma camada única, sempre atrás das telas e sem toque. Substitui os desenhos de linha que passavam por cima de texto e botão.
- Acompanha o horário e o tempo real já usado pelo app (mesma consulta, nenhuma a mais): limpo, nublado, garoa, chuva, tempestade, névoa e neve. É o tempo de AGORA, válido por até 3 horas. Sem dado de clima, só o horário.
- Continua valendo a regra anterior: o clima no cenário é do Premium e depende da localização permitida.
- A trilha mostra a semana: um ponto por treino previsto, aceso quando feito.
- Natal: neve, luzes nas matas e um ponto de luz no cume. Se estiver chovendo de verdade, chove. Ano Novo: fogos e o ano. Junho e julho: varal de lâmpadas, bandeirolas de tecido e brasas. 1º/9 a 10/10: pétalas de ipê. Aniversário: confete. Prova e véspera: bandeira quadriculada.
- Economia: no máximo 30 quadros por segundo nas partículas; para com janela aberta, em outra aba, com a cena fora da tela ou o app em segundo plano. Respeita "reduzir movimento" e a chave "Fundo decorativo".

**Medidas e letra**
- Uma letra (Archivo, licença OFL), guardada no app. O app não consulta mais o Google Fonts.
- Letras em 10 tamanhos, nada abaixo de 12 px fora de gráficos e desenhos. Cantos unificados. Script: `fonte/escala.py`.
- Zoom com os dedos liberado.

**Marca e barra**
- O M de dois picos em todo o app e no ícone (192, 512, 180 para iPhone e versão mascarável separada).
- Barra: as mesmas cinco áreas, na mesma ordem, com a ativa preenchida. Sem o M em cima.

## 2. Testes

**Simulados (Chromium com Firebase falso):** `rc3615_e2e` 42/42; regressão de 270 telas (5 larguras, conta nova e antiga) sem problema; 36.14 75/75; 36.13 59/59; 36.12 53/53 (uma rodada anterior teve 2 falhas de tempo que não se repetiram em duas repetições); 36.11 44/44; IA no aparelho 47/47; `/conheca` 33/33; abertura sem internet ok.
**Automáticos de lógica:** 33 arquivos em Node, sem falha, incluindo 20 verificações do cenário.
**Contraste:** 16 telas em cada um dos 5 temas. Sobrou 1 rótulo no tema Natal ("Foco", 4,1:1, abaixo de 4,5:1). Texto sobre a paisagem foi conferido só a olho.
**Reais:** nenhum. Falta testar no Android: fluidez e bateria, ícone novo depois de instalar, clima com a localização ligada, teclado.

## 3. O que ainda não mudou

- Etapa C: janelas (fechar sempre visível, teclado, celular deitado, tablet) e avisos que cobrem botões.
- Etapa D: Início reorganizado, "Sua semana" completa e discreta, medalhas novas, ilustrações dos exercícios, gráficos, comunidade com toque duplo, repetições. A árvore do cartão "Natal em Movimento" ainda é a antiga.
- Etapa G: `/conheca` ainda tem as imagens e as cores antigas. No computador, o Início só recebeu o cenário.
- Abertura do app: ainda usa o desenho antigo de montanha e, na temporada, a cena de Natal antiga.

## 4. Para voltar

Republicar o conteúdo de `backup-rc36.14.zip`. Quem já trocou de tema fica com `zepp`, `ardosia` ou `areia`, que existem na 36.14 com as cores antigas.
