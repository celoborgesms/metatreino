# Relatório — MetaTreino 2027 RC 11 · Atualização 3: motor de orientações

Escopo: análise e orientação, só. Parte nova `86-rc11-motor.js`. Versão trocada uma vez (2027-rc.11). Regras do Firestore sem mudança. Nenhum dado novo é salvo, exceto a marca local de "lembrete já visto hoje" (no aparelho).

## Princípios
- **Local e gratuito:** JavaScript no aparelho, regras determinísticas e contas simples. Sem API, sem dependências novas, funciona offline. O cálculo é feito uma vez por minuto (cache) e só lê os últimos 70 dias.
- **Uma fonte só (`mtMotor()`):** o Início, o Meta Assistente, a "Análise da corrida" e os extras da semana usam o mesmo resultado.
- **O que reaproveita:**
  - fadiga por grupo (`fatigueOf`);
  - sono (`sonoSinal`, `sonoMinDe`);
  - progressão e platô de carga (`mtProgResumo`/`mtPlato`, sempre o mesmo exercício com ele mesmo, sem misturar halter com barra);
  - histórico unificado (`mtHist`).
- **Fato × estimativa:** esforço registrado (1–10) é fato. Sem ele, usa a sensação registrada ou um valor típico do tipo de atividade, e a orientação diz "inclui estimativa".
- **Segurança:**
  - menos de 3 atividades em 14 dias → "não tenho dados suficientes";
  - carga só com 4 semanas de histórico e 8+ atividades;
  - "sem registro" ≠ descanso;
  - nunca muda o plano;
  - não diagnostica; o texto indica procurar um profissional se a dor não passar.

## Regras
| id | Quando | Orientação |
|---|---|---|
| pernas_corrida | pernas com esforço 7+ nas últimas 36 h (ou fadiga ≥ 70%, marcada como estimativa) e corrida forte hoje ainda por fazer | correr mais controlado; encurtar ou trocar os trechos fortes se a passada pesar |
| corrida_pernas | corrida ou bike forte (esforço 7+ registrado, ou corrida longa ≥ 1,5× a média e 8 km+) nas últimas 36 h, e pernas hoje | manter as cargas; tirar uma série se pesar |
| sono | o sinal do módulo de sono (noite curta/ruim; 2 de 3 noites ruins) | cautela, sem cancelar; cita as noites e o cochilo, sem somar |
| esforco_seguido | 3 dos últimos 4 dias com esforço registrado 8+ (só fatos) | um dia mais leve |
| extras | atividade fora do plano nos últimos 3 dias (60 min+ ou esforço 7+) | entra na conta; vira atenção se cansou as pernas e hoje tem pernas/corrida forte |
| carga_pico | minutos × esforço dos últimos 7 dias ≥ 1,5× a média semanal das 3 anteriores | manter ou reduzir um pouco |
| corrida_volume | km em 7 dias > 1,5× a média das 3 semanas anteriores e 10 km+ | crescer perto de 10% por semana (regra que já existia no assistente, agora só aqui) |
| evolucao_corrida | ritmo das 2 últimas corridas ≥ 10 s/km melhor que as 4 anteriores, na mesma faixa de distância | reforço positivo |
| evolucao_cargas / estagnacao | situação "subir" / "rever" da parte 70 | subir um degrau / conferir sono, alimentação e intervalo, aliviar ou variar |

Caminhada e bike: esforço 4 ou menos = atividade leve, que não conta como estresse para as pernas. Bike forte conta.

## Onde aparece
- **Meta Assistente:** chip "🧠 Recuperação e treino" e perguntas livres ("posso treinar hoje?", "estou cansado", "recuperação"…). Cada item mostra "Por quê" e, quando for o caso, "inclui estimativa". Faz parte do assistente completo (Premium), como as outras análises.
- **Início:** o cartão de sugestão mostra a orientação de atenção de HOJE, só se nenhum outro cartão já a mostra. Exemplo: com "Pernas ainda em recuperação" visível, não repete.
- **Lembrete do assistente:** no máximo 1 por dia (mesmo limite de antes) e não repete a mesma orientação depois de vista.
- **"Análise da corrida":** volume e ritmo agora vêm do motor. O ritmo passou a comparar só distâncias parecidas, e o aviso de volume é a mesma regra.
- **Extras da semana (`_awExtras`):** chama a mesma função do motor (`mtExtrasEntre`).

## Testes (navegador simulado, não aparelho real)
- **Novo `testes/rc11-motor.py`: 28/0.** Cobre:
  - sem registros; rotina tranquila (nenhuma orientação, e a resposta diz isso);
  - pernas → intervalado; pernas → corrida leve (nada); pernas há 5 dias (nada);
  - corrida forte → pernas; caminhada leve (nada); bike forte; corrida sem esforço registrado (não conclui que foi forte);
  - noites curtas com cochilo; plano não muda; cochilo longo com noites boas (nada);
  - esforço seguido (só fatos); extras de fim de semana;
  - pico de carga (fato e estimativa); menos de 4 semanas (não calcula);
  - ritmo em distâncias parecidas; volume igual na "Análise da corrida";
  - progressão e platô por exercício;
  - Início e assistente iguais; pergunta livre; lembrete 1× por dia; sem repetir o cartão de pernas.
- **Suítes anteriores:**
  - `rc10-cards.py` 29/0, `rc9-sono.py` 25/0, `rc8.py` 17/0, `rc7.py` 10/0, `rc6.py` 19/0, `rc5.py` 23/0, `rc4.py` 93/0;
  - `beta39.py` 94/0, `beta46.py` 29/0, `beta51.py` 18/0, `beta54.py` 35/0, `beta55.py` 45/0, `beta58.py` 60/0;
  - `acabamento.py` 32/0, `sincronizacao.js` 18/0, `regras.js` 61/0, `semana-menos-tempo.js` 34/0.
- **Falhas que já existiam antes desta atualização:**
  - `rc3.py` 98/1: a falha de sempre do ambiente de teste;
  - `beta44.py`: o teste para com erro também no RC 10 e no RC 4 entregue (é do próprio teste).

## Limitações
- A carga (minutos × esforço) é uma medida simples e útil para comparar você com você mesmo. Não mede fisiologia.
- Sem o esforço registrado, as conclusões ficam mais fracas e aparecem marcadas como estimativa.
- Corridas "fortes" hoje são reconhecidas pelo nome ou tipo do treino do plano (intervalado, tiros, ritmo, longão…).
- A "Análise da corrida" pode mostrar menos comparações de ritmo do que antes: agora ela só compara corridas de distância parecida. A mudança é proposital, para não comparar 5 km com longão.
