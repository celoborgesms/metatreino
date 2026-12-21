# MetaTreino 2027 RC 36.12 — Relatório

Base: RC 36.11 (backup completo em `backup-rc36.11.zip`). Nada foi publicado no GitHub, e o Firebase não mudou: nem regras, nem índices, nem funções.

## 1. Análise: o que já existia, o que foi corrigido e o que é novo

| Parte do pedido | Situação na 36.11 | O que a 36.12 fez |
|---|---|---|
| 1. Inteligência central única | `MTIntel` já cruzava todas as modalidades | Reaproveitada e ampliada com `periodos()` (30/60/90) |
| 2. Camada de contexto do aluno | Parcial: a IA não recebia os dias disponíveis e por isso perguntava "quais dias?" (print) | `perfil.disponibilidade`, `equipamento`, `modalidadesPraticadas`, memória, assuntos não autorizados, dupla |
| 3. Integração entre modalidades | Análise já existia; faltava planejar junto | Nova ação `plano_semanal` (musculação + corrida + caminhada/ciclismo) |
| 4. Sono e recuperação | Pronto na 36.11 (horários, confiabilidade) | Mantido; a IA pode pedir a permissão de recuperação quando precisar |
| 5. Conversa contínua | "Lembrar" existia, mas desligado e com 6 mensagens | Ligado por padrão, últimas 10 mensagens, regra explícita de continuidade |
| 6. Memória de evolução | Não existia | `state.iaMemoria`: ver, corrigir, apagar, adicionar; guardar só com toque |
| 7. Planejamento adaptativo | Só por partes (ficha, corrida, metas) | `plano_semanal` com antes/depois dia a dia e checagens locais |
| 8. Ações com Confirmar/Desfazer | Pronto | Novos tipos com o mesmo mecanismo; "Recusar" registrado |
| 9. Análise semanal proativa | Pronto na 36.11 | Mantido; recusadas vão junto para não se repetirem |
| 10. Evolução 30/60/90 | Não existia | Bloco em Sua evolução e no contexto da IA |
| 11. Treino em dupla | Dupla existia sem IA | Autorização individual, plano da dupla, sugestão com aceite e Desfazer |
| 12. Personalidade | Pronto na 36.11 | Mantida |
| 13. Offline | Pronto na 36.11 | Mantido; nada do novo depende de internet, exceto a IA externa |
| Permissões (print) | A IA só dizia "não tenho permissão" | Aviso local antes de gastar a chamada + "Ligar e enviar" / "Ligar e continuar" |
| Provedor (print: 19 erros) | Erro 503 "sobrecarregado" virava erro direto | Espera, tenta de novo e usa outro modelo só naquela resposta |

## 2. O que mudou, em detalhe

### Falha passageira do provedor
- Respostas 5xx ou "overloaded/unavailable/high demand" agora são classificadas como **provedor_indisponivel**, uma falha passageira.
- Primeiro passo: espera 1,2 s (2,5 s quando é limite) e tenta o **mesmo** modelo de novo.
- Se falhar de novo, tenta até 2 outros modelos da lista testada, **só naquela resposta**. O aviso aparece no fim da bolha: "O X estava sobrecarregado; esta resposta veio do Y."
- O modelo escolhido nas configurações não muda, e um erro resolvido assim não conta como erro no consumo.
- Se todos falharem, a mensagem diz que o modelo está sobrecarregado ou fora do ar e oferece "Tentar de novo".
- Isso explica os prints: o 3.1 Flash Lite devolvia "fora do ar" naquele momento, enquanto o 3.5 Flash Lite respondia.

### A IA usa o que o app já sabe
- O contexto agora traz:
  - os dias e treinos de musculação (com nomes);
  - os dias, objetivo e nível da corrida;
  - as metas de caminhada e ciclismo;
  - o equipamento;
  - as modalidades praticadas nas últimas 8 semanas;
  - a memória;
  - os assuntos que **não** estão autorizados.
- As instruções mandam propor com esses dados, sem perguntar de novo, e perguntar só o essencial.

### Permissões sem bloqueio
- Antes de chamar a IA, o app reconhece pelo texto quando a pergunta precisa de um assunto desligado (ex.: "corrida"). O Meta Assistente local avisa, sem gastar a chamada, e oferece:
  - "Ligar e enviar": liga, registra o consentimento e envia a **mesma** pergunta;
  - "Enviar sem ligar".
- Se a IA perceber a falta no meio da conversa, ela devolve o cartão "Preciso ver …" com **Ligar e continuar**, que retoma a conversa.

### Plano da semana multimodal (`plano_semanal`)
- O cartão mostra antes → depois de segunda a domingo, com os nomes dos treinos.
- O app checa sozinho e avisa (não bloqueia):
  - corrida no mesmo dia ou no dia seguinte a pernas;
  - semana sem dia livre.
- Se a sugestão muda a **quantidade** de treinos, essa parte não entra, e o cartão explica onde mudar (Treinos). Assim a IA nunca refaz um plano inteiro por engano.
- Caminhada e ciclismo entram como metas semanais (dias e minutos).
- Confirmar e Desfazer restauram exatamente o plano anterior (musculação, corrida, metas, ficha). Os registros nunca mudam.

### Memória do Meta Assistente
- Fica em Configurações › Inteligência Artificial › Memória, separada em objetivo, preferência, restrição e disponibilidade (até 40 itens).
- A IA pode **sugerir** guardar algo que você disse ("Guardar na memória?"). Nada entra sem tocar em Guardar.
- Na tela dá para:
  - corrigir, apagar e adicionar;
  - ver as sugestões aplicadas e as recusadas, e limpar esse histórico.

