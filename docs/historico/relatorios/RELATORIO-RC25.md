# MetaTreino 2027 RC 25 — nova identidade visual

Só a RC 25 foi feita. A RC 26 não foi começada.

## Minha opinião sobre as sugestões da outra IA

Quase tudo valia a pena, e foi feito. Três pontos tratei de outro jeito:

- **A imagem anexada é azul e preta, mas o texto pede verde e dourado.** Segui o texto. Se você quiser o azul da imagem, ele vira um tema a mais em pouco tempo.
- **"Redesign completo" de todas as telas de uma vez** seria arriscado: são mais de 100 partes de código. Fiz pelo caminho seguro:
  - um tema novo;
  - uma camada visual comum, que só usa as variáveis do tema;
  - as mudanças de estrutura que tiram informação repetida (Início e Progresso).

  Nada foi reescrito por baixo, e nenhum dado mudou.
- **Desafios** já estavam separados em Desafio atual, Conquistas, Histórico e Em breve desde a RC 4. Mantive como está e não acrescentei conquistas.

## O que mudou

### 1. Tema MetaTreino (verde profundo, esmeralda e dourado)

- **Fundo:** verde quase preto (#06120d), com um brilho verde bem leve no topo.
- **Cartões:** verde um pouco mais claro, sem desfoque e sem sombra pesada.
- **Dourado** (#cfa95e) só onde é destaque: botão principal, item ativo, barra de progresso.
- **Esmeralda** (#4fc08d) para corrida e para resultados positivos.
- **Grátis**, primeiro da lista e no carrossel do cadastro.
- **Padrão para quem nunca escolheu tema.** Quem já escolheu um tema continua nele, inclusive pela conta em outro aparelho.
  - Atenção: quem nunca mexeu em tema e via o Zepp (padrão antigo) passa a ver o MetaTreino. O Zepp continua na lista.
- **Natal e Ano Novo:** não mudaram (cores, abertura, regras e "reduzir movimento").
- **Metamorfose:** não foi tocada.
- **Conquista especial:** não foi tocada.

### 2. Camada visual comum (todos os temas)

- Usa só as variáveis de cada tema; nenhuma cor fixa passa por cima da paleta.
- Números alinhados (tabulares).
- Títulos de seção no mesmo estilo.
- Seletor Musculação/Corrida em formato de segmentos.
- Treino de hoje com cantos mais arredondados, como peça principal.

### 3. Início

Nova ordem padrão: treino de hoje → prontidão (como na RC 21) → **Semana** → **Sua evolução e meta** → os outros cartões.

- **Cartão Semana (um só):**
  - os 7 dias, com ícone de musculação e de corrida;
  - feito = cheio, previsto = contorno, hoje = destacado, não feito = tracejado, descanso = "–";
  - num dia com musculação **e** corrida aparecem os dois;
  - "X de Y treinos" (mesma conta de antes), barra de progresso;
  - por modalidade: "Musculação 3 de 3 · Corrida 2 de 2 · 9,3 km";
  - tocar no dia abre o detalhe do dia;
  - leitor de tela: cada dia tem rótulo ("Qua: musculação feito").
- **Saíram** os anéis (com o texto que estourava) e a grade "Semana". As duas mostravam a mesma coisa.
- **Sua evolução e meta (compacto):** o exercício que mais evoluiu, com a % e o período, mais a meta de peso com a barra, se houver. Toca e abre "Sua evolução". Sem dados suficientes, o cartão não aparece.
- **Personalizar início:**
  - "Semana" aparece uma vez;
  - "Evolução e meta" entrou como bloco novo (pode esconder e mover);
  - quem já tinha reordenado o Início mantém a ordem;
  - quem tinha escondido os dois blocos antigos continua sem a Semana;
  - quem escondia só os anéis mas via a grade continua vendo a Semana.

### 4. Progresso em três perguntas

- **Estou ficando mais forte?** Sua evolução, mapa muscular, gráfico de evolução, recordes, calistenia.
- **Estou melhorando na corrida?** Corrida e Cardio.
- **Estou sendo constante?** Resumo, calendário, constância, metas, distribuição.

Os blocos são os mesmos de antes, só agrupados. Quem personalizou a ordem do Progresso não ganha as perguntas por cima. O histórico completo e o período informado (RC 24) continuam iguais.

### 5. Treinos, Desafios e Perfil

- **Treinos:** musculação e corrida já usam os mesmos cartões, botões e tipografia. Com o tema e a camada comum, ficaram com o mesmo visual. Não mexi nas telas de execução: são as mais testadas, e mudar a estrutura delas agora seria risco sem ganho claro.
- **Desafios:** só o estilo dos títulos.
- **Perfil:** o cartão do módulo cortava o botão "→ Corrida" em 320 px. Agora ele quebra a linha. Nada foi removido.

### 6. Avatares novos (24)

- **Desenho:** ilustração vetorial com volume (luz da esquerda, degradê no rosto e na roupa, olhos com íris e brilho). É SVG, então fica leve, nítido e com o próprio fundo, e funciona em qualquer tema.
- **Variedade:**
  - masculino, feminino e neutro;
  - 6 tons de pele;
  - 14 cabelos e coberturas (curto, topete, raspado, careca, black power, crespo, cacheado, longo, rabo de cavalo, coque, tranças, chanel, lenço, boné);
  - barba cheia e por fazer;
  - óculos, fone, faixa;
  - camiseta, regata, jaqueta.
- **Na tela de escolha:** "Coleção MetaTreino" e "Clássicos" (os 18 de antes).
- Ninguém perde o avatar escolhido; a foto continua funcionando.
- A escolha vai para a conta (`profile.avatar`), como antes, e aparece nos outros aparelhos.

## Arquivos alterados

| Arquivo | O que mudou |
|---|---|
| `index.html` | Cores do tema MetaTreino. No script do `<head>`: tema na lista válida, cor da barra, padrão, marca `__mtTemaInicial`. Versão. |
| `fonte/app-plus/9992-rc25-visual.js` | **novo**: tema, camada comum, Início (Semana, Evolução e meta), Progresso em 3 perguntas, Perfil em 320 px |
| `fonte/app-plus/9993-rc25-avatares.js` | **novo**: 24 avatares e a tela de escolha |
| `app-plus.js` | montado de novo |
| `fonte/app-plus/00-base-utilitarios-ganchos.js` | versão |
| `app.js`, `service-worker.js` | só a versão (2027-rc.25) |
| `testes/rc25.py` | **novo** (45 verificações) |
| `testes/rc3.py` | expectativa atualizada: o Início agora tem o cartão Semana, não os anéis (mudança pedida) |
| `NOTAS-DA-VERSAO.md`, `ROTEIRO-DE-TESTES.md`, `MAPA-DO-CODIGO.md` | documentação |

`firestore.rules` não mudou. Nenhum dado foi apagado nem migrado.

## Testes (navegador simulado, Chromium)

| Teste | Resultado |
|---|---|
| rc25 (novo) | 45 ok |
| rc24 | 32 ok |
| rc23 | 38 ok |
| rc22 | 43 ok |
| rc21-revisao | 36 ok |
| rc20-e2-assistente | 41 ok |
| rc20-e1-treino | 42 ok |
| rc19-sazonais | 44 ok |
| rc19-cupons | 79 ok |
| rc18-etapa1 | 37 ok |
| rc18-etapa2 | 26 ok |
| rc18-etapas345 | 72 ok |
| rc3 | 85 ok (1 expectativa atualizada, veja acima) |
| navegador.py | 0 textos com pouco contraste |

O rc25 confere, entre outras coisas:

- **Tema:**
  - aparelho novo abre no MetaTreino;
  - quem tinha tema continua nele;
  - em dezembro continua abrindo no Natal.
- **Contraste:** o cartão Semana passa de 4,5:1 nos **14 temas**.
- **Telas pequenas:** 320 px e 360 px sem rolagem lateral nas 5 abas.
- **Fonte grande:** com 125 %, o cartão Semana não estoura.
- **Avatares:**
  - os 24 geram SVG válido;
  - os ids de degradê não se misturam;
  - o avatar antigo continua marcado;
  - o novo é salvo e aparece no Perfil.

**Não testei em celular de verdade.** O roteiro para o aparelho está em `ROTEIRO-DE-TESTES.md`, seção "2027 RC 25".

## Achados no caminho

- **Corrigido aqui:** o `app.js` aplica o tema antes de o tema novo existir e, sem conhecê-lo, punha "Zepp". Além disso, o carrossel de temas do cadastro aplicava o tema quando parava de rolar, mesmo já fora da tela. Os dois foram corrigidos; o teste cobre o aparelho novo.
- **Não mexi (anterior a esta versão):**
  - no plano de corrida, o quadro "Distância" do treino aparece vazio quando o treino é por tempo;
  - o tema Ano Novo fica quase igual ao Natal no Início.

  Posso tratar numa próxima etapa.

## Prévias

- `previa-rc25-temas.png`: Início nos 14 temas
- `previa-rc25-inicio.png`: musculação, corrida e 320 px
- `previa-rc25-treinos.png`: musculação e corrida
- `previa-rc25-progresso.png`: 390 e 320 px
- `previa-rc25-desafios-perfil.png`
- `previa-rc25-avatares.png`: os 42 avatares e a tela de escolha no tema escuro e no claro

Aguardando sua autorização para a RC 26.
