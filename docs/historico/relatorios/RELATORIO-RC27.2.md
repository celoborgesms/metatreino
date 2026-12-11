# MetaTreino 2027 RC 27.2 — Semana com calistenia e híbrido

Correção pedida depois dos testes da RC 27.1 (prints de 06/12). Tudo da RC 27.1 continua igual (exclusão de conta e aniversário: `RELATORIO-RC27.1.md`).

## O problema
Nos planos **Híbrido** e **Calistenia**, a Semana do Início:
- mostrava "–" nos dias de calistenia (no híbrido: segunda e o lado da força no domingo; na calistenia: todos os dias de força);
- contava só a parte de academia ("Musculação 0 de 2" num plano de 4 dias);
- na calistenia pura, nem aparecia a legenda da força ("Corrida 0 de 3" sozinha).

**Causa:** o cartão da Semana (parte 9992, RC 25) filtrava as sessões marcadas como calistenia (`!w.cali`). O total ("0 de 7 treinos") já estava certo; só o desenho dos dias e a contagem da força estavam errados.

## A correção (parte 9992)
- Cada dia mostra o desenho da sua divisão: **halter** = musculação, **pessoa na barra fixa** = calistenia (ícone novo, no mesmo traço dos outros), **corredor** = corrida.
- Dia com força + corrida: o círculo cortado usa a metade da calistenia quando a sessão é de calistenia.
- A legenda leva o nome do plano: **Musculação / Híbrido / Calistenia "x de 4"**, somando as sessões de calistenia.
- A lista do dia com duas atividades diz "Calistenia" quando é calistenia.
- Treino de calistenia feito aparece preenchido como qualquer outro.

Prévia: `previa-rc271-semana-calistenia.png` (musculação, híbrido e calistenia, na mesma semana do seu print).

## Metamorfose
Conferido no código: a Metamorfose é **a mesma** para Musculação, Híbrido e Calistenia — os três usam os objetos de academia (anilha, halter, barra, kettlebell e ficha). Não mexi nela (regra: preservar a Metamorfose).

## Testes (navegador simulado; nenhum teste em aparelho físico)
`testes/rc271-semana-calistenia.py`: 11 ok, 0 falhas — os três planos, ícone de cada dia, legenda, total e a lista do dia.
Regressão completa: **815 verificações, 0 falhas** (+ varredura do navegador sem problemas) — `RESULTADOS-TESTES-RC27.2.txt`.

## Versão
2027 RC 27.2 (app.js, service-worker.js, index.html, parte 00), para os aparelhos baixarem a atualização.
