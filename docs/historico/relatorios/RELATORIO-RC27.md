# MetaTreino 2027 RC 27 — carga combinada, revisão geral e estabilização

Esta é a última atualização antes dos ~7 dias de uso real. A RC 28 não foi começada.

Tudo foi testado em **navegador simulado** (Chromium, celular de 320 a 390 px). Isso inclui um Firebase simulado, que imita a nuvem guardando os dados no próprio navegador. **Nada foi testado em celular físico nem no Firebase real.**

---

## 1. Relatório técnico — o que foi feito

### Etapa 1 · Análise integrada musculação + corrida

**De onde vem a análise.** Ela não é um sistema novo. O app já tinha um "motor de recuperação" (RC 11/18) que lê os registros das duas modalidades:
- grupos musculares de cada treino;
- esforço informado de 1 a 10. Quando falta, entra um valor típico, sempre marcado como estimado;
- minutos, km e ritmo das corridas;
- atividades extras;
- carga dos últimos 7 dias × média das 3 semanas anteriores;
- volume de corrida × o normal da pessoa;
- plano de hoje e de amanhã.

Esse motor só dava conselhos em texto. A RC 27 transforma os avisos dele em **ajustes que o aluno decide**:

| Situação detectada (pelos registros) | Ajuste sugerido |
|---|---|
| Pernas com esforço alto nas últimas 36 h + corrida forte hoje | Corrida de hoje em versão leve (~75% do tempo, ritmo de conversa) |
| Cardio forte ontem + pernas hoje | Pernas com 1 série a menos e sem subir carga |
| Pernas hoje + corrida de qualidade amanhã | Pernas sem subir carga, longe da falha |
| 3 dos últimos 4 dias com esforço ≥ 8 **registrado** | Sessão de hoje mais leve (1 série a menos e sem subir carga, ou corrida leve) |
| Semana ≥ 50% acima do normal, ou volume de corrida subindo rápido, + corrida forte hoje | Corrida de hoje em versão leve |

**O que a análise não faz:**
- **Não considera ruim toda combinação** de musculação e corrida. Pernas leves (esforço 6) há 3 dias + intervalado hoje = nada a ajustar. Pernas pesadas + corrida leve = nada a ajustar. Os dois casos estão nos testes.
- **Não muda nada sozinha.** Cada sugestão mostra:
  1. o que está programado;
  2. o que é sugerido;
  3. o porquê, com os registros que geraram o aviso;
  4. as opções Aplicar / Agora não / Mais tarde;
  5. depois de aplicado, Desfazer.

**Como o ajuste funciona:**
- **O plano e a ficha não são reescritos.** O ajuste vale só para aquele dia e aquele treino.
  - **Musculação:** 1 série a menos nos exercícios de 3+ séries, e a dica de carga diz "mantenha".
  - **Corrida:** aviso no topo da sessão com a versão leve.
- A sessão registrada guarda que foi feita com ajuste (`ajusteCarga`), para o histórico saber diferenciar.

**Recusas** (o pedido de não repetir recomendações recusadas):
- "Agora não" ou "Desfazer" escondem a sugestão naquele dia.
- "Mais tarde" esconde por 3 horas.
- O mesmo tipo recusado 2 vezes em 14 dias **não volta como cartão por 14 dias**. Continua visível na análise, com a frase "você preferiu não ajustar nas últimas vezes".

**Dados insuficientes:** se o aviso depende de esforço estimado e há poucas atividades (menos de 3 em 14 dias), o app não faz a sugestão.

**Onde aparece:**
- **Início:** cartão "Ajuste sugerido", logo abaixo da prontidão. Tem bloco próprio em Personalizar início.
- **Treinos:** depois dos dias da semana, na modalidade certa.
- **Análise "Carga da semana"**, aberta pelo link na prontidão, com:
  - os 7 dias, com o esforço de cada atividade e a marcação (estimado) quando for o caso;
  - carga e km comparados ao seu normal (só com 4 semanas de registros);
  - o seu esforço típico;
  - os próximos 3 dias do plano;
  - conflitos fixos da programação. Exemplo: "Pernas na sexta e Intervalado no sábado, toda semana — se estiver pesando, troque um dos dias em Perfil › Ajustar plano". O app **não troca dias sozinho**.

**O que o app usa da pessoa (sem formulário novo):**

