# Relatório — MetaTreino 2027 RC 36.10

Base: RC 36.9 (preservada em `backup-rc36.9.zip`). Firebase: nenhuma mudança nas regras.

## O que foi corrigido a partir do teste real (celular do Marcelo, chave real do Gemini)
- **"O modelo escolhido não está mais disponível"** com o Gemini 2.5 Flash-Lite. Causa: o provedor LISTA modelos que a
  chave não consegue usar, e o app escolhia o primeiro da lista em ordem alfabética sem testar. Agora:
  - ao conectar e em "Testar conexão", o app faz uma chamada real e curta ao modelo; se não responder, tenta o próximo
    (Rápido primeiro, versão mais nova primeiro, estável antes de preview) e guarda os que falharam;
  - ao escolher um modelo na lista, ele é testado antes de trocar; se falhar, avisa e continua com o anterior;
  - se o modelo parar de responder no meio do uso, a conversa troca sozinha para outro que funcione e avisa na resposta;
  - "limite zero" do plano gratuito (erro 429 com limit 0) também conta como "modelo não serve".
- **IA integrada ao app**: além de trocar exercício e ajustar séries, a IA agora monta **ficha completa** (2 a 6 dias),
  que vira a "Minha ficha" do app com Aplicar → antes/depois com todos os dias e exercícios → Confirmar, e Desfazer.
  Só exercícios do catálogo do MetaTreino (o catálogo vai junto quando "Musculação" está autorizada). O plano
  automático anterior fica guardado. Desfazer agora restaura a cópia do plano inteiro (as 3 últimas mudanças).
- Instruções da IA reescritas: ela propõe mudanças quando pedido, não fala de "bloco/sistema/comando", e para
  alimentação indica nutricionista em uma frase.
- Texto da conversa: "Posso sugerir mudanças… nada muda sem você confirmar, e tudo pode ser desfeito".
- Linha "Alimentação" removida da tela de permissões.

## Piscada no app todo
Causa única encontrada: um observador antigo (Beta 41) animava a janela (opacidade .55 → 1) a CADA troca de conteúdo,
inclusive quando a mesma tela era redesenhada depois de um toque. Agora só anima quando a janela muda de tela de verdade
(outro título/estrutura). Varredura com sonda de animações: central (Para você, Notificações, "Agora não"), check-in,
assistente, configurações e as cinco abas — nenhuma animação ao redesenhar a mesma tela.

## Central com IA
- Com IA conectada, o sino do Início vira o ícone de IA (brilho) e a central abre direto em **Conversar**, que passa a ser
  a primeira aba (Conversar · Para você · Notificações). Sem IA, tudo como antes.

## Testes
- IA no aparelho (navegador real, provedores SIMULADOS): **47/47** — inclui modelo listado que falha (escolhe outro),
  escolher modelo ruim (avisa e mantém), modelo que para no meio (troca e avisa), ficha completa (aplicar, conferir dias e
  séries, desfazer idêntico), ficha com exercício fora do catálogo (não aplica), central com IA, sino, sem piscar.
- Node: 28 arquivos sem falhas. Regressão de telas: 270, 0 problemas. /conheca 33/33. Offline ok (`metatreino-2027-rc.36.10`).

## Limitações
- Os provedores reais não podem ser chamados deste ambiente; o comportamento real foi confirmado pelo Marcelo com o
  Gemini 3.1 Flash Lite. O teste de modelo gasta uma chamada curta ao conectar/testar/trocar.
