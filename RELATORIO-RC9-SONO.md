# Relatório — MetaTreino 2027 RC 9 · Atualização 1: sono

Escopo: só o módulo de sono, mais uma correção mínima de estabilidade encontrada pelos testes (item 5). Versão trocada uma vez (2027-rc.9). Regras do Firestore sem mudança. Sem migração: nenhum registro antigo é apagado ou reescrito.

## 1. Qualidade sugerida (regra única: `sonoQualSugerida`, parte 76)
- **Entrada:** duração líquida da noite (minutos inteiros, `sonoMinDe`), tempo acordado (`acor`) e tempo na cama (quando há os dois horários).
- **Duração:** < 5 h Péssima · 5–6 h Ruim · 6–7 h Razoável · 7–10 h Boa · > 10 h Razoável.
- **Interrupções:** 45 min ou mais acordado, ou eficiência abaixo de 85%, descem um nível. Nunca sugere "Ótima".
- **Gravação:** sem escolha, grava `q5` + `qs:1` ("sugerida") e **não** grava `q`. Assim a regra de noite ruim (`sonoRuim`) continua usando só o que a pessoa informou e a duração, como antes.
- **Escolha da pessoa:**
  - tocar na sugerida ou escolher outra vira resposta informada (sai `qs`, entra `q`);
  - marcar e desmarcar = sem qualidade;
  - a linha rápida da manhã também conta como resposta (`sonoSalvar` tira `qs`).
- **Disposição:** nunca preenchida automaticamente.
- **Campo novo:** só `qs` (indicador). Nenhum campo duplicado.

## 2. Cochilos
- Separados da noite (`state.sono.c`, RC 8): horário e duração.
- **Recuperação:** `sonoSinal` cita o cochilo do dia no aviso de noite curta, sem somar nem mudar a classificação.
- **Análise** (`sonoCochAnalise`, 30 e 60 dias): frequência, curtos (≤ 30 min) × longos, duração média e horário típico (mediana).
- **Relação com a noite seguinte:** só com 4+ noites depois de cochilo longo (> 45 min) ou começado depois das 16 h, e 4+ noites depois de dia sem cochilo. Mostrada como associação. Nenhum cochilo é chamado de prejudicial.

## 3. Análise do sono (parte 81)
- Novo: tempo acordado (noites com interrupção, média e % do tempo na cama, só nas noites com os dois horários).
- Novo: contagem de qualidades respondidas × estimadas.
- Mantido: médias por semana e mês, regularidade, distribuição de qualidade e disposição, e sono × atividade (musculação, corrida, caminhada, bike) com os mínimos de dados e a ressalva de que não prova causa.
- **Gráfico:** barra mais clara = qualidade sugerida; losango no alto = dia com cochilo.
- **Histórico:** "(sugerida)", "Z min acordado" e "+ cochilo".

## 4. Compatibilidade
- Noites antigas (`q`, `q5`, `h`, `min`, `dor`/`aco`) leem igual, e nenhuma vira "sugerida".
- A junção entre aparelhos (`mtSonoMescla`) já leva o registro inteiro: `qs` vai junto.

## 5. Correção de estabilidade (achada nos testes, fora do sono)
O `renderRestDay` (app.js, RC 4) usava `mtEsc`, que só existe depois de carregar o `app-plus.js`. Se o login voltasse entre os dois arquivos num dia de descanso, a Home dava erro.

Correções:
- `escHtml` (do próprio app.js) nesse trecho;
- uma versão mínima de `mtEsc` no `index.html`, antes do app.js. A versão do `app-plus.js` substitui essa.

## Testes (navegador simulado, não aparelho real)
- **Novo `testes/rc9-sono.py`: 25/0.** Cobre:
  - registros antigos sem mudança;
  - sono passando da meia-noite (23:47 → 06:58 = 7 h 11) e com tempo acordado;
  - registro só pela duração;
  - sugestões (curta, longa, interrompida; nunca "Ótima");
  - gravar sugerida, reabrir, confirmar, escolher outra, desmarcar, linha da manhã;
  - cochilo curto e longo; aviso de recuperação sem somar;
  - análise com e sem dados suficientes; dia sem cochilo;
  - gráfico e histórico.
- **Suítes anteriores:**
  - `rc8.py` 17/0, `rc7.py` 10/0, `rc6.py` 19/0, `rc5.py` 23/0, `rc4.py` 93/0, `beta39.py` 94/0;
  - `sincronizacao.js` 18/0, `regras.js` 61/0;
  - `rc3.py` 98/1, a mesma falha do ambiente de teste que já aparecia no RC 4. Uma falha nova que apareceu nesta rodada foi corrigida (item 5).

## Limitações
- **Faixas da sugestão:** são uma estimativa simples (duração e interrupções), não medem sono profundo nem ciclos. O texto diz isso.
- **Comparação cochilo × noite:** precisa de algumas semanas de registros para aparecer.
- **Sem aparelho real:** nada foi testado em aparelho real.
