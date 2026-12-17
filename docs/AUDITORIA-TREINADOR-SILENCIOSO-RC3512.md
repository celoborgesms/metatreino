# Auditoria de separação — treinador silencioso (RC 35.12)

Data: 17/12/2026  
Branch de trabalho: `limpeza-treinador-silencioso-rc3512`

## Objetivo

Separar o que ainda fornece dados e orientações ao aplicativo da antiga interface de conversa do Meta Assistente. Esta etapa é conservadora: não removeu funções JavaScript cuja dependência ainda aparece no código.

## O que deve ser preservado

### Motor de observações e recuperação

Em `app-plus.js`, o bloco de recuperação/treino define e exporta:

- `mtMotor`
- `mtMotorRpe`
- `mtExtrasEntre`
- `mtMotorCorrida`
- `mtMotorHTML`
- `mtMotorHojeHome`
- `respostaRecuperacao`

`mtMotorHojeHome()` seleciona o sinal relevante para o Início, evitando duplicar alertas que já aparecem em outros cartões. `respostaRecuperacao()` transforma os sinais em explicação textual. Esse núcleo é a base que deve permanecer independente de qualquer chat.

Também devem ser preservadas as regras de segurança e contexto que afetam recomendações: fadiga, esforço registrado, recuperação, corrida, retomada de plano, dor e supressão de aumento de carga quando há baixa prontidão.

### Funções antigas que ainda têm dependências

A auditoria encontrou referências cruzadas entre `app.js` e `app-plus.js` para:

- `MA_ANSWERS` e respostas adicionadas por módulos posteriores;
- `maNudge`, `maNudgeAtivo` e `openAssistant()`;
- `maThread`, `maReply()` e `renderAssistant()`;
- evolução de nível, orientação de prova e retomada;
- mensagens/sugestões enviadas pelos alunos e alguns fluxos administrativos.

Portanto, o antigo assistente não é apenas uma tela isolada. Há recursos posteriores que ainda chamam essas funções para exibir avisos, explicar decisões ou concluir fluxos. Apagar todo o bloco de conversa agora poderia quebrar funcionalidades mesmo que o botão esteja oculto.

## O que está visualmente desativado

O CSS da RC35.12 oculta a interface antiga (FAB, balão, conversa, entrada de texto, sugestões e avatar). O elemento `#ma-fab` ainda existe no HTML, e vários trechos consultam sua presença antes de atualizar o estado visual. Nesta etapa ele foi mantido para evitar regressões.

A apresentação da tela de entrada foi corrigida: não promete mais “Meta Assistente para tirar dúvidas”; agora descreve avisos sobre treino, recuperação e evolução com base nos registros.

## Plano seguro para a próxima etapa de código

1. Extrair o motor `mtMotor*` e a seleção de orientação do Início para um módulo claramente independente, sem mudar suas regras nem os nomes globais usados hoje.
2. Criar uma camada de compatibilidade temporária para os pontos que ainda chamam `MA_ANSWERS`, `maNudge` ou `openAssistant`.
3. Migrar cada chamada antiga para uma ação direta do Início/notificações ou para o fluxo administrativo correspondente.
4. Só então remover conversa, histórico local de chat, avatar, personalidades e comandos que não tenham mais chamadas ativas.
5. Executar todos os testes automatizados e comparar os fluxos de treino, recuperação, progressão, corrida, notificações e comunidade antes de integrar à `main`.

## Resultado desta etapa

- Nenhuma regra de treino, recuperação, carga, histórico ou Firebase foi alterada.
- Nenhum bloco de lógica antigo foi apagado sem prova de independência.
- Foi corrigido o texto residual da tela de entrada.
- A refatoração estrutural ficou isolada nesta branch para revisão e testes antes de chegar à `main`.

**Conclusão:** o motor de observações já tem uma fronteira funcional identificável; a interface antiga ainda está acoplada a fluxos de evolução, corrida e mensagens. A limpeza correta precisa ser feita por migração gradual, não por exclusão em massa.


## Correção paralela — rótulo das configurações

Na auditoria da RC35.12 foi localizado o conflito visual relatado: a camada RC35.3 reescrevia a categoria `assistente` como “Avisos do treino”; a RC35.5 também definia esse título em `CFG_SECOES`; a RC35.9 reescrevia a mesma categoria como “Notificações” e repetia a normalização a cada 5 segundos. Isso fazia o nome oscilar quando a tela era renderizada.

Na branch desta PR, o nome da categoria foi padronizado como “Notificações” nas camadas RC35.3 e RC35.5, alinhado à RC35.9. O atalho abre diretamente `mt359ConfigNotificacoes()`. Os textos do sino e dos avisos contextuais continuam como “Avisos do treino”; não foram removidos nem alterados os motores de treino, recuperação ou notificações.

Foi acrescentada uma verificação de regressão em `testes/rc353.py`, que aguarda mais de 5 segundos e confere se o título permanece estável. A verificação automatizada de navegador ainda precisa ser executada antes de integrar esta branch à `main`.
