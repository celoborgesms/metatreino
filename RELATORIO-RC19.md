# MetaTreino 2027 RC 19 — relatório

## Ajuste das animações de Natal e Ano Novo (atualização incremental da RC 19)

**Mexi só na parte 990.** Os arquivos abaixo estão byte a byte iguais aos da RC 19 entregue (conferido com `cmp`):
- parte 97 (abertura da montanha e Metamorfose);
- parte 991 e `firestore.rules.cupons-rc19` (cupons);
- partes 95 e 96;
- `index.html`.

As regras do Firestore e os dados não mudaram. A versão continua `2027-rc.19`.

**Peso:** a parte 990 continua com cerca de 19 KB. A montanha não é uma imagem: são os mesmos 5 caminhos vetoriais da abertura (`MT_ABERTURA_SVG`), copiados para dentro da cena. Não há imagem, internet nem biblioteca. Cada cena é um único SVG, e as animações usam só opacidade e transformação, que são leves em Android simples.

| Pedido | Como ficou |
|---|---|
| Natal no universo do MetaTreino | A montanha da abertura fica no fundo da cena. Os mesmos contornos ganharam a neve do pico, a serra e o primeiro plano. A bandeira com o M aparece no topo, na cor do tema e balançando de leve. A estrela de Belém fica no céu, e o raio de luz desce até o menino Jesus na manjedoura, sob o abrigo iluminado. A árvore de Natal fica ao pé da montanha, com luzes delicadas e estrela. A montanha está desenhada dentro do céu, não colada por cima. |
| Sem Papai Noel | O trenó e a escolha de estilo saíram. Ficou só a cena cristã. |
| Ano Novo com a mesma identidade | Mesma montanha com a bandeira M, céu noturno, 6 fogos distribuídos em volta do texto (não por cima), clarão suave refletindo na montanha e o ano em destaque. |
| Natal de 1º a 25/12 | 1º a 24: "**Tempo de Natal** — Que a esperança e a união preparem nossos corações para o Natal." Dia 25: "**Feliz Natal!** — Que o nascimento de Jesus renove a esperança, a fé e o amor em nossos corações." |
| Ano Novo de 26/12 a 5/1 | 26 a 31/12: o ano que vai começar ("2027"), em tamanho menor, com "**Um novo ciclo se aproxima** — Que a renovação traga novos começos e novas conquistas." De 1º a 5/1: "**2027 · Feliz Ano Novo!** — Que seja um ano de novas conquistas!". De 6/1 em diante, só a abertura normal. |
| Data local e virada | Tudo segue a data e a hora do celular. Com o Início aberto, o app confere a data a cada 30 s, mas só nos dias 25/12 e 1º/1, quando a mensagem muda: quem estiver no app à meia-noite vê "Feliz Natal!" ou "Feliz Ano Novo!". |
| Perfil | A escolha de estilos saiu. Ficou só um liga/desliga, "Animações de datas especiais", **ligado por padrão**, com o link "Ver agora". Não é preciso abrir nada para ver a animação. |
| Entrada do app | A abertura da montanha continua a mesma. A animação especial espera a abertura sair e entra em seguida, com o mesmo esmaecimento. Antes ela podia atrasar até 30 s se a abertura demorasse; isso foi corrigido. |
| Evitar repetição | Aparece **no máximo uma vez por dia**, na primeira entrada do dia, por conta e por aparelho. Dura ~4,6 s (5,5 s parada com "reduzir movimento"), sai com um toque e nunca aparece por cima de treino com séries abertas, descanso, montagem de plano ou janela aberta. |

**Decisão a confirmar:** como o período ficou longo (36 dias), escolhi "uma vez por dia", e não "uma vez por temporada". Assim a pessoa vê a mudança de mensagem no dia 25 e no dia 1º. Se achar que diário é demais, dá para trocar para "a cada 3 dias" ou "só nos dias de mensagem nova", mudando uma linha.

**Testes do ajuste (simulação, Chromium sem tela, relógio controlado): `testes/rc19-sazonais.py` 47 ok, 0 falha.**
- Datas: 01/12, 24/12 e 25/12 (Natal, com a mensagem certa); 26/12 e 31/12 (expectativa, sem "Feliz Ano Novo"); 01/01 e 05/01 (Feliz Ano Novo); 06/01 e 30/11 (só a abertura).
- Cena: montanha e bandeira dentro do SVG, bandeira na cor do tema, sem trenó e sem imagem externa; Ano Novo com 6 fogos e o ano.
- Uma vez por dia: aparece na 1ª entrada, some sozinha, não repete ao voltar ao Início nem ao reabrir o app, e volta no dia seguinte.
- Viradas com o app aberto: 24/12 23:59:30 passa para "Feliz Natal!" à 00:00; 31/12 23:59:30 passa para "Feliz Ano Novo!" 2027 à 00:00 e não repete.
- Entrada real com a abertura da montanha: a abertura vem primeiro, as duas nunca ficam juntas e a especial entra menos de 1,5 s depois.
- Não aparece com descanso, janela aberta ou séries abertas; aparece quando fica livre; "Fechar" sai na hora.
- "Reduzir movimento": a cena fica parada.
- 6 temas (amoled, claro, areia, natal, ardósia, anonovo): a cena abre sem erro, com a bandeira na cor de cada um.
- Perfil: só o liga/desliga; "Ver agora" funciona e a prévia não conta como vista; desligado, não aparece.
- Regressão: correção do aniversário e Metamorfose (sem coração, 9 objetos, termina).

**Regressão completa (depois do ajuste):** `rc19-cupons` 79/0, `rc18-etapa1` 37/0, `rc18-etapa2` 26/0, `rc18-etapas345` 91/0, `rc3` 99/0, `navegador` 0 janelas com falha.

**Depende de aparelho real (não testado em celular):**
- fluidez da cena num Android intermediário;
- nitidez dos traços finos da manjedoura e da árvore;
- iPhone (área segura do botão "Fechar");
- abrir o app de verdade num dia de dezembro, para conferir a passagem da abertura para a cena;
- a virada com o celular com tela desligada (o app só confere a data com o Início aberto e o app em primeiro plano).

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
