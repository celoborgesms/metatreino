# RC 36.20 — Etapa F: abertura, instalação e uso sem internet

## Abertura
- Cena nova com a montanha, a mata e o céu do tema em uso; a marca de dois picos se desenha e o nome aparece.
- Natal: montanha nevada, neve e luzes na mata. Ano Novo: fogos e o ano. As mensagens de cada data são as mesmas.
- Continua igual: uma vez por sessão, toque para pular, não aparece com descanso em andamento nem com "reduzir movimento", tempo máximo de proteção.

## Instalação
- O app instalado deixa de ficar travado em pé: gira conforme a configuração do celular.
- Atalhos ao segurar o ícone (Android): treino, check-in, conquistas e progresso.
- Telas do app no instalador e ícone monocromático para os ícones temáticos do Android.
- Avisos com selo branco próprio. O colorido vira um quadrado cinza na barra do Android.
- Configurações > Ajuda e sobre: "Instalar o app" (um toque quando o navegador permite; senão, o caminho daquele aparelho) e "Uso sem internet" (confere o que está guardado e separa o que precisa de internet).
- A identidade do app instalado foi mantida: não deve virar um segundo app.

## Problemas encontrados e corrigidos
- Ao abrir nos temas Cume, Natal e Ano Novo, as cores passavam por Noite por um instante. O `app.js` reaplicava o tema antes de conhecer os temas novos.
- O Início podia aparecer antes da abertura. Agora a abertura é o primeiro quadro.
- Tocar em um aviso só abria treino, comunidade ou conquistas. Agora aceita os outros destinos do app.

## Uso sem internet, de ponta a ponta (simulado)
Abrir sem internet, ver o plano e as fotos, registrar série, fazer check-in, fechar e abrir de novo, usar os quatro atalhos, voltar a internet e conferir que a série chegou à nuvem simulada.

## Testes (simulados no Chromium; nenhum em aparelho real)
36.20 40/40 · 36.19 20/20 · 36.18 21/21 · 36.17 20/20 · 36.16 29/29 · 36.15 42/42 · 36.14 75/75 · 36.13 59/59 · 36.12 53/53 · 36.11 44/44 · IA no aparelho 47/47 (respostas simuladas, sem chave real) · 270 telas sem problema · 33 arquivos de lógica · /conheca 33/33 · contraste sem faltas nos 5 temas.

Os testes do emulador do Firebase não foram executados.

## Conferir no aparelho
Atalhos, giro da tela, selo dos avisos e abertura no app instalado. O Android pode demorar para atualizar atalhos e ícone de um app já instalado; reinstalar costuma resolver.

## Falta
G (página de apresentação, entrada e computador) · H (testes finais e entrega).

Nada foi publicado. Firebase: nenhuma mudança.
