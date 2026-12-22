# Mapa do código: RC 36.22

- `97-rc18-abertura-navegacao.js`: `mtMetamorfose(mod, etapas, aoFim)` é a parte visual, usada pela montagem do plano e pelo Assistente. Uma etapa pode trazer `forma`, `fase` e `txt`. `MT_FORMAS.m` é a marca de dois picos.
- `99999999-rc3622-i-metamorfose-assistente.js`: `mt3622Mostra(proposta, depois)` e `mt3622Etapas(proposta)`. Chamadas em `mt369Prop` (rc367-c) e `mt3612SugResponder` (rc3612-a).
- `fonte/arte/metamorfose.py`: gera os objetos sobre o mesmo quadro de `MT_FORMAS`. Se um contorno mudar lá, gere de novo. O teste confere o encaixe.
