# MetaTreino 2027 RC 19 — relatório

## Ajuste 3 — temporadas pelo tema, abertura com a ilustração do Início e card da semana (vale este)

**Arquivos mudados:**
- parte 990 (refeita);
- parte 96 (opções do card da semana);
- parte 95 (uma linha: o card da semana guarda distância e tempo separados).

**Iguais à RC 19 entregue** (conferido com `cmp`): parte 97 (abertura e Metamorfose), parte 991, `firestore.rules.cupons-rc19` e `index.html`. As regras e o banco não mudaram: o controle novo fica em `state.prefs.temaTemp`, junto das outras preferências da conta. A versão continua `2027-rc.19`.

### 1. Regras do tema (membros novos e antigos)
| Quando | O que acontece |
|---|---|
| Datas dos temas | Não mudaram: Natal de 1º/11 a 26/12 e Ano Novo de 27/12 a 2/1. Quem nunca escolheu tema continua no Natal desde 1º/11. |
| 26 a 30/11 | **Aviso** no Início (logo abaixo da frase do dia) e pelo Meta Assistente: "Em 1º de dezembro o app muda sozinho para o tema Natal… Quer aplicar agora?". Os botões são **Aplicar agora**, **Manter meu tema** e ✕. Aparece uma vez. Não aparece para quem já está no Natal. |
| **1º/12** | O tema **Natal é aplicado sozinho** para todos, inclusive quem tinha escolhido outro tema. O tema de antes fica guardado. |
| 23 a 26/12 | Aviso do Ano Novo: "Em 27 de dezembro o app muda sozinho…", com **Ok** e **Manter meu tema**. |
| **27/12** | O tema **Ano Novo é aplicado sozinho**. |
| 3/1 | Volta o tema de antes (mecanismo que já existia na parte 87). |
| Troca manual depois de aplicado, ou "Manter meu tema" | Vale a escolha da pessoa até o fim do ciclo: o app não aplica mais Natal nem Ano Novo. "Manter meu tema" no aviso do Ano Novo vale só para o Ano Novo: em 27/12 volta ao tema de antes. **No próximo ano a regra recomeça.** |

**Decisões que tomei (confirme):**
- A aplicação automática do Natal é em **1º/12**, e não em 1º/11, quando o tema passa a aparecer. Escolhi assim porque a época de Natal do app (abertura e mensagens) começa em 1º/12. Trocar o tema de quem escolheu outro já em novembro seria cedo demais. Mudar a data é uma linha.
- Só conta como **troca manual** o toque de verdade no seletor de temas. O app também troca o tema sozinho, por exemplo ao abrir com a escolha salva na conta, e isso não pode ser confundido com uma escolha da pessoa.
- **"Notificação"** aqui é o aviso dentro do app: cartão no Início e mensagem do Meta Assistente. O MetaTreino não tem notificação push. Para ter, seria preciso Firebase Cloud Messaging e um servidor ou Cloud Functions para disparar, o que não cabe no plano gratuito sem mudar a arquitetura.

### 2. Abertura
- **Tema Natal ativo, de 1º a 25/12:** a abertura de sempre ganha, no mesmo desenho, **a mesma ilustração do Início no tema Natal** (`NATAL_CENA`, parte 87). São a estrela de Belém com o feixe de luz, a lapinha com Maria, José e o Menino na manjedoura e o pinheiro com luzes. O enquadramento é mais próximo e maior. Os elementos aparecem em sequência depois da bandeira: estrela, feixe, pinheiro, lapinha. Abaixo do METATREINO vem "Tempo de Natal" até o dia 24, ou "Feliz Natal!" com a mensagem no dia 25.
- **Tema Ano Novo ativo (27/12 a 2/1):** fogos acima da montanha e o ano em destaque, com "Um novo ciclo se aproxima" até 31/12 e "Feliz Ano Novo!" em 1º e 2/1.
- **Outro tema** (escolhido ou mantido), ou 26/12 e 3 a 5/1: **abertura normal**. A cena separada e o liga/desliga do Perfil saíram.
- A abertura segura até ~3,8 s para dar tempo de ler, só quando o app já estaria pronto antes disso. Com "reduzir movimento", a cena aparece parada. Se o app estiver aberto à meia-noite do dia 25 ou do dia 1º, a cena passa uma vez com a mensagem nova.