| Registro | Onde entra hoje |
|---|---|
| Esforço 1–10 ao salvar musculação e corrida | Motor (dias de esforço alto, pernas → corrida, carga semanal), prontidão, dica de carga (≤ 7 libera subir; treino no limite segura), carga combinada, esforço típico, progressão do plano de corrida (≤ 7) |
| "Sensação" dos registros antigos | Vira esforço **estimado**, sempre marcado como tal |
| "Estou cansado" dito ao assistente | Prontidão "pegue leve" (2 dias) e segura a subida de carga |
| Corrida concluída / parcial / não | Progressão do plano de corrida |
| Aceitar / recusar ajustes | Deixa de insistir no tipo recusado (14 dias) |

O app **não diz** que "aprendeu" nada além disso.

### Etapa 2 · Revisão geral

**Botões e ações.** Abri cerca de 60 telas e janelas nas duas modalidades, em todas as áreas da lista, Painel incluído:
- 1.296 ações (botões, seletores, campos) apontam para 191 funções diferentes, e **todas existem**;
- nenhum erro de página nem de console durante a varredura.

**Navegação:**
- todas as abas nas duas modalidades sem erro;
- fechar uma janela volta para a mesma aba;
- abrir uma aba leva de 10 a 20 ms.

**Visual** (cada mudança com o motivo):
- **Perfil › Meu progresso corporal:** "80.0kg", "↓ 1.0kg" e "IMC 26.1" viraram "80,0 kg", "1,0 kg" e "26,1".
  - Motivo: o histórico de peso e o resto do app já usavam vírgula.
- **Progresso › últimos 7 dias:** "26 h 00 min" era cortado em 390 px; agora cabe.
- **Início › Seu progresso:** "Definir uma meta de força ou corri…" era cortado; agora é "Definir uma meta", com "força, corrida ou peso" embaixo.
- **Cartão de ajuste e análise:**
  - testados nos 12 temas (contraste ≥ 4,5:1) e em 320 px;
  - o aviso em Treinos fica depois dos dias da semana. Na primeira versão aparecia acima do cabeçalho; corrigido antes da entrega.

**Textos:** o assistente dizia "X dias sem treinar". Agora diz "X dias sem treino **registrado**" e oferece lançar o treino. Ausência de registro não é tratada como abandono.

### Etapa 3 · Funções inteligentes

Verificado com testes, olhando os dados e não só se o componente aparece:

| Função | Verificado |
|---|---|
| **Progressão de cargas** | Com o mesmo treino no limite (esforço 9, 9, 10), a dica **nunca** diz "suba a carga" e a prontidão não fica "boa". Com o ajuste aplicado, também não. |
| **Deload / recuperação** | Ficha assistida: semanas efetivas (testes da RC 23/24). Carga combinada: só o dia. |
| **Esforço estimado × registrado** | "Vários dias de esforço alto" só dispara com esforço **registrado**; com estimado, não. |
| **Previsões sem histórico** | Metas: sem previsão com menos de 4 semanas (RC 26). Evolução: só com 3+ sessões em 21+ dias (RC 24). Análise: sem 4 semanas, não compara com "o seu normal". |
| **Recusas** | Carga combinada (acima); ficha assistida "nunca" e "adiar" (RC 23); observações do assistente aparecem uma vez cada e podem ser desligadas (RC 20). |
| **Ausência de registro** | Texto corrigido (acima). |
| **Substituição, metas, histórico, feedback** | Regressão completa: todos os testes das versões anteriores passaram. |

### Etapa 4 · Integridade, segurança e desempenho

| Verificação | Resultado |
|---|---|
| **Persistência** | Ajuste aplicado continua depois de fechar e reabrir. |
| **Sincronização** | Num "outro aparelho" (dados locais apagados, só a nuvem), o ajuste e as metas chegam. |
| **Isolamento de contas** | Outra conta no mesmo aparelho não vê ajustes nem metas da anterior. |
| **Sem internet** | O app abre com os dados do aparelho, sem erro. |
| **Temas e preferências** | Regressão da RC 25.1/26 (tema certo pela conta, a escolha mais nova vale). |
| **Backup** | Exporta o `state` inteiro, então inclui metas e ajustes. |
| **Desempenho** | App pronto em ~0,3–0,4 s após o login simulado. 150 trocas de aba: elementos na tela estáveis (3.635), nenhum temporizador novo, +2 observadores de tela (criados uma vez), memória estável. |
| **Requisições** | Trocar de aba não grava na nuvem. Nas 150 trocas, 2 gravações, que são o "visto" do desafio do mês. |
| **Credenciais** | Nenhuma chave, token ou senha nova no código. A configuração pública do Firebase continua como sempre. |
| **Regras do Firestore** | **Não mudaram.** Metas e ajustes ficam no documento do próprio usuário, que as regras atuais já cobrem. |

