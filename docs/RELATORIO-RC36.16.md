# RC 36.16 — Etapa C: janelas e responsividade (+ bandeira do cume)

## O que mudou
1. **Janela única.** Título e ✕ fixos no topo; ações principais fixas embaixo. Vale para as janelas comuns do app. Execução de exercício, vídeo, conversa com a IA e conquista mantêm o desenho próprio.
2. **Teclado aberto.** A janela encolhe para o espaço visível e o campo tocado continua à vista.
3. **Perguntas do app.** As caixas do navegador em metas, notificações, memória da IA, dupla, planejador e conversa viraram janela do MetaTreino. O Voltar do Android fecha só a pergunta.
4. **Tamanhos.** Celular 440 px, deitado 680, tablet 600, computador 640 centralizado.
5. **Computador.** Os cartões do Progresso não se sobrepõem mais.
6. **Avisos rápidos** aparecem no topo, sem cobrir botões.
7. **Bandeira.** Pano calculado ponto a ponto: ondas do vento, dobras, luz, bainha, trama e M estampado; mastro de metal e pedras na base. Vermelha no Natal com a luz na ponta do mastro (antes ficava escondida), dourada com a semana completa, quadriculada em dia de prova. Parada com "reduzir movimento".
8. **Tema Dia:** cinza dos textos secundários um pouco mais escuro.

## Problemas encontrados durante a etapa
- A barra fixa fez a janela ser confundida com "tela nova" e animar de novo a cada toque (a antiga piscada). Corrigido.
- O pano pesava 3,8 ms por quadro no computador de teste; ficou em 0,6 ms.
- No tema Natal a bandeira não aparecia. Corrigido.

## Medição: janelas que abriam sem o ✕ à vista (44 janelas)
| Tamanho | antes | depois |
|---|---|---|
| 320 px | 26 | 0 |
| 360 px | 22 | 0 |
| 390 px | 18 | 0 |
| deitado | 28 | 0 |
| tablet | 14 | 0 |
| computador | 15 | 0 |

## Testes (todos simulados no Chromium; nenhum em aparelho real)
Ver os números no fim deste arquivo.

## O que falta conferir em aparelho
Teclado do Android, fluidez da bandeira, Voltar com pergunta aberta, app instalado.

## Fica para as próximas etapas
Animação de abertura, cartão "Natal em Movimento", medalhas, imagens da página /conheca, app instalado ainda travado em pé.

Firebase: nenhuma mudança. Nada foi publicado.

## Números da versão entregue
- 270 telas (celular, tablet, computador, vários perfis): 0 problemas.
- Navegador: 36.16 29/29 · 36.15 42/42 · 36.14 75/75 · 36.13 59/59 · 36.12 53/53 · 36.11 44/44 · IA no aparelho 47/47 (respostas de IA simuladas).
- Lógica: 33 arquivos, 0 falhas. Os testes `*emulador*` (regras do Firebase) não foram executados.
- Offline: abre sem internet, 0 erros. Página /conheca: 33/33.
- Contraste: resta um número (pontos negativos no detalhe da recuperação, tema Dia, 3,0:1). Será corrigido na Etapa D.
