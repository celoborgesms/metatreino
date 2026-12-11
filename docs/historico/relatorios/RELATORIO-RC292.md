# Relatório — MetaTreino 2027 RC 29.2

**Base:** RC 29.1. Ela e a RC 29 ficam intactas nos ZIPs `MetaTreino-2027-RC29.1.zip` e `MetaTreino-2027-RC29.zip`, para voltar atrás se for preciso.

**O que mudou no código:**
- quatro partes novas da fonte:
  - `fonte/app-plus/99999-rc292-a-conquistas.js`
  - `99999-rc292-b-perfil.js`
  - `99999-rc292-c-social.js`
- ajustes na parte da Evolução, `99998-rc291-evolucao.js`;
- montagem com `python3 fonte/montar.py --versao 29.2`;
- `app.js`, `index.html` e `service-worker.js` mudaram só na versão.

**Regras do Firestore:**
- as regras atuais **não mudam**;
- a comunidade precisa de um **bloco novo**, que você acrescenta no Console: `firestore.rules.social-rc292` (instruções no topo do arquivo);
- sem esse bloco, a comunidade fica desligada e nada é enviado nem fica visível, porque o Firestore nega tudo por padrão;
- o resto do app funciona igual com ou sem o bloco.

**Onde foi testado:** só em navegador simulado (Chrome headless em 360, 375 e 390 px), com o Firebase também simulado.
- Nada foi testado em celular Android físico nem no Firebase real.
- As regras da comunidade **não foram rodadas no emulador oficial**: o ambiente de preparação não consegue baixar o emulador (o download vem de `storage.googleapis.com`, bloqueado aqui).
- No lugar dele, os mesmos cenários rodaram contra um modelo em JavaScript dessas regras (`testes/rc18-kit/regras-social.js`).
- O teste com o emulador de verdade está pronto para você rodar no seu computador: `testes/rc292-regras-social.emulador.test.js`, com as instruções no topo do arquivo.
- **Rode esse teste antes de publicar o bloco.**

---

## 1. XP e níveis: auditoria do código da RC 29.1

| Pergunta | Resposta, conferida no código | O que mudou |
|---|---|---|
| O XP é acumulado? Zera por mês? | É acumulado. O XP é **calculado de novo a partir de todo o histórico** (função pura `mtEvolucao`); não existe um saldo guardado que possa zerar. Mês e ano não aparecem na conta. | — |
| Existe limite de nível? | **Existia, sem querer:** o cálculo do nível parava em 200 (`n < 200`). | Fórmula fechada, sem teto (teste X1/X2). |
| Depois do nível 40? | O título ficava "Lenda" para sempre. | Novos títulos: Mítico (50), Titã (60), Imortal (75) e Eterno (100). A barra e os níveis continuam crescendo sem limite. |
| Editar, excluir, duplicar ou importar | Editar ou salvar de novo não soma XP. Duplicata conta uma vez. Importar o mesmo histórico dá o mesmo XP. Excluir tira só o XP daquele treino. | Testes X8, X9 e X10. |
| XP repetido por registros artificiais | **Dava:** dividir um treino em vários registros curtos rendia mais XP (até 3 por dia, cada um com 40 XP de base). | Registros da **mesma modalidade no mesmo dia** contam como um treino só, com a duração somada (teste X4). |
| Registros muito curtos | **Contavam:** uma musculação de 1 série e 2 minutos valia 40 XP. | A musculação só conta com 10 min ou mais, ou com 4 séries ou mais no dia (teste X5). Cardio continua exigindo 5 min ou mais e um ritmo possível. |
| Duração ou distância impossível | Já era filtrada: ritmo fora do possível e mais de 10 h ficam fora. | Mantido (teste C13 da RC 29.1). |
| Duplicidade de XP entre treino, recorde, troféu e marco | **Havia:** o marco "10 treinos" e o troféu "10 treinos" pagavam pelo mesmo feito; o mesmo com 100 treinos e com 100 e 500 km. | Os marcos que repetiam um troféu saíram. Ficaram só os que não têm troféu: 25, 200, 300, 500 e 1000 treinos; 50, 250 e 1000 km (teste X6). |
| Bônus "plano cumprido" nas semanas antigas | Usava o tamanho do plano **de hoje** para semanas antigas (limitação já apontada na RC 29.1). | Agora o app guarda uma foto semanal do tamanho do plano (`state.evoPlano`, só números, no máximo 60 semanas). Semanas antigas sem foto continuam como antes, para não mexer no XP de ninguém (teste X7). |
| Perda por inatividade | Não existe, e continua não existindo. 400 dias parado não muda o XP (teste X11). | — |
| Usuários antigos | O histórico inteiro é reconstruído; troféus sem data entram na data do primeiro treino. | — |

**Sobre "não reduzir o XP arbitrariamente":** os valores de XP não foram mexidos. O XP só cai onde havia contagem dupla comprovada: o marco que repetia um troféu, ou um treino dividido em vários registros.

## 2. Conquistas e XP

