# Relatório — MetaTreino 2027 RC 29.1

Base: RC 29 (preservada intacta no ZIP `MetaTreino-2027-RC29.zip` para rollback). Mudanças em 3 partes novas da fonte (`fonte/app-plus/99996`, `99997`, `99998`), montadas com `python3 fonte/montar.py --versao 29.1`. `app.js`, `index.html` e `service-worker.js` mudaram só na versão. Regras do Firestore: não mudam. Leituras e gravações no Firebase: não aumentam (nada novo é gravado; o "último XP visto" fica no aparelho).

Todos os testes foram feitos em **navegador simulado** (Chrome headless, 360–390 px). Nada foi testado em celular — o roteiro para o Android está em `ROTEIRO-DE-TESTES.md` (seção RC 29.1, itens I1–I10).

---

## 1. Auditoria da inteligência (com evidência do código real)

Método: 17 alunos simulados (`testes/rc18-kit/cenarios.js`) passaram pelo app real; para cada um foram gravadas a dica da janela de registro, a situação do exercício, a prontidão, os sinais do motor, o estado (retomada/recuperação), o ciclo e as respostas do Meta Assistente a 5 perguntas, nas 4 personalidades (`testes/rc291-auditoria.py`). Antes: `auditoria-antes.json` (RC 29). Depois: `auditoria-depois.json` (RC 29.1).

**O que é a "inteligência" de verdade:** regras explícitas sobre os registros, rodando no aparelho. Não há IA externa, aprendizado de máquina nem API paga. Quando o app "aprende", é porque a regra olha o histórico (cargas, repetições, esforço registrado, datas). Este relatório não afirma nada além disso.

### Como a progressão funciona (confirmado no código)
- **Musculação** (`smartProgressionHint`, `app.js`): progressão dupla. Topo da faixa em todas as séries em 2 sessões seguidas — ou em 1 sessão com esforço ≤7 — sobe um degrau (`proxCarga`: 1 / 2 / 2,5 / 5 kg conforme a carga). Esforço 9–10 na última sessão segura; duas sessões no limite com repetições caindo → −10%. Por cima: platô (4 sessões em 20+ dias sem ganho → "rever"), retomada, prontidão, treino no limite (RC 24) e ciclo de 4 semanas (Adaptação / Volume / Sobrecarga / Deload).
- **Corrida:** motor de sinais (`mtMotor`): volume da semana ≥1,5× a média, pernas pesadas antes de corrida forte e vice-versa, esforço alto seguido, ritmo por faixa de distância comparado com o próprio histórico.
- **Calistenia:** avança de variação só com domínio confirmado (topo da faixa em N sessões e execução "limpa"); regride se 2 sessões ficam abaixo da faixa.
- **Personalidades:** as 4 (parceiro, direto, calmo, analítico) passam pela mesma decisão; `mtPersonaRedige` muda só o texto (emojis, frases, base de dados no analítico). Confirmado no teste A20/A21: mesma decisão, estilos diferentes.
- **Esforço registrado alimenta as recomendações?** Sim — mas, na RC 29, só o da última sessão do exercício (e a prontidão olhava as 2 últimas atividades de qualquer modalidade em 4 dias). Corrigido abaixo.

### Problemas encontrados e corrigidos
| # | Problema na RC 29 (evidência) | Correção na RC 29.1 |
|---|---|---|
| P1 | "Posso aumentar a carga?" devolvia sempre o mesmo texto de regra geral, inclusive para quem estava exausto, cansado ou estagnado (contradizia a janela de registro) | Resposta montada com `mtProgResumo` + prontidão + retomada + ciclo: lista quem sobe (com a carga), quem segura e por quê, quem está parado; a regra em 1 linha; botão "Ver exercício por exercício" |
| P2 | Semana de deload: cartão dizia "reduza", mas a dica dizia "subir para 44,5 kg" e a prontidão "dia para progredir" | Deload segura a dica e põe a prontidão em "Manter cargas — semana leve" |
| P3 | Esforço 9–10 repetido: uma corrida leve no meio "apagava" duas musculações no limite; uma sessão com 8 depois de 9 e 10 voltava a mandar subir | Prontidão olha as 2 últimas **musculações** (10 dias); a dica não sobe se 2 das 3 últimas sessões do exercício tiveram esforço 9–10 |
| P4 | "Estou cansado" dizia "hoje é seu dia de descanso" com corrida intervalada marcada para hoje (olhava só a modalidade ativa) | Olha o plano de hoje das duas modalidades. Continua oferecendo o modo leve **com confirmação** |
| P5 | 7 dias parado = 70% das cargas e uma série a menos (igual a 2 meses parado) | 7–13 dias: ~90%, séries normais; 14–20 dias: ~80% e uma série a menos na 1ª semana; 3+ semanas: regra antiga |
| P6 | "Como estou indo?" não falava de evolução | Linhas "Evolução da musculação" (prontos / parados / segurar) e "Ritmo da corrida" |
| P7 | Prontidão "Boa" com 1 registro só, sem aviso | Nota "poucos registros nos últimos 14 dias" |
| P8 | Corrida com ponto decimal ("6.2km", "15.5km") | Vírgula e espaço ("6,2 km") |