### 3. Compartilhar a semana
O card da semana nunca mostrou cargas nem ritmo. Ele mostra a contagem, a distância e o tempo. Por isso as opções novas são as que fazem sentido nele: **"Distâncias (km)"** e **"Tempos de treino"**. Desligadas, o card mostra só quantos treinos e quais foram, sem km e sem minutos nos números e na lista. A escolha fica lembrada no aparelho, como as do treino. Só a imagem muda; os registros continuam completos.

### Testes do ajuste 3 (simulação, Chromium sem tela, relógio controlado)
**`testes/rc19-sazonais.py`: 44 ok, 0 falha.** Cobre:
- **Membro antigo com Ardósia:** em 27/11 continua no tema dele e vê o aviso no Início e no assistente. Em 1º/12 o Natal entra sozinho e a abertura já sai de Natal. Em 27/12 passa ao Ano Novo e em 3/1 volta à Ardósia.
- **Troca manual para Areia em 2/12:** continua Areia no dia seguinte e em 27/12. Em 1º/12/2027 o Natal volta sozinho.
- **Aviso:** "Aplicar agora" aplica o Natal. "Manter meu tema" mantém o tema em 1º/12 e em 27/12. "Manter meu tema" no Ano Novo faz voltar ao tema de antes em 27/12.
- **Conta nova:** fica no Natal.
- **Abertura:**
  - datas 01/12, 24/12, 25/12, 26/12, 27/12, 31/12, 01/01, 02/01, 03/01 e 20/11;
  - lapinha, estrela e pinheiro dentro do desenho;
  - outro tema → abertura normal;
  - tempo de leitura, reduzir movimento e virada do dia 25 com o app aberto.
- **Card da semana:** as duas opções aparecem; desligadas, não sobra km nem tempo no card e os dados originais ficam intactos; a escolha fica lembrada.
- **Regressão:** aniversário e Metamorfose.

**Regressão:**
- `rc19-cupons` 79/0, `rc18-etapa1` 37/0, `rc18-etapa2` 26/0, `rc18-etapas345` 91/0 e `rc3` 99/0.
- `navegador`: nenhuma janela com falha.
- `rc2` e `beta40/43/46/49/52/53/55/64`: mesmo resultado da RC 18, rodando as duas no mesmo ambiente.
  - Uma exceção, explicada: rodando em dezembro, o `beta40` clica fora de uma janela 3 s depois de abrir o app, e nessa hora a abertura de Natal ainda está na tela. Com a espera zerada só para o teste, o resultado ficou idêntico ao da RC 18.
  - Na prática: durante esse ~1 s a mais, um toque fecha a abertura, como já acontecia quando o carregamento demorava.
  - No `rc18-etapas345`, o teste do tempo da abertura passou a rodar num aparelho que recusou o tema da temporada, para medir a abertura normal.

### Depende de aparelho real (não testado em celular)
- abrir o app em 1º/12 com outro tema e ver a troca para o Natal já na abertura;
- o aviso de 26 a 30/11;
- trocar o tema à mão e conferir que não volta;
- dois celulares com a mesma conta: a escolha passa pela conta;
- fluidez e nitidez da lapinha na abertura num Android intermediário;
- iPhone.

---

Base: RC 18 entregue (`MetaTreino-2027-RC18-incremental.zip`, com o ajuste dos carregamentos aprovado). Versão `2027-rc.19` nos 5 lugares.

## 1. O que mudou