---

## 2. Problemas encontrados e corrigidos (RC 27)

1. O assistente tratava ausência de registro como "dias sem treinar" → agora "sem treino registrado".
2. Números do Perfil com ponto e sem espaço → padrão brasileiro.
3. "26 h 00 min" cortado no Progresso → cabe.
4. Chamada de meta cortada no Início → texto curto.
5. **Achados durante o desenvolvimento e corrigidos antes da entrega:**
   - aplicar um ajuste com a análise fechada reabria a análise;
   - o aviso em Treinos aparecia acima do cabeçalho;
   - a análise dizia "descanso" em dia sem registro; agora "sem registro" ou, para hoje, "nada registrado ainda".

Não achei botões quebrados, erros de console nem crescimento de memória.

## 3. Funcionalidades verificadas

- Início
- Musculação e Minha ficha
- Ficha assistida
- Corrida e caminhada
- Bicicleta (como atividade registrada)
- Biblioteca
- Histórico
- Progresso e metas
- Desafios e conquistas
- Grupo (treino em dupla)
- Perfil e configurações
- Meta Assistente
- Painel administrativo: lista de contas, eventos, registro, cupons, permissões, contas excluídas, diagnóstico, conquista especial, mural

## 4. Resultado dos testes

**Testes automatizados aprovados (navegador simulado):**

| Teste | Resultado |
|---|---|
| rc27 (novo) | 41 ok |
| rc26 | 38 ok |
| rc251 | 54 ok |
| rc25 | 39 ok |
| rc24 | 32 ok |
| rc23 | 38 ok |
| rc22 | 43 ok |
| rc21-revisao | 36 ok |
| rc20-e2-assistente | 41 ok |
| rc20-e1-treino | 42 ok |
| rc19-sazonais | 44 ok |
| rc19-cupons | 79 ok |
| rc18-etapa1 | 37 ok |
| rc18-etapa2 | 26 ok |
| rc18-etapas345 | 72 ok |
| rc3 | 85 ok |
| navegador.py | 0 textos com pouco contraste |
| **Total** | **747 verificações, 0 falhas** |

Também rodaram a varredura de botões (`testes/varredura-botoes.py`) e a medição de desempenho (`testes/desempenho.py`), os dois para o site em localhost:8769. Tudo está em `RESULTADOS-TESTES-RC27.txt`.

**Os 15 cenários pedidos (rc27):**

| # | Cenário | Como foi coberto |
|---|---|---|
| 1 | Só musculação | Sugestão só de musculação |
| 2 | Só corrida | Sugestão só de corrida (volume subindo) |
| 3 | Musculação + corrida sem problema | Nada a ajustar |
| 4 | Dias intensos seguidos | Detectado |
| 5 | Pernas pesadas + corrida forte | Detectado |
| 6 | Histórico insuficiente | Sem sugestão; análise não compara com o normal |
| 7 | Esforço alto repetido | Nunca "suba a carga" |
| 8 | Ignora recomendações | Some no dia; 2 recusas = para de insistir; "Mais tarde" volta em 3 h |
| 9 | Aceita e desfaz | Ajuste aplicado e desfeito |
| 10 | Duas modalidades no dia | Um cartão com as duas sugestões |
| 11 | Temas | 12 temas legíveis; 320 px |
| 12 | Fechar e reabrir | Ajuste continua |
| 13 | Sincronização | Outro aparelho recebe o ajuste e as metas |
| 14 | Navegação | Todas as abas, as duas modalidades |
| 15 | Painel administrativo | Telas abrem sem erro |

**Testes manuais:** conferi visualmente as capturas de tela (as mesmas das prévias).

**Ainda não realizados:**
- **Celular físico:** checklist abaixo.
- **Dependem do Firebase real ou de publicação:**
  - entrar com Google (o domínio é bloqueado aqui);
  - exclusão de conta pelo Painel (Cloud Function `adminExcluirConta`);
  - atualização do app instalado pelo service worker;
  - sincronização com dois celulares reais e internet ruim de verdade.