Mantido de propósito: esforço 8 no topo da faixa **pode** subir o menor degrau (teste A5). Cansaço relatado → prontidão "pegue leve" e dica segura (já era coerente).

### Cenários simulados (pedido do prompt)
| Cenário | Dados | Interpretação | Recomendação | Ação do aluno |
|---|---|---|---|---|
| Evoluindo | topo da faixa 2×, esforço 6–7 | pronto | subir 1 degrau (42 → 44,5 kg) | registra ou não a carga nova |
| RPE 9–10 repetido | 3 sessões 9/10/9 | fadiga | manter hoje | segue ou ignora |
| Musculação + corrida seguidas | pernas ontem (8), intervalado hoje | pernas carregadas | manter cargas; corrida leve | modo leve só com confirmação |
| 2 semanas parado | pausa de 16 dias | retomada | ~80%, uma série a menos, sem subir | — |
| Estagnação | 4 sessões, 3 semanas, mesma carga | platô | aliviar ~10% ou trocar variação por 4–6 sem. | botão de troca (confirmação) |
| Corrida subiu rápido | 45 km na semana (média ~14) | pico de carga | segurar volume, pernas | — |
| Treina sem evoluir | 8 exercícios parados | platô geral | "parados há semanas" com as saídas | — |
| Pedido de troca | "quero trocar um exercício" | — | explica o botão "Trocar" de cada exercício (vale só para aquele dia); o assistente não troca sozinho | o aluno troca se quiser |
| Poucos registros | 1 treino | sem base | mesma carga, +1 repetição; aviso de poucos dados | — |
| Cansado | relato hoje | cansaço | pegue leve; oferta de modo leve | sim/não |
| Deload (novo) | semana 8 do ciclo | semana leve | não subir | — |
| Pausa curta (novo) | 9–12 dias | retomada curta | ~90%, séries normais | — |
| Consistente / multimodal (novos) | 6 semanas regulares | normal | progressão normal | — |

Exemplos reais antes/depois (copiados dos arquivos de auditoria) estão na seção 5.

---

## 2. Previsão das metas

**Meta de peso (antes):** reta entre a 1ª e a última pesagem dos últimos 35 dias. Uma pesagem fora da curva no fim mudava a previsão inteira; sem faixa, sem confiança.

**Agora (`mtPesoTendencia` / `mtPesoPrevisao`):**
- Theil–Sen nas últimas 8 semanas (mediana das inclinações entre pesagens com 3+ dias de distância; várias pesagens no mesmo dia viram a mediana do dia). Teste B1: −0,5 kg/sem medido com uma pesagem +3 kg no meio; B5: com a última pesagem 2,5 kg fora da curva, a tendência continua −0,5.
- "Peso de tendência" de hoje (aparece ao lado da pesagem quando difere 0,4 kg ou mais).
- Faixa de datas (quartis das inclinações), confiança boa / média / baixa (quantidade, duração e ruído — MAD), diferença em semanas para o prazo.
- Mínimo: 3 dias com pesagem cobrindo 14+ dias; abaixo disso explica o que falta.
- Peso indo no sentido contrário ou estável: diz isso e não inventa data.
- Segurança: se a perda observada passar de 1% do peso por semana, alerta e recomenda acompanhamento profissional; **nunca** sugere acelerar. Se a previsão passa do prazo, sugere rever a data, não apertar o ritmo. O aviso antigo do ritmo exigido pelo prazo continua.
- O mesmo cálculo aparece no Perfil (cartão compacto de sempre), na lista de metas e no Meta Assistente ("quando vou chegar no meu peso?").