| Pedido | Onde | Como |
|---|---|---|
| **Metamorfose: tirar o coração** | parte 97 | `coracao` saiu das formas, da corrida (a etapa 🧩 vira cronômetro) e da reserva. |
| **Metamorfose: objetos completos, não sombras** | parte 97 | Camada nova `MT_DETALHES`. O traço luminoso continua se transformando, como na versão aprovada. Quando ele chega na forma, os detalhes do objeto se desenham, linha por linha: contornos internos, preenchimento sutil e "furos" na cor do fundo. **Anilha:** aro, furo central, 3 pegas e "20 KG". **Halter:** anilhas em degrau e recartilhado. **Barra:** anilhas, presilhas e recartilhado. **Kettlebell:** alça vazada, reflexo, base e "16 KG". **Ficha:** prendedor, título, 4 caixinhas (2 marcadas) e linhas. **Pino:** círculo vazado com a bandeira quadriculada. **Tênis:** perfil lateral redesenhado, com entressola, solado, cadarço com ilhoses, calcanhar e costura. **Pista:** raias e linha de chegada. **Cronômetro:** 12 marcas, coroa e ponteiros (o dos segundos gira). Antes do próximo objeto, os detalhes se apagam. Velocidade, etapas reais, M final, cores do tema e "reduzir movimento" (detalhes aparecem sem animação) continuam iguais. |
| **Natal** | parte 990 (nova) | Animação própria, separada da abertura e do tema de Natal. Ver item 2. |
| **Ano Novo** | parte 990 | Fundo noturno, 5 fogos em SVG, ano em destaque com brilho dourado e "Feliz Ano Novo! Que seja um ano de novas conquistas!". |
| **Gerenciador de cupons** | parte 991 (nova) + `firestore.rules.cupons-rc19` | Ver item 3. |
| **Correção encontrada nos testes** | parte 97 | No dia do aniversário, a 2ª visita ao Início dava erro: o cartão novo da RC 18 removia o `#bday-title`, onde o `renderHome` do app.js escreve. O elemento agora continua existindo, oculto, e a mensagem nova é reposta. |

## 2. Natal e Ano Novo: decisões

- **Quando aparece (hora local do aparelho):** o Natal vai da noite de 24/12, a partir das 18 h, até o fim do dia 25. Escolhi incluir a véspera porque no Brasil a ceia é o centro do Natal. Em dezembro inteiro já existem o tema de Natal e o estilo Natal no compartilhamento; a frase "Feliz Natal" fora da data ficaria fora de contexto, como você mesmo apontou. O Ano Novo vai de 1º a 2 de janeiro, e o ano em destaque é o que começou.
- **Uma vez só:** a marca fica no aparelho, por conta e por ano (`mt_saz_<uid>_natal_2026`). Ela é gravada quando a animação começa, então fechar no meio não faz aparecer de novo. Em outro celular, a pessoa verá uma vez lá também (isso evita gravar na nuvem).
- **Não atrapalha:** só aparece no Início, depois da abertura, e nunca com montagem de plano, janela aberta, descanso do cronômetro ou séries abertas no treino de hoje. Se estiver ocupado, espera. Com o Início aberto, o app confere a data a cada 30 s, para pegar a virada do ano.
- **Duração e saída:** cerca de 4,6 s, e some sozinha. "Fechar" ou um toque em qualquer lugar saem na hora. Com "reduzir movimento", a cena fica parada por 5,5 s.
- **Perfil › Datas especiais** (visível de 20/11 a 2/1): Natal Tradicional / Cristã / Não mostrar, liga/desliga do Ano Novo, "Ver Natal" e "Ver Ano Novo" (a prévia não conta como vista). As opções ficam salvas na conta (`state.prefs.natalEstilo`, `state.prefs.anoNovoAnim`).
- **Tradicional:** céu noturno, lua, estrela brilhando, trenó com duas renas cruzando o céu, neve e fio de luzes piscando. A frase é "Que o seu Natal seja de paz, alegria e boas conquistas." Você não pediu uma frase para esse estilo; se quiser outra, é só trocar uma linha.
- **Cristã:** estrela de Belém com o raio de luz descendo sobre a manjedoura, luz suave e a mensagem que você pediu, completa.
- Tudo é desenhado no próprio código (SVG/CSS): sem imagem, sem internet e sem biblioteca. A parte inteira tem 19 KB.

## 3. Cupons promocionais: como funciona

