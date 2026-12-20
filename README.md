# MetaTreino

Aplicativo web instalável de musculação, corrida e acompanhamento da evolução.

- Aplicativo: https://metatreino.app/
- Página de apresentação: https://metatreino.app/conheca/
- Versão do código nesta branch: **2027 RC 36.5** (versão final do ciclo RC 36).

## Aplicativo publicado

Os arquivos de execução ficam na raiz:

- `index.html`, `app.js`, `app-plus.js` e `service-worker.js`;
- `manifest.json`, `icon.svg`, `icon-512.png`, `CNAME` e `.nojekyll`;
- `jspdf.umd.min.js` e `fit-parser.min.js`.

Não renomeie nem remova esses arquivos sem conferir as dependências. A pasta `conheca/` é a página pública de apresentação e também faz parte do site.

## Manutenção

- `fonte/`: partes que montam o `app-plus.js`. Não edite o arquivo gerado diretamente. Para conferir a montagem: `python3 fonte/montar.py --conferir app-plus.js`.
- `testes/`: testes de regressão. Para executar os testes JavaScript: `node --test testes/*.test.js`.
- `docs/`: mapa do código, notas, roteiro de testes, orientações, relatório final da RC 36.5 (`RELATORIO-FINAL-RC36.5.md`) e como publicar (`PUBLICAR-RC36.5.md`).
- `firestore.rules`: arquivo de regras mantido no repositório. **Não publique regras automaticamente**: compare com o Firebase Console e valide antes de qualquer substituição.
- `firebase.json`: configuração de manutenção do Firebase; não é arquivo descartável.

## Regras do Firebase

A RC 36.5 não exigiu nenhuma mudança nas regras (veja `docs/RELATORIO-FINAL-RC36.5.md`, seção Firebase). O arquivo `firestore.rules` atualmente presente no repositório está identificado como Beta 49; não o substitua por cópias antigas da RC 35.3 sem auditoria.

## Backup

Antes da organização, o estado completo desta branch foi preservado em `backup/antes-limpeza-rc3512`.
