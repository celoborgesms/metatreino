# MetaTreino 2027 RC 36.13 — Orçamento interno e consumo no provedor

Base: RC 36.12, com backup completo em `backup-rc36.12.zip`.
- Nada foi publicado no GitHub.
- Nada mudou no Firebase.
- A arquitetura continua a mesma: chave cifrada só no aparelho, chamadas diretas do aparelho ao provedor, nenhum servidor.

## 1. Como era na RC 36.12

| Item | Estado na 36.12 |
|---|---|
| Limites "por minuto" e "por dia" | Contados no aparelho; ao chegar, só a conversa pausa |
| "Orçamento do mês" | Só um texto explicando que o gasto real se controla no provedor |
| Campo `orcamentoUSD` no motor | Existia, mas sem uso (o app não sabe o preço que cada provedor cobra) |
| "Consumo em dezembro" | Mensagens, tokens enviados e recebidos, erros e "sem estimativa de custo" |
| Separação interno × provedor | Não havia, nem link para o painel de cada provedor |

Tudo isso foi reaproveitado. Os limites por minuto e por dia continuam iguais.

## 2. Consulta automática do consumo externo (pesquisa)

| Provedor | Existe consulta oficial? | Com a chave comum do aluno? | Decisão |
|---|---|---|---|
| **DeepSeek** | Sim: `GET https://api.deepseek.com/user/balance` (documentação oficial do DeepSeek) | **Sim**, a mesma chave | **Implementado.** Lê o saldo total, o saldo recarregado, o bônus e se a conta pode fazer chamadas. |
| **OpenAI** | Sim: Usage API e Costs API (`/v1/organization/usage`, `/v1/organization/costs`) | **Não.** Exige *Admin API key* da organização | Não implementado: pedir ou guardar chave administrativa no celular seria um risco. Vai para o painel. |
| **Claude** | Sim: Usage & Cost Admin API | **Não.** Exige chave `sk-ant-admin…` e conta de organização | Não implementado, pelo mesmo motivo. Vai para o painel. |
| **Gemini** | Não há consulta de gasto ou saldo por API para a chave do Gemini (o uso fica no AI Studio e na conta de faturamento do Google Cloud) | — | Vai para o painel. |

Detalhes da consulta do DeepSeek:
- Só acontece quando o aluno toca em "Consultar saldo agora".
- Vai direto do aparelho para `api.deepseek.com`, com a mesma chave pessoal.
- O resultado **não é gravado**, e nenhuma credencial extra é pedida.
- A tela deixa claro que **saldo não é o gasto do mês**.
- O DeepSeek já está marcado "em teste" para conexão pelo navegador. Se o navegador bloquear a consulta, o app avisa e manda para o painel, sem mostrar valor antigo nem inventado.

## 3. O que mudou

### Orçamento interno do MetaTreino
- **Limite mensal** em mensagens respondidas. Começa em 300; vai de 10 a 10.000 e pode ser tirado ("Tirar o limite mensal").
- Na tela: mensagens usadas no mês, restantes, limite mensal, barra de progresso e o percentual. A barra muda de cor em 70%, 85% e 100%.
- **Avisos de 70%, 85% e 100%**, cada um pode ser desligado:
  - cada aviso aparece **uma vez por faixa no mês**, na própria resposta da conversa;
  - se o aluno mudar o limite, as faixas ainda não alcançadas com o novo limite voltam a avisar.
- **Em 100%, só a conversa pausa**, com a mensagem: "Você chegou ao limite mensal de N mensagens que definiu no MetaTreino… O resto do app continua igual." Aumentar o limite libera de novo.
- O texto da tela diz que é controle do app, contado no aparelho, que **não é dinheiro** e que não limita o gasto no provedor.
- "Por minuto" e "Por dia" continuam no bloco "Ritmo".

### Uso contado pelo MetaTreino
- Mostra mensagens, tokens enviados e recebidos, erros e o último uso.
- Saiu a linha "Custo: sem estimativa", e o texto agora diz que o app não calcula valor em dinheiro.

