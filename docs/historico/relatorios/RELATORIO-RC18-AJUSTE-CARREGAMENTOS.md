# Relatório — RC 18, ajuste visual dos carregamentos

Atualização incremental da RC 18. Só os carregamentos mudaram. A versão continua `2027-rc.18`: não foi trocada, para não disparar outra atualização antes da sua autorização. Se quiser publicar como versão nova, rode `python3 fonte/montar.py --versao 19` (ou peça a troca).

## Onde estavam os carregamentos (RC 18)
Tudo está na parte `fonte/app-plus/97-rc18-abertura-navegacao.js`:
- **Abertura:** `mtAbertura()` (cena `MT_ABERTURA_SVG`) e o CSS `#mt-abertura` / `.ab-*`.
- **Montagem do plano:** o embrulho de `runBuildingScreen`, que usava a cena da montanha `MT_ETAPAS_CENA`, e o CSS `.mt-etapas` / `.et-*`.
  - A tela base, as etapas e os tempos continuam nas partes antigas (08, 25, 43 e 44), sem mudança.
- **Relatório PDF:** `mtEtapasAbrir` e o embrulho de `arqGerarPDF`. **Não mudaram:** continuam com a montanha, como identidade geral.

## Arquivos alterados
- `fonte/app-plus/97-rc18-abertura-navegacao.js`: só os trechos da abertura e da montagem do plano, mais o CSS deles.
- Observação: entre a entrega anterior e este ajuste, a parte 97 apareceu alterada por fora (um layout "o plano sendo composto", às 10:20) que não fazia parte do que entreguei. Foi substituído pela Metamorfose; a versão alterada ficou guardada à parte, caso seja sua.
- `app-plus.js`: remontado (partes 00–94 e 95, 96, 98, 99 idênticas).
- `testes/rc18-etapas345.py`: testes novos da abertura e das cenas.
- `MAPA-DO-CODIGO.md` e `ROTEIRO-DE-TESTES.md`: atualizados.
- Não mudaram: `app.js`, `index.html`, `service-worker.js`, o `firestore.rules` e as partes 95, 96, 98 e 99.
  - Isso inclui motor, cálculos, planos, FIT, compartilhamento, Meta Assistente, sono, alimentação e Firestore.

## 1. Inicialização
- A animação é a mesma (montanha, bandeira e M), só com o tempo distribuído. **Dura ~2,5 s:**
  - montanha desenhada entre 0,3 e 1,2 s;
  - mastro em 1,3 s, bandeira em 1,65 s e o M em 2,05 s.
- **Não é interrompida:** durante a animação, o toque não corta. Depois que ela termina, um toque sai.
- **App já pronto** (login resolvido): transição suave de 0,6 s (some e amplia levemente) logo depois da animação, sem espera a mais. Total visível ≈ 3,1 s.
- **App ainda carregando:** a cena final fica parada (só o "METATREINO" respira de leve) até o carregamento real terminar. O teste é `window.__mtOk` e o fim do `restaurando`.
- Limite de 9 s: o diagnóstico de abertura do `index.html` só entra aos 16 s.
- Continua igual: aparece só ao abrir o app (não ao trocar de aba nem ao recarregar na mesma sessão); não aparece com "reduzir movimento" nem com descanso do cronômetro em andamento.

## 2 e 3. Montagem do plano — "Metamorfose" (refeita depois do retorno do aluno)
A primeira versão (barra + ficha / boneco correndo) foi descartada: o boneco ficou infantil e a barra solta ficou pobre.

**Conceito:** um único traço contínuo, fino e luminoso, que se transforma de um objeto do esporte em outro a cada etapa real — a mesma ideia da bola que vira outra bola. Sem boneco, sem cenário, sem montanha. No fim, o traço vira o **M** do MetaTreino, que se preenche, e o nome METATREINO se fecha (letras se aproximando) com o resumo real do plano.

