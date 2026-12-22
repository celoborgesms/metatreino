# Mapa do código: RC 36.20 (complementa MAPA-DO-CODIGO.md)

- Abertura: HTML, estilo e script no começo do `<body>` do `index.html` (`window.__abHTML`, `.abx`), para ser o primeiro quadro. Tempo e saída: `mtAbertura()` na parte 97. Temporada (`.szt`): `_sazNatal`/`_sazAnoNovo` na parte 990.
- `99999999-rc3620-f-instalacao.js`: `mt3620Instalar()`, `mt3620SemInternet()`, `mt3620Confere()` e o destino `checkin` dos atalhos. `mt3617.lista()` diz quais imagens o aluno precisa.
- `manifest.json`: atalhos (`atalhos/`), telas do instalador (`telas/`), ícone monocromático. Ícones gerados por `fonte/arte/atalhos.py`. O `id` é "/": não mudar, senão o app instalado vira outro app.
- `app.js`: `applyTheme` no carregamento só roda se o `index.html` não tiver aplicado o tema.