**Análise antes de fazer.** Já existe o "Cupons de Premium" (Beta 48): códigos aleatórios de 8 caracteres, um uso cada, com intervalo de 30 dias por pessoa (`cupom`/`cupomEm` na conta). Ele continua igual. O promocional é um sistema ao lado:

- `cuponsPromo/{CODIGO}` guarda `codigo`, `dias`, `limite` (ou vazio), `usos`, `inicio`, `fim` (ou vazio), `status` (ativo/cancelado/arquivado), `criadoEm` e `atualizadoEm`/`arquivadoEm`.
- `cuponsPromo/{CODIGO}/usos/{email}` é o registro de cada utilização: e-mail, uid, dias, prazo dado e data do servidor.
- O Premium vai para `usuariosAutorizados/{email}` (`plano`, `premiumAte`, `cupomPromo`, `cupomPromoEm`), com campos próprios. O intervalo de 30 dias dos cupons antigos não é afetado.
- **Benefício:** dias de Premium, somados ao prazo atual (Premium com prazo ou fim do teste), do mesmo jeito dos cupons antigos.

**Aluno.** É a mesma tela "Tenho um cupom", que agora aceita de 3 a 20 letras e números (pode digitar `natal-2026`). O app procura primeiro um cupom promocional. Se não houver e o código tiver 8 caracteres, segue o fluxo antigo, sem mudança. O uso é uma **transação** com 3 gravações juntas: contador +1, registro e Premium. Dois toques seguidos fazem uma tentativa só.

**Administrador (Painel › 🏷️ Cupons promocionais):**
- **Criar:** código, dias (1–365), limite (vazio = sem limite), início e encerramento, ou "sem data de encerramento". O app recusa código repetido, código igual a um cupom antigo ou a um cupom arquivado, e encerramento antes do início.
- **Lista:** código, status (Ativo, Agendado, Encerrado, Esgotado, Cancelado), validade, utilizações, restantes (quando há limite) e data de criação.
- **Ações:** "Ver quem usou" (e-mails e data/hora, só para administrador), Cancelar/Reativar, mudar validade e limite (o limite nunca fica abaixo de quem já usou) e Excluir, com confirmação. Sem usos, o cupom é apagado. Com usos, fica arquivado em "Excluídos com histórico", com a lista e os benefícios preservados. Ações ficam no registro do painel (`admRegistrar`).

**Segurança: quem decide é o servidor.** O plano gratuito do Firebase não tem Cloud Functions, então a validação está nas **regras do Firestore** (`firestore.rules.cupons-rc19`). É um bloco para **acrescentar**: no Firestore, quando dois blocos pegam o mesmo documento, basta um permitir, então o seu bloco atual de `usuariosAutorizados` continua igual. O que as regras garantem:
- o e-mail vem do **token de login verificado**, não do app;
- cada conta usa o mesmo código uma vez: o registro não pode existir antes, e ninguém o altera ou apaga, nem o administrador;
- o contador só sobe de N para N+1, junto com o registro e o Premium da própria conta;
- limite, status, início e encerramento são conferidos pela hora do servidor;
- o prazo nunca passa de "prazo atual + dias do cupom", com 5 min de folga para o relógio;
- não usam cupom: Premium sem prazo, conta bloqueada, conta criada pelo treinador e e-mail não verificado;
- **concorrência:** se duas pessoas disputam o último lugar, a segunda gravação traz o contador velho e é recusada (o SDK refaz a transação e o app mostra "atingiu o limite");
- listar cupons e ver quem usou, só administrador. O aluno lê um cupom pelo código (não há dado de aluno nele) e o próprio registro;
- o administrador não muda dias, início nem contador de um cupom criado, e um arquivado não volta. Nenhum benefício é alterado para trás.

**Antes de publicar:**
1. Em `cpAdmin()`, troque `COLOQUE_AQUI_O_EMAIL_PRINCIPAL` pelo seu e-mail, ou use a função de administrador que suas regras já têm. Eu não tenho o seu `firestore.rules` (não veio no ZIP), por isso o bloco é separado.
2. A conta do teste usa 30 dias, como `TESTE_PREMIUM_DIAS` no app. Se mudar um, mude o outro.