**Outras metas:**
| Meta | Dados | Previsão |
|---|---|---|
| Força (1RM estimado) | séries de carga | regressão semanal (já existia, RC 26) + faixa de datas nova |
| Corrida (tempo numa distância) | corridas com tempo | idem (tempo equivalente de Riegel) |
| Frequência / plano da semana | dias ativos | sem previsão de data (é meta semanal, não tem "chegada") |
| Calistenia | domínio de variação | sem previsão de data: depende do critério de domínio, não de tendência contínua — prever seria inventar |

---

## 3. Evolução: XP, nível e atributos

**Decisão principal:** o XP não é um saldo gravado; é **calculado a partir do histórico** toda vez (com memória enquanto nada muda). Isso resolve de uma vez: editar ou salvar de novo não soma (C3, C5), duplicata conta uma vez (C4), registro com data futura não conta (C6), ficar parado não tira XP (C8), o cálculo não muda nada no estado (C2), e não há leitura ou gravação nova no Firebase. Quem já treinava recebe o XP do histórico na hora. Apagar um treino tira o XP daquele treino (é o único jeito de o XP cair, e é coerente).

**XP geral:**
| Fonte | XP |
|---|---|
| Treino válido (musculação com séries, ou 10+ min; cardio 5+ min e ritmo plausível) | 40 + até 20 pela duração |
| Recorde de força (1RM estimado 2% acima do melhor; 1ª sessão é referência; no máximo 1 por exercício a cada 6 dias e 2 por dia) | 20 |
| Semana com 3+ dias ativos | 30 |
| Troféu | comum 40 · rara 80 · especial 120 |
| Níveis do mês | bronze 40 · prata 60 · ouro 90 · selo 150 · desafio temático 120 |
| Marcos | 10/25/50/100/200/300/500/1000 treinos e 50/100/250/500/1000 km de corrida |

Por que não 100/200/300 nas medalhas do mês: um aluno ativo fecha vários níveis por mês (são até 17 desafios × 3 níveis); com 100/200/300, as medalhas valeriam mais que todos os treinos do mês e o XP viraria "caçar medalha". Com 40/60/90 o treino continua sendo a maior fonte. É só trocar `EVO_XP.mes` para ajustar — o XP de todos é recalculado.

**Atributos (cada um com nível próprio):**
- **Força:** 2 pontos por série, até 6 séries por exercício e 40 pontos por dia (C14: 20 séries = 6 séries); +15 por recorde. Em exercício de peso corporal, o 1RM usa o peso do perfil (pesagem mais próxima da data).
- **Resistência:** corrida 1,0/min + 2/km; caminhada 0,5/min + 1/km; bike 0,6/min + 0,4/km; até 80 por sessão. Corrida impossível (5 km em 2 min) é ignorada (C13).
- **Ritmo:** só melhora contra o próprio habitual na mesma modalidade e faixa de distância (mediana das 5 anteriores, 3+ anteriores em 180 dias): +8 / +15 / +22 por 2% / 4% / 7% de melhora, +10 se for o melhor da faixa. Correr sempre rápido no mesmo ritmo dá 0 (C10).
- **Disciplina:** por semana: 1 dia 10, 2 dias 25, 3 dias 45, 4 dias 55, 5+ dias 60 (C9: 7 dias = 5 dias); +15 se cumpriu o número de treinos do plano.

**Níveis:** do nível n para n+1: 200 + 50·(n−1) XP. Títulos: Novato (1), Constante (5), Focado (10), Determinado (15), Atleta (20), Veterano (25), Elite (30), Lenda (40). Na simulação de 6 semanas com 5 sessões por semana: nível 8 (2.768 XP). Estimativa para 3–4 treinos por semana (~1.300–1.600 XP/mês): nível 10 em 2–3 meses, 20 em 8–10 meses, 30 em 1,5–2 anos.

**Interface (referência Remi, sem cópia):**
- Cartão no topo do Perfil: nível, título, XP, barra e os atributos que valem para o aluno (sem corrida, Ritmo e Resistência não aparecem como "zero").
- Tela Evolução: nível grande, barra com "faltam X", próximo título, "Como ganhar XP", equilíbrio de atributos (barra e nível de cada um), dica do ponto mais forte e do que mais pode crescer, atalhos para Troféus e Medalhas, histórico de XP por dia e níveis alcançados.
- Depois de registrar um treino: aviso curto "+53 XP · Disciplina +25 · Resistência +51" (ou "⭐ Nível 9 — Constante!"). Não aparece na primeira abertura em um aparelho novo nem por edição.
- Prévia: `previa-rc291-evolucao.png`.

Não entrou (como pedido): personagem, tema novo, ilustração, natação/trilha/corda/mobilidade, alimentação, sono.