Na aba **Desafios › Conquistas**, cada conquista agora mostra:
- nome e descrição (a condição);
- **XP** (ganha: "+40 XP"; bloqueada: quanto vale);
- estado (ganha / em curso / bloqueada);
- data em que foi ganha;
- progresso.

Também mudou:
- **Conquistas bloqueadas agora abrem.** Antes, tocar nelas não fazia nada. Mostram estado, "como conseguir", progresso, quanto falta e quanto XP vale.
- **Bug corrigido:** a tela de detalhe de uma conquista bloqueada mostrava "Conquistado em: antes do app registrar datas" e os botões de compartilhar.
- A conquista secreta continua secreta, sem mostrar nem o XP.
- **Duplicações retiradas:**
  - o atalho "Minhas conquistas" saiu do Perfil;
  - os botões Troféus/Medalhas saíram da tela Evolução, que agora só aponta para *Desafios › Conquistas*;
  - o XP das conquistas continua listado no histórico de XP da Evolução, separado do XP de treino.

## 3. Configurações (engrenagem) e Perfil

**Perfil (antes: 2.200 px de altura; agora: menos de 900 px):**
- foto e nome;
- comunidade: publicações · seguidores · seguindo, @ e "Editar perfil";
- nível, título, XP e atributos;
- no topo, dois botões redondos: **Comunidade** (com o número de pedidos para seguir) e **engrenagem**.

**Configurações (abre pela engrenagem):** um índice com as 8 categorias e, abaixo, as listas:

| Categoria | O que tem (mesmas opções de antes, mesmas funções) |
|---|---|
| Conta | plano/Premium, editar dados pessoais, formas de entrar, trocar senha, sair |
| Treino e plano | musculação ↔ corrida, plano atual, meu plano, modalidade, troca de equipamento/terreno, trocar/encerrar plano, estou com dor, férias, rotina de trabalho, meu grupo, botão "usei carga extra", abrir na modalidade do dia |
| Aparência | tema e cores, estilo dos ícones, personalizar início, personalizar progresso |
| Sons e vibração | som do cronômetro (com bipes e preparação), **vibrar no fim do descanso** (antes só dentro do cronômetro), áudio dos vídeos |
| Meta Assistente | personalidade e iniciativa (antes só dentro do assistente) |
| Privacidade e comunidade | perfil na comunidade, privado/público, solicitações, seguidores, bloqueados, apagar perfil da comunidade |
| Seus dados | relatório PDF, plano em PDF, seus dados, sincronização, backup, começar do zero, excluir conta |
| Ajuda e sobre | fale com a gente, FAQ, privacidade, termos, versão |

**Detalhes de comportamento:**
- O Voltar do Android fecha primeiro a janela aberta e depois as Configurações.
- Tocar na aba Perfil sempre leva ao Perfil.
- **"Notificações" não virou categoria:** o app não manda notificações do sistema. Não faria sentido criar a categoria sem a função.

**Peso no lugar certo:** peso, altura, IMC, registrar peso, todas as pesagens, meta de peso (com a previsão da RC 29.1) e fotos de evolução viraram o bloco **"Peso e corpo" no Progresso**, que dá para reordenar ou ocultar como os outros. Junto com isso:
- registrar o peso no Progresso continua no Progresso (antes pulava para o Perfil);
- o gráfico de peso do cartão saiu, porque o Progresso já tem o gráfico "Peso" na Evolução;
- a meta de peso aparece uma vez só, no bloco: "Suas metas" ficou com as metas de força e de corrida;
- os atalhos de peso do Início levam a esse bloco.

**Outras duplicações retiradas:**
- "Personalizar início/progresso" existiam no rodapé das telas e no Perfil; ficaram só em Configurações › Aparência. Segurar um bloco para reorganizar continua funcionando.
- "Resumo da semana" e "Biblioteca" saíram das opções: o Resumo aparece no cartão do Início depois do treino, e a Biblioteca tem atalho no Início.

## 4. Meta Assistente: balão flutuante

Auditado, sem mudar a inteligência:
- **Posição:** canto inferior direito, acima da barra de abas (teste C19).
- **Fica escondido:** na aba Treinos (execução do treino, já era assim) e, agora, dentro de Configurações e Comunidade. Nessas duas ele cobria valores e botões à direita, e as Configurações já têm a seção do assistente.
- **Sobreposição:** no fim da rolagem de Início, Progresso, Desafios e Perfil, nada fica embaixo do balão.
- **O aviso que sai do balão** some sozinho em 8 s e também some nas Configurações e na Comunidade.
- **Ao abrir, a tela atual é preservada:** o assistente é uma janela por cima.
- **Não há botão duplicado:** a seção nas Configurações abre só a tela de personalidade.
- As quatro personalidades e as regras da RC 29.1 não mudaram (teste A20/A21 da RC 29.1 continua passando).

## 5. Comunidade (seguir alunos): viável e implementada na estrutura atual

