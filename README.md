# MetaTreino

Aplicativo web instalável de musculação, corrida, caminhada e acompanhamento da evolução.

- Aplicativo: https://metatreino.app/
- Página de apresentação: https://metatreino.app/recursos/

## Como o código é organizado

O site publica os arquivos da raiz. `app-plus.js` é montado a partir de `fonte/app-plus/`: não edite o arquivo da raiz, mude a parte e monte de novo.
O mapa das partes está em `fonte/LEIA-ME.md`.

    python3 fonte/montar.py --versao 2027.X.Y
    node testes/rc3700-assistente.test.js

Os três testes `*.emulador.test.js` precisam do emulador do Firebase e das regras do Firestore, que não ficam aqui.

## Créditos

Imagens dos exercícios: [Exercise data by RepDB (repdb.co)](https://repdb.co). Demais licenças em `LICENCAS-TERCEIROS.md`.