### Evolução 30/60/90 dias
- Fica em Progresso › Sua evolução. Cada janela é comparada com a janela anterior de mesmo tamanho, com números por semana.
- Cada modalidade tem o seu critério:
  - musculação: treinos e carga estimada por exercício;
  - corrida e caminhada: ritmo;
  - ciclismo: velocidade;
  - sono: registros e cobertura.
- Quando um dos períodos não tem registros suficientes, aparece "dados insuficientes para comparar"; nada é inventado.
- Com IA conectada, há o botão "Perguntar à IA o que mudou".

### Treino em dupla com IA
Usa o grupo/dupla que já existe. Cada pessoa só escreve no próprio perfil do grupo, e é por isso que as regras do Firebase continuam iguais.

1. Cada um liga, em Inteligência Artificial › Treino em dupla e IA, "Permitir que a IA use meu resumo de treino na dupla".
   - O que vai: objetivo, nível, dias e grupos de cada treino, dias de corrida, metas e frequência das 4 últimas semanas.
   - O que **nunca** vai: cargas, histórico detalhado, sono, peso, e-mail ou chave.
2. Se o parceiro não autorizou, a IA só vê o seu lado e diz isso.
3. A IA pode propor um **plano da dupla**:
   - opção A: fichas individuais com dias combinados;
   - opção B: mesma ficha, com cargas individuais.
   O cartão deixa claro: **"Muda só o SEU plano"**. A parte do parceiro aparece como sugestão.
4. Depois de confirmar, "Enviar sugestão à dupla" publica só a sugestão. Nada muda no plano do parceiro.
5. O parceiro vê em Para você: "Ana sugeriu uma organização". Ele abre o antes/depois e escolhe **Confirmar no meu plano**, **Recusar** ou **Decidir depois**. Quem confirma também pode desfazer.
6. Desligar a autorização remove o resumo e a sugestão da publicação.
7. A chave de IA de um nunca é usada pelo outro: cada um conversa com a própria.

### Outros
- "Recusar" em qualquer sugestão grava a recusa. As recusas vão junto para a IA não repetir a mesma ideia.
- Textos de singular/plural corrigidos ("1 dia", "2 treinos").
- Uma confirmação pendente é fechada quando você faz uma pergunta nova ou troca de conversa.

## 3. Arquivos

**Novos:**
- `fonte/app-plus/9999999-rc3612-a-memoria-dupla.js`
- `fonte/app-plus/9999999-rc3612-b-evolucao-periodos.js`
- `testes/ia/rc3612_e2e.py`
- `testes/rc3612-periodos.test.js`

**Alterados:**
- `9999999-rc369-a-ia-local.js`
- `9999999-rc369-b-ia-propostas.js`
- `9999999-rc367-a-ia-cliente.js`
- `9999999-rc367-b-ia-tela.js`
- `9999999-rc367-c-ia-conversa.js`
- `9999999-rc3611-a-inteligencia.js`
- `app-plus.js` (montado)
- versão 36.12 em app.js, service-worker.js e index.html
- docs

**Firebase:** nada mudou. A dupla usa os campos que já são permitidos no perfil do próprio membro.

## 4. Testes

### Simulados (Chromium + Firebase simulado; nenhuma chamada a provedor real)

| Suíte | Resultado |
|---|---|
| `testes/ia/rc3612_e2e.py`: 503 e outro modelo, permissões, contexto, plano semanal, memória, recusar, 30/60/90, dupla completa | **53 ok / 0 falhas** |
| `testes/ia/rc3611_e2e.py` (36.11) | 44 ok / 0 falhas |
| `testes/ia/ia_aparelho_e2e.py` (chave, cofre, modelos, propostas) | 47 ok / 0 falhas |
| Testes Node (`testes/*.test.js`), incluindo o novo de 30/60/90 (8/8) | todos ok |
| Regressão de telas | 270 telas, 0 problemas |
| Offline (recarregar sem internet) | ok, cache `metatreino-2027-rc.36.12` |
| Página /conheca | 33 ok / 0 falhas |

Os testes da IA usam respostas simuladas. Eles provam que o app monta o pedido, entende a resposta, aplica e desfaz certo. **Não provam** que um provedor real responde.

### Teste real
Nenhum. Daqui não há acesso aos provedores nem a dois celulares.

## 5. O que depende de teste no celular

1. **Com a sua chave Gemini real:**
   - uma conversa normal;
   - "Organize minha semana com corrida", que deve propor direto, sem perguntar os dias;
   - o aviso de sobrecarga, se acontecer.
2. **Permissão:** com "Corrida" desligada, perguntar sobre corrida e tocar "Ligar e enviar".
3. **Plano semanal real:** confirmar, olhar Treinos e o calendário, depois Desfazer.
4. **Dupla (dois celulares, mesmo grupo):**
   - os dois ligam a autorização;
   - um pede o plano da dupla, confirma e envia;
   - o outro recebe em Para você e confirma ou recusa;
   - o primeiro vê a resposta.
   Isso depende da sincronização real do grupo e não pôde ser testado aqui.
5. **Memória:** guardar algo pela conversa, corrigir e apagar na tela.
6. **30/60/90** com o seu histórico real.

## 6. Limitações conhecidas

- A IA muda **dias**, não a **quantidade** de treinos; mudar a quantidade continua em Treinos.
- Caminhada e ciclismo entram como metas semanais, não como plano detalhado.
- A dupla só funciona com o grupo/dupla já criado e os dois celulares no RC 36.12.
- OpenAI e DeepSeek seguem marcados "em teste", porque dependem de o provedor aceitar chamadas do navegador.
