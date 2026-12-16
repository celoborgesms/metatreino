# MetaTreino RC35 — correção do mapa muscular

Correção pontual sobre a RC34. Marcelo testou a RC34 no aparelho, rejeitou o
corpo giratório e a vista lateral e determinou: sem 360° de verdade, manter o
mapa anterior de frente e costas. **Não houve remodelação visual geral.**

Versão do app e do service worker subiram juntas para **2027 RC 35**
(`2027-rc.35`) pelo `fonte/montar.py --versao 35`. `app-plus.js` foi gerado
pelo montador, nunca editado direto.

## O que foi removido

- Rotação contínua, arrastar para girar, inércia e animação por ângulo.
- Botões `‹`/`›`, rótulo `Frente/Lado/Costas · N°` e dica “arraste para girar”.
- Camada lateral deformada, placas poligonais laterais e sobreposição/
  compressão das camadas frente/lado/costas.
- CSS do palco giratório no fim do `index.html`.
- Print obsoleto `rc34-mapa-lado.png`.
- Overlay invisível de subzonas do deltoide. As coordenadas eram polígonos
  aproximados sobre o desenho original e podiam roubar o toque de músculos
  vizinhos nas bordas. O desenho original já marca as cabeças do deltoide e a
  ficha continua explicando anterior, lateral e posterior.

## O que voltou / foi preservado

- Corpo original `mmCorpoSVG('frente'|'costas')`, uma vista por vez, sem
  compressão nem camadas sobrepostas.
- Controles claros **Frente** e **Costas**. `mmVista('lado')` não abre uma
  terceira vista; qualquer valor diferente de `costas` cai para `frente`.
- Toque e ficha nas duas vistas, incluindo troca automática de vista ao tocar
  num chip de músculo que só aparece do outro lado.
- Em **Treino de hoje** e **Últimos 7 dias**, músculo não treinado continua
  bloqueado: visual apagado, `pointer-events:none`, `aria-disabled` e trava
  lógica em `mmSel`/`mmToque`.
- **Deixou de treinar** continua: contorno âmbar tracejado, legenda, chip
  (inclusive marcando o chip já existente) e ficha listando exercício, tipo de
  falha, séries/motivo e data na semana. Esse músculo continua tocável.
- Todo o restante da RC34: falhas/substituição, prontidão, personas, vídeos
  automáticos e busca do painel admin, treinos, dados e Firebase.
- `conheca/` e `firestore.rules` intocados. Nenhuma regra foi publicada e
  nenhuma publicação externa foi feita nesta correção.

## Decisão de arquitetura

A camada antiga `fonte/app-plus/999999-rc34-a-mapa.js` foi removida e
substituída por `fonte/app-plus/999999-rc35-mapa-frente-costas.js`, no fim da
ordem alfabética. Empilhar uma camada corretiva sobre a RC34 manteria hooks e
listeners de arrastar vivos, com risco de clique suprimido, animação fantasma e
dessincronia entre `_mm.vista` e o desenho. Substituir a camada do mapa é a
correção mais segura e não deixa código morto do giro no app.

## Arquivos

Removidos:

- `fonte/app-plus/999999-rc34-a-mapa.js`
- `rc34-mapa-lado.png`
- `testes/rc34-mapa.test.js` (substituído pelo teste RC35)

Novos:

- `fonte/app-plus/999999-rc35-mapa-frente-costas.js`
- `testes/rc35-mapa.test.js`
- `testes/rc35.py`
- `RELATORIO-RC35.md`
- `rc35-mapa-frente.png`
- `rc35-mapa-costas.png`

Alterados:

- `index.html` — removido o CSS do giro; mantidos só bloqueio/deixou; versão.
- `app.js`, `service-worker.js`,
  `fonte/app-plus/00-base-utilitarios-ganchos.js` — somente versão RC35.
- `app-plus.js` — gerado por `fonte/montar.py`.
- `testes/rc34.py` — seção do mapa atualizada para Frente/Costas; o restante
  da suíte continua cobrindo os itens da RC34.

Contagem: **256 arquivos na RC34 → 259 na RC35**.

## Testes

### Lógica (Node)

- RC35 mapa: **23 ok / 0 falhas** — só Frente/Costas, ausência de
  ângulo/camadas/inércia/listeners de arrastar/subzonas, bloqueio e deixou.
- RC34 falhas 20/0, prontidão/personas 36/0, treinos 29/0, vídeos 29/0.
- Regressões: RC33 21/0, RC32 treino 19/0, RC32 Vetor 21/0,
  RC32 vibração 24/0, RC31 núcleo 17/0.

### Navegador Chromium headless + Firebase simulado

- `testes/rc35.py`: **25 ok / 0 falhas** — versão RC35, funções de giro
  ausentes, um único SVG original, controles Frente/Costas, toque real nas
  duas vistas, arrastar sem girar/deformar, bloqueio em hoje/semana, deixou de
  treinar com chip trocando para Costas e ficha completa, zero erros de página.
- Matriz visual dentro da suíte RC35: **320, 360 e 412 px × tema claro e
  escuro × Frente e Costas** (12 combinações), corpo inteiro e sem transbordo
  horizontal. As 12 capturas foram inspecionadas visualmente e comparadas com
  os prints frente/costas da RC34.
- `testes/rc34.py` sobre a RC35: **29 ok / 0 falhas** — prontidão, mapa
  corrigido, falhas/proposta, personas, vídeos/admin, treinos e temas.
- `testes/rc33.py` sobre a RC35: **34 ok / 0 falhas**, incluindo mapa sem
  flash e só o músculo selecionado colorido no Explorar.

### Não testado

- Aparelho físico (Moto Edge 60 Fusion/Xiaomi).
- Firebase real, regras reais e YouTube Data API real.
- Publicação no site. A conferência final do mapa é no aparelho do Marcelo.

## Publicação e conferência manual

1. Publicar o ZIP completo da RC35, sem apagar arquivos do site fora do pacote.
2. Abrir o app, aguardar a atualização e conferir **“2027 RC 35”** no Perfil.
3. Abrir **Progresso → Mapa muscular**.
4. Conferir que só existem os botões **Frente** e **Costas**, sem setas,
   ângulo, dica de arrastar ou vista lateral.
5. Alternar Frente/Costas e tocar num músculo de cada lado.
6. Em **Treino de hoje** e **Últimos 7 dias**, tocar num músculo apagado e
   confirmar que ele não seleciona.
7. Se houver exercício pulado/incompleto, conferir contorno âmbar, chip
   “deixou de treinar” e a lista na ficha.
8. Não publicar nem alterar regras do Firestore por causa desta correção.
   A regra separada dos vídeos automáticos continua sendo um passo próprio,
   se ainda não tiver sido publicada.

Rollback: republicar o ZIP completo da RC34. Nenhum dado novo foi criado pela
RC35 e nenhum formato de dado foi alterado.