## 4. Testes executados (Chromium sem tela, Firebase simulado)

- **`testes/rc19-cupons.py`: 79 ok, 0 falha.** Roda com o espelho das regras em JavaScript (`rc18-kit/regras-cupons-mock.js`), linha por linha igual ao arquivo de regras. Cobre:
  - criar, validar, listar e ver quem usou;
  - cancelar/reativar, editar, arquivar e apagar;
  - usar, usar de novo, somar prazo e Premium vencido;
  - cupom vencido, agendado, cancelado, esgotado e inexistente;
  - e-mail não verificado, conta do treinador e Premium sem prazo;
  - 12 tentativas de manipulação pelo console, todas recusadas, sem mudar nada na "nuvem": dias a mais, apagar ou alterar o registro, só contador, Premium sem cupom, cupom para outra conta, aluno criando, reativando, zerando ou apagando cupom, cupom vencido gravado direto, passar do limite;
  - leituras proibidas;
  - toque duplo, mesma conta em dois aparelhos (a transação refaz e vale um uso), gravação concorrente com contador velho;
  - o cupom antigo de 8 caracteres continua funcionando.
- **`testes/rc19-sazonais.py`: 47 ok, 0 falha.**
  - Datas: 23/12, 24/12 17:59 e 18:00, 25/12, 26/12, 10/12, 1º/1, 2/1 e 3/1.
  - Virada 31/12 23:59:30 → aparece à 00:00.
  - Uma vez só (também depois de recarregar), estilos, "não mostrar", Ano Novo desligado.
  - Não aparece com descanso, janela, abertura ou séries abertas.
  - Fecha no botão, no toque e sozinha; reduzir movimento; Perfil e prévia.
  - Correção do aniversário.
  - Metamorfose: sem coração, 9 objetos com detalhes, detalhes aparecem na montagem e a montagem termina.
- **Regressão:**
  - `rc18-etapa1` 37/0, `rc18-etapa2` 26/0, `rc18-etapas345` 91/0, `rc3` 99/0;
  - `navegador`: 0 janelas com falha;
  - `rc2`, `beta40`, `beta43`, `beta46`, `beta49`, `beta52`, `beta53`, `beta55` e `beta64` deram resultado **idêntico ao da RC 18 entregue**, rodando as duas no mesmo ambiente. O `beta43` tem as mesmas 4 falhas nas duas versões, do Firebase simulado (tela de acesso/token), como já registrado na RC 18.
- **Firebase simulado:** agora grava lote e transação de uma vez (tudo ou nada), refaz a transação quando o que foi lido mudou (como o SDK) e aceita regras de teste. As suítes antigas continuam com o mesmo resultado.
- **Tamanho:** o `app-plus.js` cresceu 53 KB (+2,2%), ou 16 KB a mais com compressão. Não há dependência nova.

## 5. O que NÃO foi testado (depende de você)

1. **As regras reais não foram executadas.** O ambiente daqui não consegue baixar o emulador do Firebase. O espelho em JS confere a lógica, mas não a sintaxe nem o comportamento exato do Firestore. Rode `testes/rc19-regras-cupons.emulador.test.js` (instruções no topo do arquivo) ou use o Simulador de regras do Console **antes** de divulgar um cupom.
2. **Nada foi testado em celular real:** fluidez da Metamorfose com os detalhes e das cenas de Natal e Ano Novo num Android intermediário, nitidez dos traços finos e iPhone (roteiro em `ROTEIRO-DE-TESTES.md`, seção RC 19).
3. O seu `fonte/montar.py` não veio no ZIP. Montei com o kit de teste. Se o script filtrar só partes com 2 dígitos, ajuste para aceitar `990-`/`991-` (eles ficam depois de `99-` na ordem alfabética).

## 6. Publicação

1. Firestore › Regras: acrescente o bloco `firestore.rules.cupons-rc19` (item 3) e publique.
2. Site: substituir `index.html`, `app.js`, `app-plus.js` e `service-worker.js`.
3. `fonte/`, `testes/` e os `.md` não precisam ir para a hospedagem.
