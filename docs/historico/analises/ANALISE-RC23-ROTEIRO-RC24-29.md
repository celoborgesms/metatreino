# MetaTreino — análise da RC 23 e roteiro RC 24 a RC 29

Feita em 05/12/2026, conferindo o **código real** (não os relatórios), com o app rodando no navegador com dados simulados.

## 1. Como o app está organizado hoje (o que importa para as próximas etapas)
| Peça | Onde fica | Observação |
|---|---|---|
| Treinos, plano, cargas, preferências | 1 documento por aluno no Firestore (`usuarios/{uid}`, campo `estadoApp`) + cópia no aparelho | Limite do Firestore: 1 MB por documento. A semente de teste com 3 semanas ocupa ~22 KB. |
| Registros com mais de 90 dias | **Nuvem**, subcoleção `usuarios/{uid}/arquivo` (1 documento por semestre: `2026-1`, `2026-2`) | Guarda as séries completas. É lido **só quando a pessoa pede** (Histórico completo, Relatório, Sua evolução), 2 leituras por ano de histórico. |
| Resumo por exercício (2 anos) | `state.progResumo` → arquivo depois de 730 dias | Só carga máxima, volume e repetições por sessão, sem série a série. |
| Backup | Perfil › Conta e dados (`exportMyData`), com restauração (`_mtRestauraBackup`) | Inclui o arquivo. A restauração **substitui** os dados atuais (não mescla). |
| Esforço pós-treino (1–10) | `history[].rpe` na sessão (vai junto para a nuvem e o arquivo) | Detalhes na seção 3. |

## 2. Dependências e riscos por etapa
| Etapa | Arquivos envolvidos | Depende de | Risco principal |
|---|---|---|---|
| **RC 24** Confiabilidade | 999 (evolução), 998 (ficha assistida), 990 (abertura sazonal), nova 9991 (esforço repetido) | arquivo anual (`arqDados`), histórico | Baixo: só cálculo e textos. Nada é gravado de novo. |
| **RC 25** Visual | Início (partes antigas + 994 prontidão + 999 peso + 993 assistente), Treinos (992), Progresso (999 + antigas), Desafios, Perfil | personalizações salvas (`inicioOcultos`, ordem do Início, `progressoMod`) | Médio: a personalização do aluno precisa continuar valendo. As telas antigas são das partes 01–90 (fora de `fonte/`); a mudança é feita por camadas por cima, como até aqui. |
| **RC 26** Metas de desempenho | nova parte; usa `mt1rm`/evolução (999), recordes de corrida, `metaPeso` (994) | RC 24 (força estimada confiável) | Baixo. Os dados ficam no documento principal (são poucos). |
| **RC 27** Carga combinada | motor de recuperação (98 + antigas `_motCalc`), prontidão (994), plano de corrida, Minha ficha (997/998) | RC 24 (esforço), RC 26 (metas, se houver conflito) | Médio: precisa **sugerir** sem mudar sozinho. A troca de dias/intensidade usa o mesmo "antes/depois + Aplicar + Desfazer" da ficha assistida. |
| **RC 28** Armazenamento | arquivo (`arq*`), backup/restauração | — | **Alto** se mexer nos dados. Proposta abaixo: não migrar nada. |
| **RC 29** Comparação de longo prazo | 999 + arquivo + corrida | RC 24 + RC 28 | Baixo. |

## 3. Respostas da auditoria (RC 24)
**2.1 Histórico completo na evolução:** confirmado. A tela usava só `state.progress`, ou seja, os últimos 90 dias.
- **Corrigido:** passa a usar `arqDados()` (arquivo anual + aparelho, sem duplicar).
- O arquivo é carregado **só quando a pessoa toca** em "Incluir o histórico completo". Custa 2 leituras por ano de histórico e não é baixado a cada abertura.
- Sem o arquivo, a tela diz "Considerando os últimos 90 dias (desde dd/mm/aa)" e nunca "desde o início". Com o arquivo, diz "Período considerado: dd/mm/aa até hoje, com o arquivo anual".
- Pausa de 4 semanas ou mais entre sessões de um exercício aparece no próprio exercício.

