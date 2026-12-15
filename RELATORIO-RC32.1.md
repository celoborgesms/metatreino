# MetaTreino 2027 RC 32.1 — correções rápidas

A partir de relato do Marcelo com capturas de tela no aparelho real:

1. **Espaço enorme no fim das telas** — a RC32 tinha somado um respiro de 150px no
   fim de cada tela ao espaço que o corpo da página já reserva para a barra inferior
   (96px). Os dois juntos criavam um vazio grande no fim da rolagem. Respiro removido;
   volta ao comportamento anterior.
2. **Voz do Vetor menos robótica** — o botão Ouvir agora escolhe a melhor voz pt-BR
   instalada no aparelho (vozes naturais do Google/Microsoft primeiro, em vez da voz
   padrão), limpa marcações do texto e lê frase a frase com pausa natural. A qualidade
   final depende das vozes instaladas no celular: no Android, a voz do Google em
   português (Configurações > Acessibilidade > Saída de texto para voz) costuma ser a
   mais natural. Sem voz pt-BR boa instalada, continua sendo a voz do sistema.

Testes: montagem RC32.1 ok; baterias de lógica rc32 (19+21+24) e núcleo rc31 (17)
aprovadas. Validação visual e de voz: no aparelho do Marcelo.
