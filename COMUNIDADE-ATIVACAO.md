# Ligar a Comunidade com segurança (RC 30)

Enquanto o bloco `firestore.rules.social-rc30` não for publicado, a Comunidade fica desligada: o app mostra o aviso e nada é lido nem gravado (desde que as suas regras atuais não tenham um curinga — passo 1).
**Nunca publique o bloco antigo `firestore.rules.social-rc292`**: ele deixa o bloqueado ler publicações públicas por consulta direta.

## Passo 1 — validar as regras no emulador oficial (no seu computador, ~15 min)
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
2. Cole o conteúdo de `firestore.rules.social-rc30` (sem a linha `rules_version` e sem o `service cloud.firestore`, se repetirem) **dentro** do `match /databases/{database}/documents { ... }`, depois das regras que já existem.
3. Publique. Para desfazer: cole de volta a cópia do item 1.
4. Não é preciso criar índice: as consultas usadas não pedem índice composto.

## Passo 3 — teste da família (Android)
`ROTEIRO-DE-TESTES.md`, seção RC 30 (K1–K12), com 3 contas em 2 celulares. Comece com perfis **privados**.

## Passo 4 — acompanhar
Console › Firestore › Uso: leituras e gravações por dia (plano grátis: 50 mil leituras e 20 mil gravações por dia — confira os números atuais no Console). Se um dia abrir o app para pessoas de fora da família, ligue o App Check antes.