**Análise:**
- Dá para fazer só com o Firestore e o login que já existem, sem servidor nem serviço novo.
- **Custo:**
  - abrir o feed = 2 consultas (até 30 leituras);
  - curtir = 1 gravação;
  - compartilhar = 1 consulta (lista de seguidores) + 1 gravação.
- Nada roda em segundo plano. Fora da aba Perfil, a comunidade não é consultada (teste S34).

**Coleções novas** (o documento privado `usuarios/{uid}` não é tocado):
- `perfis` com as subcoleções `seguidores`, `seguindo` e `bloqueados`;
- `nomesUsuario`, que garante um @ único;
- `posts` com a subcoleção `comentarios`.

**Funções implementadas:**
- seguir e deixar de seguir;
- perfil público ou privado (**começa privado**) e aprovação de pedidos;
- recusar ou remover seguidor e bloquear;
- buscar pelo @;
- feed;
- **compartilhar por escolha:** você escolhe a atividade e escreve uma legenda opcional;
- curtir (uma por pessoa), comentar (até 300 caracteres) e apagar;
- apagar o perfil da comunidade, o que também acontece ao excluir a conta.

**Privacidade:**
- **Uma publicação leva só o resumo:** tempo, séries, nº e nomes dos exercícios, km, ritmo ou velocidade.
- **Nunca vão** peso, medidas, fotos, cargas, esforço, metas nem e-mail. As regras recusam qualquer campo além desses (testes S8 e S15).
- O perfil público mostra só nome, @, nível e título.
- O histórico não é compartilhado automaticamente.

**Segurança (regras):**
- Só contas autorizadas no MetaTreino participam. Uma conta Google qualquer não lê nada (S4).
- Ninguém altera a publicação de outra pessoa, só a própria curtida (S15).
- Ninguém se aprova sozinho num perfil privado (S23).
- Bloqueado não abre o perfil nem pede para seguir (S22).
- Consultas "abertas" à coleção de publicações são negadas (S9).
- Apagar uma publicação não apaga o treino (S28).

**Limites conhecidos** (também escritos no topo do arquivo de regras):
- As regras não limitam a quantidade de comentários por minuto; o app espera 4 s entre um e outro.
- Quem foi bloqueado por um perfil **público** ainda consegue ler as publicações públicas dele se montar a consulta à mão (pelo app, não). Para esconder de alguém: perfil privado + bloquear.
- Quem segue um perfil privado vê as publicações feitas depois da aprovação e as 30 mais recentes de antes.
- A busca mostra nome, @ e nível de qualquer conta autorizada.
- Mensagens diretas, notificações de curtida e o feed "Descobrir" ficaram de fora desta primeira versão, de propósito.

## 6. Outras correções

1. **Nível com teto em 200:** corrigido (seção 1).
2. **Conquista bloqueada mostrava "Conquistado em" e "Compartilhar"** na tela de detalhe: corrigido.
3. **XP contado em dobro:** marco e troféu pelo mesmo feito; treino dividido em vários registros; registros curtos. Corrigido.
4. **Opções em dois lugares:** conquistas, personalizar telas, peso, meta de peso. Corrigido (seção 3).
5. **Registrar peso fora do Perfil jogava a pessoa no Perfil:** corrigido.
6. **Balão do assistente cobrindo valores à direita** nas listas de opções: corrigido.

## 7. Resultado dos testes

Detalhes em `RESULTADOS-TESTES-RC292.txt`. Tudo em navegador simulado, com o Firebase simulado.

| Conjunto | Resultado |
|---|---|
| `testes/rc292.py` (novo): XP, conquistas, Configurações, Perfil, Progresso, balão do assistente, comunidade com 4 usuários, 360/375/390 px | **78 ok, 0 falhas** |
| `testes/rc291.py` | 64 ok, 0 falhas |
| `testes/rc29.py` | 82 ok, 0 falhas |
| Regressão completa (21 conjuntos anteriores) | **864 ok, 0 falhas** |
| Varredura de botões (toda função chamada por um botão existe) | 0 faltando |
| Varredura geral (`navegador.py`) | 0 telas mais largas que o celular, 0 janelas falhando, 0 ids repetidos, 0 contraste baixo |

**Observações:**
- A varredura geral mostra 3 avisos de "fonte não carregou". São as fontes do Google bloqueadas pela rede do ambiente de teste e aparecem igual na RC 29.1.
- Três testes antigos foram ajustados porque as coisas mudaram de lugar (lista no arquivo de resultados). O que eles conferem continua igual.

## 8. Rollback

Para voltar à RC 29.1, publique os arquivos do `MetaTreino-2027-RC29.1.zip`.
- Os dados continuam compatíveis: a RC 29.2 só acrescenta `state.evoPlano`, que a 29.1 ignora.
- Se o bloco da comunidade já tiver sido publicado, pode deixá-lo: a 29.1 não usa essas coleções. Para remover a comunidade de vez:
  1. apague o bloco das regras;
  2. no Console, apague as coleções `perfis`, `nomesUsuario` e `posts`.
