# Ligar a Comunidade com segurança (RC 30.4)

Enquanto o bloco `firestore.rules.social-rc30` não for publicado, a Comunidade fica desligada: o app mostra o aviso e nada é lido nem gravado (desde que as suas regras atuais não tenham um curinga — passo 1).
**Nunca publique o bloco antigo `firestore.rules.social-rc292`**: ele deixa o bloqueado ler publicações públicas por consulta direta.

## Sem computador (publicar pelo celular)
O arquivo `firestore-regras-completas-rc30.4.rules` é o arquivo INTEIRO, pronto para colar. Ele é exatamente as suas regras publicadas (2027.1 Beta 49) mais dois blocos novos no fim (Comunidade e pesquisa de saída). Nenhuma linha antiga mudou, só o título.
1. Console › Firestore › Regras: copie o texto atual para uma nota no celular (para voltar atrás). O Console também guarda o histórico das versões publicadas.
2. Apague tudo, cole o arquivo inteiro e toque em Publicar. Se houver erro de digitação nas regras, o Console recusa e mostra a linha: nada é publicado.
3. Teste com a família (`ROTEIRO-DE-TESTES.md`, seções RC 30 e RC 30.1), começando com perfis privados.
4. Se algo das funções antigas parar (login, treinos, cupons, família, painel), cole de volta o texto do passo 1. Não deve acontecer: as regras antigas não mudaram.

Risco de publicar sem o emulador: as regras da Comunidade não foram executadas em um Firestore de verdade. O pior caso esperado é a Comunidade não funcionar (aparece o aviso de comunidade desligada) ou algum caso da Comunidade ficar mais aberto do que o planejado. Os dados de treino (`usuarios/`) e as outras coleções não são afetados, porque as regras delas não mudaram e os blocos novos só valem para as coleções novas.
Fique atento a um caso: bloquear alguém que lê muitas publicações suas é uma gravação grande (até 450 publicações de uma vez). Se o bloqueio der erro no celular, anote e me mande.

## Passo 1 — validar (com computador) as regras no emulador oficial (no seu computador, ~15 min)
Isso NÃO foi feito na preparação da RC 30 (o ambiente não consegue baixar o emulador). É a única validação real das regras.

1. Instale Java 11 ou mais novo (`java -version`) e Node 18 ou mais novo (`node -v`).
2. Copie as regras publicadas hoje: Console do Firebase › Firestore › Regras › copie tudo para um arquivo `regras-atuais.rules` na pasta do projeto (a mesma do `firestore.rules.social-rc30`).
3. Na pasta do projeto:
   ```
   npm i -D firebase-tools@13 @firebase/rules-unit-testing@3 firebase@10 mocha
   MT_REGRAS_ATUAIS=regras-atuais.rules npx firebase emulators:exec --only firestore --project mt-rc30-social "npx mocha testes/rc30-regras-social.emulador.test.js --timeout 30000"
   ```
   No Windows (PowerShell): `$env:MT_REGRAS_ATUAIS="regras-atuais.rules"; npx firebase emulators:exec ...` (o resto igual).
4. Resultado esperado: **todos os testes passando**, em três grupos:
   - "bloco sozinho" — as regras novas fazem o que prometem (bloqueio, limites, @, curtidas, comentários);
   - "suas regras atuais SEM o bloco" — nenhuma coleção da Comunidade abre. **Se falhar aqui, existe um curinga nas suas regras**: não publique; me mande o arquivo para ajustar;
   - "suas regras atuais + bloco" — junto com o que já existe, continua seguro.
5. Mande o resultado (print do terminal). Se algum teste falhar, **não publique**.

## Passo 2 — publicar
1. Console › Firestore › Regras. Faça uma cópia do texto atual (para voltar atrás).
2. Cole o arquivo inteiro `firestore-regras-completas-rc30.4.rules` (ele já tem as suas regras atuais + os blocos novos).
3. Publique. Para desfazer: cole de volta a cópia do item 1.
4. Não é preciso criar índice: as consultas usadas não pedem índice composto.

## Passo 3 — teste da família (Android)
`ROTEIRO-DE-TESTES.md`, seção RC 30 (K1–K12), com 3 contas em 2 celulares. Comece com perfis **privados**.

## Passo 4 — acompanhar
Console › Firestore › Uso: leituras e gravações por dia (plano grátis: 50 mil leituras e 20 mil gravações por dia — confira os números atuais no Console). Se um dia abrir o app para pessoas de fora da família, ligue o App Check antes.

## Fotos (RC 30.3) — interruptor e acompanhamento
As fotos ficam no próprio Firestore (plano grátis, sem Storage). Se o uso apertar, desligue as fotos para todo mundo sem publicar app novo:
1. Console › Firestore › **Dados** › coleção `config` › **Adicionar documento**.
2. ID do documento: `comunidade`. Campo: `fotos`, tipo **boolean**, valor **false**. Salve.
3. A partir da próxima abertura do app, ninguém envia nem baixa fotos, e o servidor também recusa (desde a RC 30.4). As que já estão guardadas no aparelho de cada um continuam aparecendo até vencer (48 h). Para religar: mude para **true** ou apague o documento.
Acompanhe em Console › Firestore › **Uso**: o que mais pesa com fotos é o **tráfego de saída** (limite grátis de 10 GB por mês para o app inteiro). No plano grátis, se passar do limite o Firestore para de responder até a cota renovar — e isso pararia o app todo, não só as fotos. Por isso o interruptor.


## RC 31 — publicar as regras novas (publicação livre, notificações, 48 h no servidor)

O arquivo `firestore-regras-completas-rc31.rules` é o arquivo INTEIRO, pronto para colar (base RC 30.4 + bloco social RC31). Sem publicar, o app RC31 continua funcionando: o feed já oculta publicações vencidas (48 h) e a limpeza apaga as suas; só publicação livre, respostas, curtida em comentário e notificações ficam indisponíveis (o app avisa).
1. Console › Firestore › Regras: copie o texto atual (para voltar atrás).
2. Apague tudo, cole `firestore-regras-completas-rc31.rules` inteiro e publique. Erro de sintaxe = Console recusa e nada muda.
3. Teste com 2 contas: publicar foto sem treino, curtir, comentar, responder, curtir comentário e conferir o sino de notificações.
4. Para desfazer: cole de volta a cópia do passo 1. Nenhum dado precisa de migração; publicações antigas vencem por `criadoEm + 48 h` mesmo sem o campo novo `expiraEm`.
5. Validação forte (recomendada, com computador): emulador oficial com `testes/rc31-regras-social.emulador.test.js` (instruções no cabeçalho do arquivo). As regras RC31 ainda não foram executadas num Firestore real.