**2.2 Equilíbrio:** confirmado. O cálculo dividia por 4 sempre.
- **Corrigido:** divide pelo número de **semanas com treino** nas últimas 4.
- Com menos de 2 semanas treinadas, não classifica nenhum grupo e explica o motivo.
- O destaque "abaixo da faixa" continua só para os grupos grandes.

**2.3 Semanas da ficha assistida:** confirmado. Contava semanas de calendário.
- **Corrigido:** conta **semanas efetivas**, ou seja, semanas com pelo menos uma sessão de musculação.
- **Recuperação:** 6 semanas efetivas desde a ficha ou desde a última recuperação. Uma **pausa de 10 dias ou mais** funciona como descanso e zera a contagem, então não se propõe recuperação logo na volta.
- **Renovar:** 8 semanas efetivas. Pausas não contam, mas também não zeram.
- O plano automático (fases e periodização) **não foi mexido**.

**2.4 Força estimada (Epley):**
- Só séries de **1 a 12 repetições**. Acima disso a fórmula superestima; essas séries aparecem como "maior carga registrada", separada da estimativa.
- **Começo** = a melhor das 2 primeiras sessões, para que um primeiro dia ruim não infle o ganho. **Agora** = a melhor das 3 últimas.
- Só aparece com **3 sessões ou mais em 21 dias ou mais**.
- **Confiança boa** com 6 sessões ou mais em 6 semanas ou mais. Abaixo disso, aparece "poucos registros" e o % arredondado de 5 em 5 com "≈".
- Ganho acima de 30% nas primeiras 6 semanas de musculação recebe a nota "parte do ganho é aprendizado do movimento".
- O texto diferencia "força estimada" de "carga máxima testada".

**2.5 Feedback pós-treino** (o "Qual foi o esforço do treino?", de 1 a 10, ao salvar a musculação):
| Pergunta | Resposta (conferida no código) |
|---|---|
| Onde fica salvo | Na sessão: `history[].rpe` (e `feel`, derivado). Vai para a nuvem e para o arquivo anual. |
| É recuperado nas próximas sessões? | Sim: a dica de carga procura a sessão em que aquele exercício foi feito por último. |
| Influencia a progressão? | Sim, **por exercício**: esforço ≤ 7 libera subir; ≥ 9 com repetições caindo em 2 sessões manda −10%; 9–10 na última sessão manda manter. |
| Influencia a análise de esforço? | Sim: prontidão (2 últimas sessões 9+ → "manter cargas"), motor de recuperação (esforço seguido) e ritmo da corrida (feedback próprio). |
| O Meta Assistente considera? | Sim, pelo motor e pela prontidão, além de "grupo que mais pesa" e padrões de recuperação. |
| Adapta o planejamento? | Só por sugestão aceita (modo leve, dor etc.). Nada muda sozinho. |

- **O que faltava:** o padrão do **treino** (A, B…) ficar no limite várias vezes. A dica do exercício olhava só a sessão em que ele foi feito; se depois disso o mesmo treino ficou em 9 e 10, ela ainda podia mandar subir.
- **RC 24:** "treino no limite" = 2 das 3 últimas sessões daquele treino em 9–10, com a última em 8 ou mais e de no máximo 21 dias atrás. Uma resposta isolada não conta.
  - Nesse caso, a dica "suba a carga" vira "mantenha a carga hoje", com os números.
  - O Meta Assistente comenta uma vez por semana, com chave própria na Iniciativa.
  - **Nenhum formulário novo.**

