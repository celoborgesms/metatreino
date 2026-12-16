# Auditoria RC 35.4 — MetaTreino (base RC 35.3)

Método: código real da 35.3, prints de Marcelo (16/12 16:37), auditorias paralelas somente-leitura
(cabeçalho/avisos/Premium/temas, `conheca/`, corrida × musculação, descanso) e capturas AMOLED em
Chromium headless com Firebase simulado. **Não** é auditoria de aparelho físico nem de Firebase real.

## Vereditos pedidos

### Prontidão duplicada — Marcelo tem razão
O card da Home é a fonte principal. Na 35.3 o sino contava a prontidão de rotina no badge todo dia
(prioridade 50), duplicando o card. Correção: badge só com proposta/alerta relevante; a central
continua guardando o aviso; notificação do sistema só em mudança relevante (pegue leve, dor/fadiga,
deload) ou lembrete ativado, com dedupe por dia/nível/motivos e respeito ao dispensado
(`MT354.prontidaoDecisao`, testado).

### Premium sem o assistente — não esvaziou, estava mal vendido
O erro era vender "Meta Assistente" na tabela quando ele já não existia. O valor real do Premium já
estava no código e mal exposto: ficha assistida, evolução completa (força por exercício + equilíbrio),
previsão de metas, biblioteca completa, PDFs/relatório, todos os temas, personalização completa e
clima. A 35.4 remove o recurso fantasma (`MT_RECURSOS.assistente` apagado — avisos/prontidão/resumo
ficam no Básico, como deve ser: segurança não é paywall) e reescreve a tabela com esses itens.
**Não vale** colocar atrás de paywall: prontidão, dor/segurança, descanso/notificação, registro,
histórico essencial, resumo da semana. **Vale** (já existe): análise profunda e acabamento.
Recomendação comercial priorizada: 1) vender análise (evolução completa + previsão) com tela real;
2) ficha assistida como "propostas com antes/depois"; 3) temas/personalização como acabamento.
Nenhum gate novo foi criado; direitos de Premium/Básico e cupons intactos.

### Temas e roleta — manter temas, tirar a roleta
São **11 temas** (9 permanentes + Natal/Ano Novo sazonais). Básico: 4 permanentes (Brasa, Areia,
Ametista, Ardósia) + tema da temporada. Premium: 9 + temporada. A tabela antiga dizia "2 × 10" e a
`/conheca` "4 × 9" sem temporada — os dois errados/incompletos; corrigidos para "4 + temporada ×
9 + temporada". A "roleta" era o carrossel que **aplicava o tema ao parar de deslizar** — escolha
acidental, sem valor. Substituída por grade explícita (toque escolhe, "Em uso"/"Premium" visíveis),
no cadastro e em Perfil › Aparência. Nenhum tema removido; sazonais e claros intactos.

### Corrida × musculação — corrida ainda fecha a semana melhor
A corrida tem motor semanal fechado (avalia → decide uma mudança → remonta → explica, com histórico
de decisões). A musculação tinha peças boas dispersas (gerador, dicas por exercício, propostas
avulsas) sem fechamento de semana nem "porquê" da sessão. A 35.4 fecha o laço em leitura/proposta,
sem reescrever o gerador nem mudar plano/carga sozinha:
- fechamento da semana em Treinos (cumprimento sem inflar com extras, RPE/exaustos, dor primeiro,
  deload não avança, falta não se empilha) apontando para as propostas que já existem;
- "porquê" do dia com fase do ciclo e esforço alvo/RIR por fase;
- resumo da semana em lugar próprio discreto.
Fila priorizada (não entrou, com motivo): deload assistido pelo histórico de decisões; rebalancear
divisões 4 dias clássico/2 dias avançado com aceite (P7); catálogo de casa (remada com mochila,
posterior de ombro sem barra); terra na força como opção (P4); semana com menos tempo na musculação;
halteres ajustáveis/peso máximo; deltoide em 3 partes na contagem (P6 completo, exige migração).

### Gráficos — bons no essencial, com ressalvas
Pela captura de Progresso (dados simulados) e pelo código: frequência/volume/peso têm período,
comparação com período anterior e toque para valores — ajudam a decidir. Ressalvas honestas:
- gráfico de frequência mostra barras sem eixo Y rotulado (só "0" e meta tracejada explicada em texto);
- "+160% vs. período anterior (5)" com base pequena exagera a leitura — percentual com poucos dados
  engana; recomendação: mostrar absoluto primeiro (já mostra) e suavizar % com base < 10;
