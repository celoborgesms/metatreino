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

## 2. Montagem de musculação (nova)
- Sem montanha, sem bandeira, sem pessoa subindo.
- **Barra com anilhas** com um movimento leve de subir e descer.
- **"Sua ficha"** com os **treinos reais** do plano que acabou de ser gerado: letra, grupos musculares e dia. As linhas entram uma a uma conforme as etapas concluem.
- **Grupos musculares do plano** acendendo um a um.

## 3. Montagem de corrida (nova)
- Identidade diferente da musculação.
- **Percurso** desenhado conforme as etapas, com o **corredor** (silhueta) na ponta, em posição calculada sobre o traçado.
- **Marcas de distância** que acendem ao serem alcançadas.
- **Semana com as sessões reais** do plano: dias e altura proporcional à duração de cada sessão.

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
- **Musculação e corrida:**
  - cena própria em cada uma, sem nenhum elemento da montanha;
  - ficha (musculação) e semana (corrida) iguais ao plano real;
  - o título muda conforme as etapas e a cena avança junto;
  - termina, chama o fim uma única vez, some e **não altera o plano** (comparado antes e depois);
  - duas montagens seguidas não se atrapalham.
- Resultados na seção abaixo.

**Resultados (depois do ajuste, tudo de novo):**

| Suíte | Resultado |
|---|---|
| `rc18-etapa1.py` (FIT, sessão, semana, botões, conquistas, assistente) | 37 ok, 0 falha |
| `rc18-etapa2.py` (compartilhamento) | 26 ok, 0 falha |
| `rc18-etapas345.py` (com os testes novos de abertura e cenas) | 85 ok, 0 falha |
| `rc3.py` (regressão antiga, com PDF) | 99 ok, 0 falha |
| `navegador.py` (todas as abas e janelas, 3 larguras) | sem erros de JavaScript, sem página mais larga que a tela, sem ID repetido, contraste ok |

Os únicos erros de console são de rede bloqueada no ambiente de teste (fontes e clima).

## Depende de aparelho real
- Fluidez da abertura e das cenas num Android intermediário e no iPhone.
- Tempo real de abertura: com internet lenta, a cena final fica até o app carregar (máx. 9 s).
- Leitura das cenas em telas pequenas (testado em 393 px no navegador).
