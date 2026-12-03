# MetaTreino 2027 RC 19 — relatório

## Ajuste 2 — Natal e Ano Novo dentro da abertura do MetaTreino

**O que você pediu (depois do vídeo):** que o Natal e o Ano Novo apareçam na **própria tela de abertura** (a da montanha), não numa tela separada depois dela.

**Mexi só na parte 990.** A parte 97 (abertura e Metamorfose), a parte 991, as regras dos cupons e o `index.html` estão byte a byte iguais aos da RC 19 entregue (conferido com `cmp`). Banco e regras não mudaram. A versão continua `2027-rc.19`.

| Ponto | Como ficou |
|---|---|
| Na abertura | A parte 97 coloca a abertura na tela como sempre; a parte 990 acrescenta camadas no **mesmo** desenho: céu estrelado acima da montanha, estrela de Belém com o raio de luz descendo até o menino Jesus na manjedoura ao pé da montanha, árvore de Natal com luzes delicadas. A montanha se desenha, a bandeira sobe e o M aparece exatamente como antes (mesmas animações). Abaixo do "METATREINO", a mensagem do dia. |
| Ano Novo | Na mesma cena: fogos no céu acima da montanha, clarão suave sobre ela, o ano em destaque e a mensagem. |
| Tamanho | Só na temporada, o desenho fica mais largo (até 92% da tela) e ganha céu acima da montanha (`viewBox 150 -58 240 166`). Fora da temporada, o enquadramento e o tamanho de sempre. |
| Tempo | A animação base continua 2,5 s. Na temporada, a abertura segura até ~3,8 s no total para dar tempo de ler — e só quando o app ficaria pronto antes disso (se o carregamento demora, como no vídeo, não acrescenta nada). O limite de 9 s continua. |
| Mensagens | 1º–24/12 "Tempo de Natal — Que a esperança e a união preparem nossos corações para o Natal."; 25/12 "Feliz Natal! — Que o nascimento de Jesus renove a esperança, a fé e o amor em nossos corações."; 26–31/12 o ano que vai começar + "Um novo ciclo se aproxima — Que a renovação traga novos começos e novas conquistas."; 1º–5/1 "2027 · Feliz Ano Novo! — Que seja um ano de novas conquistas!"; 6/1 em diante, abertura normal. Data local do aparelho. |
| Quantas vezes | Sempre que a abertura aparece (app aberto do zero), como a própria abertura. Recarregar dentro da mesma sessão não repete (regra da abertura). A cena separada da versão anterior saiu. |
| Virada com o app aberto | À meia-noite de 25/12 e de 1º/1, com o Início livre, a mesma cena da abertura passa uma vez com a mensagem nova. Com descanso, treino com séries abertas ou janela aberta, espera ficar livre. |
| Reduzir movimento | A abertura animada não aparece (como antes); na temporada entra a mesma cena **parada**, com a mensagem, por ~3 s. |
| Descanso em andamento ao abrir | Sem abertura e sem cena, como antes. |
| Perfil | Só "Animações de datas especiais" (liga/desliga, **ligado por padrão**) com "Ver agora". A escolha também fica no aparelho (a abertura roda antes do login). |
| Peso | A parte 990 tem ~20 KB (a maior parte é CSS); as camadas são acrescentadas ao próprio desenho da abertura. Sem imagem, internet ou biblioteca. |

**Testes do ajuste 2 (simulação, Chromium sem tela, relógio controlado): `testes/rc19-sazonais.py` 46 ok, 0 falha** — datas 01/12, 24/12, 25/12, 26/12, 31/12, 01/01, 05/01 (cena e mensagem certas na abertura), 06/01 e 30/11 (abertura normal, mesmo enquadramento); um único desenho com montanha, bandeira, estrela, raio, manjedoura, árvore e luzes, sem trenó/imagem, animações da montanha intactas; Ano Novo com fogos e ano; tempo (aos ~3,3 s ainda na tela na temporada, saiu até ~5,3 s; fora da temporada, tempo de sempre); recarregar não repete, nova abertura repete; viradas 24→25/12 e 31/12→01/01 com o Início aberto; virada com descanso só aparece depois; abrir com descanso em andamento; reduzir movimento (cena parada, montanha já desenhada, sai em ~3 s); 5 temas (cores do tema na bandeira e no fundo); Perfil (ligado por padrão, "Ver agora", desligar e religar valem na próxima abertura); aniversário e Metamorfose (regressão).

**Regressão:** `rc19-cupons` 79/0, `rc18-etapa1` 37/0, `rc18-etapa2` 26/0, `rc18-etapas345` 91/0, `rc3` 99/0, `navegador` 0 janelas com falha. No `rc18-etapas345`, o teste de tempo da abertura passou a rodar com as datas especiais desligadas (ele mede a abertura normal; em dezembro ela agora segura ~1 s a mais, de propósito).

**Depende de aparelho real (não testado em celular):** abrir o app do zero num dia de dezembro e conferir a cena dentro da abertura e a leitura da mensagem; fluidez num Android intermediário; nitidez da manjedoura e da árvore em tela pequena; tema claro (contraste da estrela); iPhone.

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
