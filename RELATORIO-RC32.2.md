# MetaTreino 2027 RC 32.2 — Personagem do Vetor e voz masculina

Decisões do Marcelo: personagem = treinador de boné com apito (sem seta na orelha);
voz masculina; cor do uniforme a critério da implementação — **o uniforme acompanha
o tema do app**, mantendo rosto, apito e símbolo V sempre iguais. Na página
`/conheca`, verde e dourado fixo (cor da marca).

## O que foi feito

- **Avatar por família de tema** em `img/vetor/*.webp` (7 variantes, ~7 KB cada,
  50 KB no total), geradas pelo script reproduzível `fonte/gerar-vetor.py` a partir
  da imagem aprovada: recorte cabeça/ombros 256×256 e troca de matiz só nos pixels
  verdes do uniforme — rosto, pele, apito e dourado ficam intactos.
- **Mapa tema → variante** (pelas cores `--primary` reais de cada tema):
  aurora/ametista/claro → roxo · classico/areia/natal → verde · oceano/ardosia →
  azul · zepp → laranja · rubi/coral → vermelho · anonovo → dourado · amoled →
  lima (o preto do tema sumiria no fundo do avatar; o lima `#b6f23a` é a cor de
  destaque real do amoled). Tema desconhecido cai no verde da marca.
- **Onde o personagem aparece** (sem infantilizar): cartão do Vetor na Home,
  respostas do chat (avatar pequeno na bolha), botão flutuante (personagem em
  círculo, anel do tema e miniatura durante o treino preservados) e seção do
  Vetor na página `/conheca` (`conheca/img/vetor.webp`, 512×512, verde/dourado).
  Trocar o tema troca o uniforme na hora, sem recarregar. Avatares no cache do
  service worker: funcionam offline desde a instalação.
- **Voz masculina por padrão**: a seleção de voz prefere vozes masculinas pt-BR
  (Antônio, Daniel, Ricardo, Felipe etc.) e penaliza nomes femininos conhecidos.
  Nas configurações de som há **Voz do Vetor: Masculina / Feminina**, persistida
  no aparelho, com botão "Testar a voz". Se o aparelho não tiver voz do gênero
  escolhido em português, usa a melhor pt-BR disponível e a tela diz isso
  claramente, com a orientação de instalar uma voz nas configurações do Android.
  Nomes de voz que não revelam gênero (ex.: "Google português do Brasil") são
  tratados como desconhecidos, nunca presumidos.

## Testes (por camada)

Ver `RESULTADOS-TESTES-RC32.2.txt`.

- **Lógica (Node)**: `testes/rc322-personagem.test.js` — mapa dos 13 temas e
  seleção de voz por gênero com vozes simuladas.
- **Navegador Chromium headless + Firebase simulado**: `testes/rc322.py` — FAB e
  cartão com avatar, troca de tema trocando o uniforme (ametista→roxo,
  zepp→laranja), imagem carregando, avatar no chat, configuração de voz
  persistindo após recarregar, zero erros de página.
- **Regressão**: baterias de lógica rc32/rc31 e navegador rc32 sem novas falhas.
- **Não executado**: Android físico (a voz real e o avatar no Moto Edge 60 Fusion
  e no Xiaomi só se confirmam lá), Firebase real, iPhone.

## Limitações honestas

- A qualidade e o gênero percebido da voz dependem das vozes instaladas no
  celular; o app escolhe a melhor disponível, não cria voz nova.
- O avatar é imagem fixa por família de tema (não é desenho vetorial que muda
  de cor em tempo real): 7 variantes cobrem os 13 temas.
- Expressões diferentes do personagem (comemorando, pensando) não foram feitas;
  é uma pose só, usada com parcimônia.

## Como atualizar

1. Publique os arquivos do ZIP no mesmo lugar de sempre, **incluindo a pasta nova
   `img/vetor/`** e `conheca/img/vetor.webp`. O service worker novo (RC32.2)
   invalida o cache antigo e já guarda os avatares para offline.
2. Confira no celular: Perfil mostra "2027 RC 32.2"; o botão flutuante é o
   treinador de boné; troque o tema e veja o uniforme mudar; em Som, teste a
   voz do Vetor.
3. Para voltar atrás: restaure os arquivos da RC32.1. A preferência de voz
   gravada no aparelho é ignorada pela versão antiga; nada é apagado.