---

## 4. Revisão visual e coerência entre módulos

Só o que foi comprovado:
- Varredura do navegador (`testes/navegador.py`): 0 páginas mais largas que a tela, 0 janelas que falham, 0 ids repetidos, 0 textos com pouco contraste, 0 erros de JavaScript.
- 360 px: Perfil, tela Evolução e Início sem rolagem horizontal (C17, C19, C24).
- Coerência: dica do registro, prontidão, cartão do treino e assistente agora dão a mesma decisão nos 17 cenários (inclusive deload e esforço alto). Mapa muscular, Histórico e Progresso não tiveram problema comprovado nesta auditoria e não mudaram.

---

## 5. Exemplos reais antes → depois

Copiados de `auditoria-antes.json` (RC 29) e `auditoria-depois.json` (RC 29.1). "/" marca quebra de linha.

### esforco_alto — "posso aumentar a carga?"
- **Antes (RC 29):** 📈 A regra prática: quando você faz todas as séries no topo da faixa de repetições com boa técnica (ex.: 3×12 num alvo de 8-12), é hora de subir um pouco a carga na próxima vez (~2,5 a 5%). Isso é a sobrecarga progressiva — o que faz o corpo evoluir. 💪
- **Depois (RC 29.1):** 🔋 Hoje não é dia de subir carga — prontidão “manter cargas” (esforço: as 2 últimas musculações foram 9 e 9/10). O que está pronto fica para o próximo treino. / / ⚖️ Segurar hoje (9): mantenha a carga da última vez (ou um pouco menos) e capriche na execução. / • o último treino terminou em exaustão: Supino Reto com Barra (32kg × …

### deload — dica do registro e prontidão
- **Antes (RC 29, medido na sonda de diagnóstico):** dica "o app sugere subir para 44,5kg hoje" · prontidão "Boa — dia para progredir" · ciclo Deload (sem. 8)
- **Depois:** dica: 🔋 Você está pronto para subir neste exercício, mas a prontidão de hoje está em “manter cargas” (semana leve do ciclo (deload) — a cada 4 semanas o plano alivia para consolidar). Hoje mantenha a carga da última vez; a sub… · prontidão: manter — Manter cargas — semana leve

### cansado — "posso aumentar a carga?"
- **Antes (RC 29):** 📈 A regra prática: quando você faz todas as séries no topo da faixa de repetições com boa técnica (ex.: 3×12 num alvo de 8-12), é hora de subir um pouco a carga na próxima vez (~2,5 a 5%). Isso é a sobrecarga progressiva — o que faz o corpo evoluir. 💪
- **Depois (RC 29.1):** 🔋 Hoje não é dia de subir carga — prontidão “pegue leve” (você contou que estava cansado nos últimos 2 dias). O que está pronto fica para o próximo treino. / / ⚖️ Segurar hoje (2): mantenha a carga da última vez (ou um pouco menos) e capriche na execução. / • prontidão de hoje: Agachamento Goblet (42kg × 12), Nordic Curl (12 rep…

### estagnado — "posso aumentar a carga?"
- **Antes (RC 29):** 📈 A regra prática: quando você faz todas as séries no topo da faixa de repetições com boa técnica (ex.: 3×12 num alvo de 8-12), é hora de subir um pouco a carga na próxima vez (~2,5 a 5%). Isso é a sobrecarga progressiva — o que faz o corpo evoluir. 💪
- **Depois (RC 29.1):** 📈 Prontos para subir (1): / • Nordic Curl — última: 12 reps. Você bateu o topo da faixa (12 reps) nas 2 últimas sessões — hora de dificultar: +2 repetições por série ou avançar de variação quando o app confirmar o domínio. / / 🔁 Parados há semanas (1): Agachamento Goblet. Subir carga aqui não resolve: vale aliviar ~10% e reconst…

### irregular — dica do registro e prontidão
- **Antes:** dica: 🔁 Retomada após 7 dias: antes você usava 28 kg. Hoje, cerca de 20 kg (≈70%) e 2 séries. Mesmo que fique fácil, mantenha — a carga volta a subir depois da retomada. · prontidão: boa — Boa — siga o plano
- **Depois:** dica: 🔁 Retomada após 7 dias: antes você usava 28 kg. Hoje, cerca de 25 kg (≈90%). Mesmo que fique fácil, mantenha — a carga volta a subir depois da retomada. · prontidão: boa — Boa — siga o plano

### evoluindo — "como estou indo?"
- **Antes (RC 29):** Visão geral dos últimos 7 dias / Musculação · 3 treino(s) em 7 dias: pernas, glúteos, panturrilha, core, peito (registrado) / Corrida · 2 corrida(s), 10,3 km em 7 dias (registrado) / Recuperação · nada nos registros pede ajuste agora (registrado) / Plano da semana · 2 de 2 treinos feitos até hoje (registrado) / / Só uso o que vo…
- **Depois (RC 29.1):** Visão geral dos últimos 7 dias / Musculação · 3 treino(s) em 7 dias: pernas, glúteos, panturrilha, core, peito (registrado) / Corrida · 2 corrida(s), 10,3 km em 7 dias (registrado) / Recuperação · nada nos registros pede ajuste agora (registrado) / Plano da semana · 2 de 2 treinos feitos até hoje (registrado) / Evolução da muscu…

### pernas_corrida — "estou cansado"
- **Antes (RC 29):** Cansaço faz parte — escutar o corpo é maturidade, não fraqueza. 😴 Hoje já é seu dia de descanso, então aproveite para recarregar de verdade. Sono e hidratação fazem metade do trabalho.
- **Depois (RC 29.1):** Cansaço faz parte — escutar o corpo é maturidade, não fraqueza. 💚 Quer que eu deixe seus treinos mais leves (menos séries e volume reduzido) até você se sentir melhor? / / E se preferir simplesmente descansar hoje, isso também é válido.

### evoluindo — "como está minha corrida?"
- **Antes (RC 29):** 🏃 Sua corrida em números / • 12 corridas · 62km acumulados · maior distância: 6.2km / • Ritmo atual (mediana das últimas): 6:23/km / • Ritmo estável em relação ao mês passado — consistência também é evolução. / • Este mês: 15.5km (mês passado: 41.3km)
- **Depois (RC 29.1):** 🏃 Sua corrida em números / • 12 corridas · 62 km acumulados · maior distância: 6,2 km / • Ritmo atual (mediana das últimas): 6:23/km / • Ritmo estável em relação ao mês passado — consistência também é evolução. / • Este mês: 15,5 km (mês passado: 41,3 km)

---

## 6. Limitações que continuam
- Tudo é regra; o app não "entende" texto livre além das palavras-chave do assistente.
- O esforço só vale se for registrado; sem RPE, a dica usa o "como se sentiu" do último treino (mais conservador).
- A previsão de peso precisa de pesagens regulares; com 1 pesagem por semana leva ~3 semanas para aparecer. Não considera dieta, retenção, ciclo menstrual etc.
- Disciplina usa o tamanho do plano **atual** para "plano cumprido" nas semanas antigas (não há histórico do plano de cada semana).
- O XP de quem já tinha histórico aparece de uma vez (sem aviso de "+XP" retroativo, de propósito).
- Recorde de força no XP usa o 1RM estimado; pode diferir do "recorde" mostrado no Progresso (que compara carga e repetições).
- Nada foi testado em celular. Áudio, vibração, desempenho real e o aviso de +XP precisam do roteiro I1–I10 no Android.

## 7. Rollback
A RC 29 está intacta em `MetaTreino-2027-RC29.zip`. Para voltar: publicar os arquivos dela. Como a RC 29.1 não grava nada novo no Firebase, a volta não deixa dado órfão (só a chave `mt_evo_visto_…` no localStorage, que a RC 29 ignora).

## 8. Testes
- `testes/rc291.py` (novo): 64 verificações — progressão, prontidão, retomada, assistente nas 4 personalidades, previsão de peso e de força, XP/atributos/anti-abuso, interface a 360 px. Resultado: 64 ok, 0 falhas.
- `testes/rc29.py`: 82 ok. Regressão completa (21 conjuntos anteriores + varredura): 864 ok, 0 falhas.
- `testes/rc24.py` ajustado: 2 verificações testavam a regra "treino no limite" da RC 24 isolada, e agora a prontidão também segura nesses casos (é a correção P3). O teste passou a isolar a regra da RC 24 e ganhou uma verificação nova de que a prontidão concorda (33 ok).
- Auditoria: `testes/rc291-auditoria.py` e os resultados em `testes/auditoria-rc291/`. Observação honesta: no arquivo "antes" a comparação entre personalidades usou nomes errados (o código caiu na personalidade padrão); a comparação válida das 4 personalidades está no "depois" e no teste A20/A21.
- Detalhes em `RESULTADOS-TESTES-RC291.txt`.