**Achado extra (você relatou):** a abertura de Natal aparecia às vezes em outros temas.
- **Causa:** antes do login, o aparelho ainda não sabe que você escolheu "manter meu tema" (essa escolha vem da nuvem). A troca automática para o tema de Natal acontecia ao abrir, a abertura saía de Natal, e logo depois o login devolvia o seu tema.
- **Corrigido:** a abertura da temporada só aparece se o app **já abriu** no tema da temporada.

**Limite que continua:** num aparelho que nunca guardou tema nenhum (instalação nova em dezembro), o app abre no tema da temporada até o login trazer o seu. Isso é intencional para quem é novo.

## 4. Minhas opiniões sobre as próximas etapas (antes de fazer)
**RC 25 — aba "Tudo | Musculação | Corrida": eu não faria uma terceira aba.** Como você disse, a semana combinada apareceria repetida.

Proposta:
- **Início** fica com a visão integrada: treino de hoje (da modalidade que for), prontidão e uma única **"Semana"** com musculação e corrida juntas (ícone e cor por modalidade).
- **Treinos** continua com a troca Musculação ⇄ Corrida que já existe, mostrando só a execução daquela modalidade.
- **Progresso** responde às três perguntas: "mais forte?", "melhorando na corrida?", "constante?". O calendário fica só aqui.

**Indicador circular do Início:**
- Os anéis concêntricos (treinos, séries, semanas) com texto dentro são o que estoura em telas pequenas, e repetem o card "Semana" logo abaixo.
- Eu juntaria os dois num cartão só: a fileira de dias da semana (com modalidade e feito/faltou) e **uma** barra "4 de 5 treinos".
- Sem anel, não há texto para estourar. Se você preferir manter o anel, eu o refaço com o texto num círculo interno de tamanho fixo e proporcional.

**RC 26 — Metas:** de acordo. Uso a força estimada da RC 24 (com o nível de confiança) e os recordes de corrida que já existem. A previsão só aparece com 4 pontos ou mais em 3 semanas ou mais.

**RC 27 — Carga combinada:** vale a pena, mas começando pelo caso mais comum e claro: **pernas pesado e corrida forte em dias seguidos**. Usa o mesmo fluxo da ficha assistida (o que foi identificado, os registros, antes/depois, Aplicar / Agora não / Não sugerir / Desfazer). No plano automático, mexe só na **intensidade do dia** (corrida leve no lugar da forte), nunca troca dias sozinho.

**RC 28 — Armazenamento: recomendo manter na nuvem, que é a alternativa A, praticamente como já está.**
- **Custo:** o arquivo já sai do documento principal e fica em 2 documentos por ano por aluno. Pela minha estimativa (1 a 2 KB por sessão), um aluno que treina muito gera em torno de 0,3 a 0,6 MB por ano de arquivo. O plano grátis do Firestore tem 1 GB de armazenamento, o que dá para milhares de alunos-ano. A leitura acontece só quando a pessoa pede.
- **Arquivar só no aparelho (B) economiza muito pouco** e traz o risco real de perder o histórico ao trocar de celular, limpar o navegador ou desinstalar. Para um app que vende "ver a sua evolução", perder o histórico é o pior cenário.
- **O que eu faria na RC 28:**
  - backup **versionado** com verificação de integridade;
  - importação que **mescla sem duplicar**, em vez de substituir tudo como hoje;
  - aviso para baixar o backup de vez em quando;
  - um painel "quanto ocupo na nuvem".
- **Se um dia o custo aparecer**, o primeiro passo é compactar ainda mais o arquivo dos anos antigos (alternativa C), não tirar da nuvem.

**Premium:** concordo com a lista. Pelo custo, que é zero em todos, a divisão justa é:
- **Grátis:** treinar, registrar, histórico completo, recordes, plano automático, Minha ficha, prontidão, destaque da evolução e o assistente básico.
- **Premium:** análises (evolução completa, equilíbrio, comparação de períodos), metas com previsão, ficha assistida, carga combinada com sugestões e relatórios.
