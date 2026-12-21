# Relatório — MetaTreino 2027 RC 36.11: Meta Assistente integrado, sono por horários, recuperação justa

Base: RC 36.10 (preservada em `backup-rc36.10.zip`). Regras do Firebase: **nenhuma mudança**.
Arquitetura da IA preservada: chave de cada aluno, só no aparelho, sem servidor e sem custo para o dono do app.

## 1. Análise feita antes de mexer
| Item | Como estava | Decisão |
|---|---|---|
| Fórmula de recuperação (`MT36R`) | 100 − penalidades com motivo; **sem check-in, nota travada em 90** | Mantida a fórmula; removido o teto de 90 (penalizava quem não registra sono); confiabilidade separada |
| Sono | `state.recup.c[dia].sono = { h, desp, acordado, q, qAuto, acordou(antigo) }` | Campos novos opcionais `deitou`, `levantou`, `cama`; antigos intocados |
| Corrida/caminhada/ciclismo | Mesmo histórico (`state.modules.run.history`, campo `activity`); só corrida tem plano | Análise separada por modalidade; metas semanais para caminhada/ciclismo (não existia plano) |
| Offline | Persistência do Firestore + aviso na troca online/offline + sincronização ao voltar | Mantido; acrescentado aviso ao abrir sem internet e ao salvar sem internet |
| Lembrete do celular × central | Lembrete dizia "Superior"; central dizia "Treino A" | Os dois agora dizem "Treino A · Superior". O lembrete é do sistema e não entra em Notificações de propósito: "Para você" já mostra o treino do dia |

## 2. O que mudou
### Sono (check-in)
- "Sei os horários" / "Só a duração". Com horários: **tempo na cama** e **tempo dormindo = cama − tempo acordado**, atravessando a meia-noite.
- Validação: horários iguais, menos de 1 h, mais de 16 h, acordado maior que a cama → aviso, nada é gravado como horário.
- Registros antigos abrem em "Só a duração" e nunca ganham horários.

### Recuperação
- Dado que falta **não entra** (nem como bom, nem como ruim). Sem sono registrado, a nota usa treinos e o que foi informado.
- **Confiabilidade** (Boa / Parcial / Poucos dados) separada da nota, com a base da avaliação e o que falta. Com poucos dados, a nota é conservadora (no máximo 85).
- Regularidade dos horários de dormir (com 4+ noites com horário), só informativa.
- `R.confianca` antigo continua existindo (mapeado), para não quebrar quem usa.

### Inteligência central (`9999999-rc3611-a-inteligencia.js`, núcleo puro testado em Node)
- Musculação: carga estimada por exercício (8 semanas), subindo/estável/caindo, estagnação (3+ semanas), séries por grupo (7 dias × média), frequência por grupo, alerta de volume, grupos do plano sem estímulo, descansos do plano, exercícios parecidos no mesmo treino.
- Corrida e caminhada: ritmo (min/km); ciclismo: velocidade (km/h). Tendência só com 3+ atividades em cada janela de 4 semanas; aumento brusco de volume (>30% sobre a média das 3 semanas anteriores); recentes; melhor ritmo.
- Sono (cobertura real), recuperação, metas semanais, histórico das sugestões da IA (aplicada/desfeita e o que aconteceu depois), semana.

### Meta Assistente local (sem internet, sem chave)
- **Resumo da semana** novo (atividades por modalidade, evolução, sono, metas, positivos, atenção, uma recomendação). O fechamento antigo segue em "Fechamento e progressão".
- Cartão "Volume acima do habitual" em Para você (corrida/caminhada/ciclismo ou grupo muscular).
- Atalho discreto ao resumo no domingo e na segunda.
- Cabeçalho deixa claro: "Meta Assistente local: funciona sem internet e sem chave". Respostas da IA saem marcadas "IA externa · Gemini".

### IA externa
- Recebe a análise central por assunto autorizado (modalidades separadas, ficha, evolução, sono, confiabilidade, resumo da semana, sugestões anteriores). Sem e-mail e sem nome.
- Instruções novas: personalidade (direto, reconhece com números, discorda quando há motivo, admite quando não sabe, faz uma pergunta quando falta dado), critérios por modalidade, regra de não atribuir causa ao sono, progressão só com evidência.
- Ações novas, todas com "Por quê", antes/depois, Confirmar e Desfazer: **ajustar descanso**, **ajustar plano de corrida** (dias da semana e volume −40% a +10%; quantidade de dias e nível ficam no motor do app), **meta semanal** (caminhada, ciclismo, corrida). Nenhuma ação toca registros.
- Sugestões de pergunta conforme os dados (ex.: "Como foi minha corrida de 19/12 (5,2 km)?").
- "Perguntar à IA sobre esta atividade" no detalhe de atividade importada; "Analisar com a IA" no resumo da semana (só envia quando o aluno toca).

### Offline
- Aviso ao abrir sem internet; aviso ao salvar sem internet ("Salvo neste aparelho · sincroniza quando a internet voltar"); pendência limpa quando a internet volta. Nada chama a IA ao voltar a conexão.

## 3. Testes
| Conjunto | Tipo | Resultado |
|---|---|---|
| `testes/rc3611-sono-recuperacao.test.js` (13 cenários do pedido que cabem no núcleo) | Node, real | 32/32 |
| `testes/rc3611-inteligencia.test.js` (musculação, corrida, caminhada, ciclismo, sono, semana, metas, histórico da IA) | Node, real | 33/33 |
| Demais testes do app (28 arquivos + os 2 novos) | Node, real | todos sem falha |
| `testes/ia/rc3611_e2e.py` (sono na tela, recuperação, resumo, contexto, 3 ações novas com Desfazer, offline) | Navegador real, **IA simulada** | 44/44 |
| `testes/ia/ia_aparelho_e2e.py` (cofre, modelos, ficha, central) | Navegador real, **IA simulada** | 47/47 |
| Regressão de telas (27 × 2 contas × 5 larguras) | Navegador real | 270 telas, 0 problemas |
| /conheca; recarga offline | Navegador real | 33/33; ok (`metatreino-2027-rc.36.11`) |

## 4. O que depende de teste real no celular
- **Qualquer resposta de IA real** (Gemini, Claude, OpenAI, DeepSeek): aqui foi tudo simulado. Confirmado anteriormente pelo Marcelo só a conexão com o Gemini 3.1 Flash Lite.
- Se a IA real usa bem o resumo novo e as ações novas (formato do bloco de propostas).
- Campo de horário (`input type=time`) no Android: abre o relógio do sistema em 24 h com o celular em português.
- Sincronização entre dois aparelhos depois de uso offline (o mecanismo é o mesmo de antes; o simulador não tem rede de verdade).
- Lembrete na barra de status com o nome novo.