**Limitações conhecidas (não são bugs):**
- **Corrida leve no lugar da forte:** o plano de corrida registra a sessão como ela foi feita. Ele não sabe que a sessão leve "substituiu" a forte, então a progressão da corrida não avança mais rápido por causa dela.
- **Programação com conflito fixo** (pernas antes de corrida de qualidade toda semana): o app avisa na análise, mas não troca os dias sozinho, como você pediu.
- **Código antigo** de alimentação e sono (~2.500 linhas): continua desligado, como explicado na RC 26.

## 5. O que mudou em relação à RC 26

| Área | RC 26 | RC 27 |
|---|---|---|
| Musculação + corrida | Avisos em texto (assistente) | Ajuste do dia com programado / sugerido / porquê, Aplicar / Agora não / Mais tarde e Desfazer; análise da semana |
| Recusas | — | O mesmo tipo recusado 2× em 14 dias para de aparecer |
| Treino com ajuste | — | 1 série a menos e "mantenha a carga" no dia; sessão marcada com `ajusteCarga` |
| Assistente | "dias sem treinar" | "dias sem treino registrado" |
| Perfil | "80.0kg" | "80,0 kg" |
| Versão | 2027-rc.26 | 2027-rc.27 |

## 6. Arquivos alterados

| Arquivo | Mudança |
|---|---|
| `fonte/app-plus/9996-rc27-carga-combinada.js` | **novo**: ajustes, análise, vírgula no Perfil |
| `fonte/app-plus/993-rc20-assistente-proativo.js` | textos "sem treino registrado" |
| `fonte/app-plus/9994-rc251-acabamento.js` | tamanho dos números no Progresso |
| `fonte/app-plus/9995-rc26-metas.js` | chamada da meta mais curta |
| `app-plus.js` | montado de novo |
| `app.js`, `service-worker.js`, `index.html`, `fonte/app-plus/00-…` | só a versão (2027-rc.27) |
| `testes/rc27.py` | **novo** (41 verificações, 15 cenários) |
| `NOTAS-DA-VERSAO.md`, `ROTEIRO-DE-TESTES.md`, `MAPA-DO-CODIGO.md`, `RESULTADOS-TESTES-RC27.txt` | documentação |

**Dados de usuários:** nada foi apagado nem migrado. Há um campo novo na conta, `cargaComb`, que só existe para quem decidir sobre um ajuste.

## 7. Orientações para publicação

1. Faça backup do site atual (você já tem os ZIPs anteriores).
2. Publique **todos os arquivos do ZIP** no GitHub Pages, como nas versões anteriores. Os essenciais são `index.html`, `app.js`, `app-plus.js` e `service-worker.js`.
3. **Firestore: nada a publicar.** As regras não mudaram.
4. Depois de publicar, abra o app no celular e confira em **Perfil › rodapé** se aparece "2027 RC 27". Se aparecer a versão antiga, feche o app de vez e abra de novo; o service worker troca na segunda abertura.
5. Faça o checklist abaixo nos primeiros 2 dias.

## 8. Checklist para o celular

Está em `ROTEIRO-DE-TESTES.md`, seção "2027 RC 27", com 14 itens. Em resumo:
- abrir 2 vezes por dia;
- registrar com esforço;
- testar Aplicar, Desfazer, Agora não e Mais tarde;
- conferir a Carga da semana;
- dois treinos no mesmo dia;
- metas;
- outro aparelho;
- modo avião;
- trocar de tema;
- número da aba Desafios;
- vírgulas no Perfil;
- assistente;
- Painel;
- anotar o que estranhar, com print.

## 9. Capturas

- `previa-rc27-carga-combinada.png`: sugestão, aplicado, Treinos e análise, no Zepp e no Areia.
- `previa-rc27-telas.png`: Início, Treinos, Progresso, Desafios e Perfil, nos temas escuro e claro.

---

## Sugestões futuras — não implementadas

1. Deixar o plano de corrida saber que uma sessão leve substituiu a forte, para não "perder" a semana de qualidade.
2. Botão "trocar os dias" na análise, que leve direto ao editor da programação com os dois dias já marcados. Hoje é só o aviso, como foi pedido.
3. Remover o código desligado de alimentação e sono, parte por parte, com teste a cada corte (proposto para a RC 28).
4. Teste automatizado com o Firebase Emulator (regras e sincronização reais), quando for configurado aí.

Aguardando sua aprovação. Não vou continuar desenvolvendo até você mandar.