- **Musculação:** anilha → halter → ficha de treino → kettlebell → barra → **M**. Fecho: "Sua ficha está pronta · 3 treinos · 22 exercícios · 64 séries" (números do plano gerado).
- **Corrida:** pino de meta → tênis → pista → cronômetro → (batimento, quando há etapa de histórico) → **M**. Fecho: "Seu plano de corrida está pronto · 2 sessões por semana · 12 semanas".
- O objeto de cada etapa vem do **tipo real** da etapa (objetivo, exercícios, dias, séries, nível, terreno…), nunca repete o anterior.
- **Uma coisa por vez:** um título curto da fase + o texto real daquela etapa, trocando com transição; embaixo, um ponto por etapa real (o atual alongado). Sem lista, sem porcentagem.
- **Tempo:** ~1,7 s por etapa e ~2,6 s de assinatura (≈ 10–12 s no total). A tela base do app continua rodando por baixo, invisível, com as mesmas etapas e o mesmo fim; o app só segue para o Início quando as duas terminaram. Limite de segurança: 25 s.
- **Leve:** um caminho SVG de 120 pontos interpolado por quadro (easeInOutCubic) — nenhuma imagem, nenhuma biblioteca. Com "reduzir movimento", as formas trocam sem animar.
- Fica na mesma identidade da abertura (traço na cor do tema, fundo escuro com brilho suave, METATREINO espaçado), mas com finalidade própria.

## Etapas e mensagens (as duas modalidades)
- **As etapas continuam as reais** (`buildingSteps`, mesmas regras e mesmos tempos de leitura de antes).
- Cada etapa ganhou um título curto, pelo tipo dela:
  - musculação: "Selecionando os exercícios", "Organizando a rotina da semana", "Distribuindo os grupos musculares", "Organizando séries e repetições", "Analisando seu histórico de treinamento", "Preparando seu treino";
  - corrida: "Avaliando seu nível e sua evolução", "Ajustando distâncias e intensidades", "Organizando os treinos da semana", "Alinhando o plano com a sua prova", "Analisando seu histórico de corrida", "Preparando seu planejamento".
- Embaixo do título fica o texto real da etapa (ex.: "Dividindo em 3 treinos: Seg, Qua, Sex").
- "Analisando seu histórico" só aparece quando essa etapa existe de verdade (plano recriado com histórico). Num plano novo, ela não aparece.
- Uma mensagem por vez, sem porcentagem (o contador é de etapas reais). No fim: "Plano pronto" e "3 treinos na sua ficha" ou "2 sessões por semana".

## Problema encontrado e corrigido
- O limite de segurança da tela de montagem (RC 18) era por tela, não por montagem.
- Duas montagens seguidas (ex.: musculação e logo depois corrida) faziam o limite da primeira fechar a segunda no meio.
- Agora cada montagem tem o próprio identificador.

## Testes
`testes/rc18-etapas345.py`, partes 3.1 e 3.2a:
- **Abertura:**
  - inteira aos 1,75 s;
  - o toque não corta;
  - com o app pronto, sai logo depois da animação;
  - com o app carregando, espera e sai quando carrega;
  - com um carregamento que não termina, sai sozinha no limite de 9 s;
  - não aparece com reduzir movimento nem com descanso em andamento;
  - não repete ao trocar de aba nem ao recarregar.
- **Musculação e corrida (Metamorfose):**
  - tela própria por cima, sem montanha, bandeira, boneco ou cenário;
  - uma etapa por vez, o título muda conforme as etapas reais e o traço vira formas diferentes;
  - um ponto por etapa real, nenhuma porcentagem; final com o M, METATREINO e o resumo real;
  - o fim só é entregue depois da assinatura; limite de 25 s testado;
  - termina, chama o fim uma única vez, some e **não altera o plano** (comparado antes e depois);
  - duas montagens seguidas não se atrapalham.
- Resultados na seção abaixo.

**Resultados (depois da Metamorfose, tudo de novo):**

| Suíte | Resultado |
|---|---|
| `rc18-etapa1.py` (FIT, sessão, semana, botões, conquistas, assistente) | 37 ok, 0 falha |
| `rc18-etapa2.py` (compartilhamento) | 26 ok, 0 falha |
| `rc18-etapas345.py` (abertura + Metamorfose + demais itens) | 91 ok, 0 falha |
| `rc3.py` (regressão antiga, com PDF) | 99 ok, 0 falha |
| `navegador.py` (todas as abas e janelas, 3 larguras) | sem erros de JavaScript, sem página mais larga que a tela, sem ID repetido, contraste ok |

Os únicos erros de console são de rede bloqueada no ambiente de teste (fontes e clima). Prévias em GIF (gravadas do app, 360 px): `previa-carregamento-musculacao.gif` e `previa-carregamento-corrida.gif`.

## Depende de aparelho real
- Fluidez da abertura e das cenas num Android intermediário e no iPhone.
- Tempo real de abertura: com internet lenta, a cena final fica até o app carregar (máx. 9 s).
- Leitura das cenas em telas pequenas (testado em 393 px no navegador).