### Consumo real no provedor
- Mostra o provedor em uso.
- Para Gemini, OpenAI e Claude aparece "Consulte seu consumo diretamente na plataforma do provedor.", com o motivo específico de cada um.
- Para o DeepSeek aparece "Consultar saldo agora".
- **Consultar consumo no provedor** abre:

  | Provedor | Endereço |
  |---|---|
  | Gemini | `https://aistudio.google.com/` |
  | OpenAI | `https://platform.openai.com/usage` |
  | Claude | `https://platform.claude.com/spending` |
  | DeepSeek | `https://platform.deepseek.com/` |

- **Configurar limite de cobrança** abre:

  | Provedor | Endereço |
  |---|---|
  | Gemini | AI Studio, aba Spend › Monthly spend cap |
  | OpenAI | `https://platform.openai.com/settings/organization/limits` |
  | Claude | `https://platform.claude.com/settings/spend-limits` |
  | DeepSeek | "Recarregar créditos", em `https://platform.deepseek.com/top_up`. O DeepSeek é pré-pago e não tem limite mensal: o teto é o que se recarrega. |

- **Onde encontrar no …**: orientação própria de cada provedor (consumo, créditos ou saldo, gastos, limite de gasto e um alerta específico, como "assinatura não inclui crédito de API").
- Uma linha explica a diferença entre créditos e faturamento.

### Arquivos
- `fonte/app-plus/9999999-rc369-a-ia-local.js`:
  - `porMes` e `alertas` nos limites, com o bloqueio `limite_mes`;
  - `alertaMes` na resposta;
  - `saldo()` do DeepSeek e a rota `GET /ia/saldo`.
- `fonte/app-plus/9999999-rc367-b-ia-tela.js`:
  - blocos novos e `PAINEL` por provedor;
  - `mt367IaPainel`, `mt367IaSaldo`, `mt367IaAlerta`;
  - consumo relido do aparelho sempre que a tela abre.
- `fonte/app-plus/9999999-rc367-c-ia-conversa.js`: aviso de consumo na bolha e `limite_mes` com atalho para as configurações.
- Novo: `testes/ia/rc3613_e2e.py`.

## 4. Testes

### Simulados
Chromium com Firebase e provedores simulados; nenhum provedor real foi chamado.

| Suíte | Resultado |
|---|---|
| `rc3613_e2e.py`: os 4 provedores (painel certo, limite de cobrança, orientações próprias, sem consulta automática), saldo do DeepSeek (com saldo, sem saldo, bloqueado), saldo não gravado, chave fora da tela, limite mensal, avisos 70/85/100, pausa, aumentar/tirar/definir limite, offline | **59 ok / 0 falhas** |
| `rc3612_e2e.py` | 53 ok / 0 falhas |
| `rc3611_e2e.py` | 44 ok / 0 falhas |
| `ia_aparelho_e2e.py` (chave, cofre, cifra, 4 provedores, propostas) | 47 ok / 0 falhas |
| Testes Node (`testes/*.test.js`) | todos ok |
| Regressão de telas | 270 telas, 0 problemas |
| Offline (recarregar sem internet) | ok, cache `metatreino-2027-rc.36.13` |
| /conheca | 33 ok / 0 falhas |

### Reais
Nenhum, porque daqui não há acesso aos provedores.

## 5. O que depende de teste no celular

1. Com a sua chave Gemini, tocar em "Consultar consumo no provedor" e em "Configurar limite de cobrança": as páginas devem abrir no navegador do celular.
2. Fazer algumas perguntas com um limite mensal baixo (ex.: 10) e ver os avisos e a pausa.
3. Com uma chave DeepSeek real: "Consultar saldo agora".
   - Se o DeepSeek aceitar chamadas do navegador, o saldo aparece.
   - Se não aceitar, aparece o aviso e o botão do painel. Não dá para confirmar daqui.
4. A organização das páginas dos provedores pode mudar com o tempo. Os endereços acima são os oficiais de hoje.