- "Agachamento ≈ +35% em 35 dias (poucos registros)" já se protege com o aviso — bom;
- mapa muscular Frente/Costas e recuperação seguem corretos após a RC35.
Correção segura nesta versão: nenhuma redesenho; fica a recomendação acima para a próxima.

### Aba por aba
- **Início:** bom; o problema era o cabeçalho (sino sobre a marca) — corrigido com grade fixa.
  Personalizar voltou visível no fim. Excesso: cards de aviso competindo — badge do sino agora só
  quando pede atenção.
- **Treinos:** era a aba mais poluída antes da ação: card genérico "AVISO DO TREINO" removido;
  virou linha compacta "Ajustar hoje" + porquê do dia + semana. Selo "Não iniciado" convivendo com
  cronômetro pausado corrigido para Pausado/Em andamento. "5 para aliviar" virou "5 exercício(s)
  para aliviar a carga". Barra inferior cobrindo conteúdo: respiro inferior aumentado.
- **Desafios:** sem mudança estrutural nesta versão; badge de novidade continua. Recomendação:
  conferir se conquistas/medalhas não duplicam o resumo de Progresso.
- **Progresso:** gráficos úteis (acima); Personalizar visível no fim; excesso de blocos é do aluno
  controlar pela personalização — agora descobrível.
- **Perfil:** ficou bom na estrutura (identidade, plano, comunidade, nível/XP). Sem referências ao
  assistente/personagem na interface; temas agora em grade legível. Ações perigosas (sair/excluir)
  seguem nas configurações, sem destaque indevido. Recomendação: agrupar conta/dados/privacidade
  num bloco só numa próxima versão — mudança estrutural, não foi feita às pressas.

### Cronômetros — são dois, e nenhum finge contagem ao vivo
- **Sessão de treino** (o do print, "0m 02s / pausado"): não tinha notificação nenhuma — por isso
  nada apareceu na barra. Agora: botão **Reiniciar tempo** com confirmação (só zera o tempo, séries
  ficam) e notificação silenciosa da sessão ("Treino em andamento · desde HH:MM · cerca de X min"),
  atualizada ao minimizar/pausar/continuar e em marcos de 5 min, sem competir com o descanso.
  Persistência já era correta (horários salvos; fechar/reabrir não perde; duração salva no histórico
  sem pausas; >3h pergunta).
- **Descanso:** a persistente atualizava em marcos de 15 s e o texto "Faltam 1:23" congelava
  minimizado, parecendo travada. Agora o título é o horário exato ("Descanso até 16:52"), o corpo
  diz "faltam cerca de 1 min · termina às 16:52:10", atualização em marcos de 5 s com a página viva
  e ao minimizar/voltar/ajustar/pausar, `timestamp`/`showWhen` no término. Limite real: PWA no
  Android não garante segundo a segundo com app congelado — por isso o horário exato manda.
  Também ganhou **Reiniciar** (volta ao tempo programado da série, com confirmação, mantém pausa).

## Bugs corrigidos nesta versão
1. Sino sobrepondo "METATREINO" e apertando o clima (causa: sino sem `order`, marca flexível sem
   encolher). Grade fixa logo/marca/clima/sino/foto, testada 320/360/412px.
2. Card genérico "AVISO DO TREINO" permanente em Treinos.
3. Badge do sino duplicando prontidão de rotina.
4. Personalizar escondido por CSS (`display:none` da RC29.2) — visível de novo.
5. Tabela de planos vendendo Meta Assistente; temas "2 × 10" errados.
6. Carrossel de temas aplicando ao deslizar.
7. `/conheca` vendendo assistente/personagem/chat, paleta antiga, temas incompletos.
8. Selo "Não iniciado" com sessão pausada; "para aliviar" sem objeto.
9. Barra inferior cobrindo o fim do conteúdo (respiro inferior).
10. Notificação do descanso com tempo congelado fingindo precisão.

## Restante por severidade (não corrigido, sem fingir)
- **Média:** percentual de evolução com base pequena; eixo Y do gráfico de frequência.
- **Média:** oferta de nível pós-35.3 — confirmar no aparelho se continua alcançável sem chat.
- **Baixa:** agrupar conta/dados/privacidade no Perfil; duplicação Desafios × Progresso.
- **Externa:** regras do Firestore da 35.3 (contador) e chave do YouTube restrita seguem sem
  confirmação de publicação; `firestore.rules` não foi tocado nesta versão.
