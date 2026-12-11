# Organizar o GitHub do MetaTreino sem tirar o app do ar

**Por que vale a pena:** o GitHub Pages publica **tudo** o que está no repositório. Hoje qualquer pessoa abre, por exemplo, `metatreino.app/MAPA-DO-CODIGO.md`, os relatórios e os testes. O mapa tem o e-mail da conta principal e explica as regras de administrador. Não é senha, mas não precisa ficar público.

Tudo aqui é grátis.

## Passo 1 — backup
No GitHub, no repositório `metatreino`: **Code › Download ZIP**. Guarde esse ZIP.

## Passo 2 — repositório privado para o desenvolvimento
1. Crie um repositório novo, **privado**, chamado `metatreino-dev`.
2. Envie para ele a pasta inteira do ZIP desta versão: `fonte/`, `testes/`, os `RELATORIO-*.md`, `MAPA-DO-CODIGO.md`, `ROTEIRO-DE-TESTES.md`, `NOTAS-DA-VERSAO.md`, `ANALISE-*`, `RESULTADOS-*`, `firestore.rules*` e a pasta do Android (`android-twa`), se existir.
3. Guarde nele também o seu `firestore.rules` **completo**, o que está publicado no console do Firebase. Assim ele não depende mais da sua memória.

## Passo 3 — deixar no repositório público só o que o site usa
No `metatreino` (público, com Pages), mantenha só:
- `index.html`, `app.js`, `app-plus.js`, `service-worker.js`;
- `manifest.json`, os ícones e as imagens que o app carrega;
- `CNAME` (o domínio metatreino.app) e `.nojekyll`, se existirem;
- `.well-known/` (o arquivo `assetlinks.json` do app Android), se existir;
- qualquer outro arquivo que o `index.html` carregue (por exemplo, `jspdf.umd.min.js`).

Apague do público: `fonte/`, `testes/`, todos os `.md` (relatórios, mapa, roteiro, notas e análise), os `RESULTADOS-*.txt` e o `firestore.rules*`.

**Dica para não errar:** antes de apagar um arquivo, procure o nome dele dentro do `index.html` e do `service-worker.js`. Se aparecer, ele fica.

## Passo 4 — conferir
1. Abra `metatreino.app` no computador e no celular: o app abre, faz login e registra.
2. Abra `metatreino.app/MAPA-DO-CODIGO.md`: precisa dar **404**.

O histórico antigo do Git continua guardando os arquivos apagados. Para quem abre o site isso não importa. Se um dia quiser limpar também o histórico, dá para criar o repositório público do zero só com os arquivos do Passo 3.

## A cada nova versão
- Os arquivos do site (lista do Passo 3) vão para o `metatreino` (público).
- O ZIP completo vai para o `metatreino-dev` (privado).
