# Relatório — MetaTreino 2027 RC 10 · Atualização 2: editar os cards na própria tela

Escopo: só a personalização dos cards do Início e do Progresso. Parte nova `85-rc10-edicao-cards.js`. Versão trocada uma vez (2027-rc.10). Regras do Firestore sem mudança. Nenhum card mudou por dentro, e sono, treinos, conquistas e assistente não foram tocados.

## Como funciona
- **Toque longo (550 ms):** só sobre um bloco personalizável.
  - Cancela se o dedo andar 10 px, se a página rolar ou se soltar antes.
  - Durante o toque, a seleção de texto e o menu de toque longo do Android ficam desligados (só nesses blocos).
  - O `click` que vem ao soltar é descartado: o card não abre.
- **Modo de edição:**
  - balanço de ±0,32° (desligado com "reduzir movimento", que mostra só um contorno);
  - ✕ nos blocos que podem sair e em cada indicador do Início (peso, alimentação, sono…);
  - tocar num card não abre nada;
  - barra no rodapé: Desfazer (última ação), Padrão (com confirmação), Mais opções (abre a janela de sempre) e Concluir. Trocar de aba ou apertar Esc também sai.
- **Arrastar:** no modo de edição, segurar 0,18 s e arrastar.
  - Se o dedo se mexer antes, é rolagem.
  - O bloco segue o dedo, os vizinhos deslizam e a tela rola perto das bordas.
  - O ouvinte que impede a rolagem só existe durante o arrasto.
  - No computador (colunas), o arrasto é desligado; esconder funciona.

## Reaproveitamento (sem sistema novo)
- **Início:** `inicioOcultos` / `state.inicioOrdem` e `aplicaInicio` (partes 16 e 28), com a mesma CSS `order` e os mesmos lugares. A ordem dos indicadores entre si continua em "Mais opções".
- **Progresso:** `_pfCfg()` (ocultos e ordem por modalidade) e `perfAplica` (parte 54). Bloco a bloco continua Premium; no Gratuito, o toque longo abre as opções básicas.
- **Janela Personalizar:** continua igual e ganhou o botão "Editar na própria tela". O rodapé ganhou "· ou segure um bloco".

## Proteções
- Treino de hoje, avisos, mural e aviso de saúde não são personalizáveis, então não recebem ✕ nem se movem.
- Pelo menos um bloco removível fica visível.
- "Padrão" e "Desfazer" usam a mesma configuração salva.

## Testes (navegador simulado; o toque de Android foi simulado com eventos de toque do Chromium, não em aparelho)
- **Novo `testes/rc10-cards.py`: 29/0.** Cobre:
  - toque normal abre o card;
  - rolagem não ativa;
  - toque longo ativa e não abre o card;
  - balanço; treino de hoje fixo; tocar na edição não abre;
  - ✕ esconde, Desfazer, mínimo de um bloco, Padrão com confirmação;
  - arrastar muda a ordem; deslizar sem segurar não muda;
  - ordem na tela sem sobreposição; Concluir;
  - persistência depois de recarregar;
  - botão da janela; trocar de aba sai;
  - Progresso por modalidade;
  - 360 e 412 px com blocos já ocultos; computador (sem arrastar).
- **Suítes anteriores:**
  - `rc9-sono.py` 25/0, `rc8.py` 17/0, `rc7.py` 10/0, `rc6.py` 19/0, `rc5.py` 23/0, `rc4.py` 93/0;
  - `beta39.py` 94/0, `beta51.py` 18/0 (janela Personalizar do Progresso);
  - `acabamento.py` 32/0;
  - `rc3.py` 98/1, a mesma falha do ambiente de teste de sempre.

## Limitações
- **Tempo do toque longo:** em alguns Android o menu do sistema aparece por volta de 500 ms; aqui ele é bloqueado só sobre os blocos. Vale conferir no aparelho (roteiro, passo 3).
- **Indicadores:** a ordem deles entre si continua na janela "Mais opções" (o arrasto na tela é entre blocos).
