# MetaTreino 2027 RC 22 — app focado em treino: sai sono e alimentação, conquistas enxutas, Minha ficha e bi-set

Versão `2027-rc.22.1` (exibida como RC 22).
- **Firestore:** nenhuma regra nova.
- **Custo:** zero.
- **O app ficou ~170 KB menor:** `app-plus.js` foi de 2,52 MB para 2,35 MB.

## Ao publicar
1. **Apague da sua pasta `fonte/app-plus` as partes 91, 92, 93 e 94** (alimentação) e a pasta `fonte/dados/` (tabela TACO). O ZIP já vem sem elas e com o `app-plus.js` montado.
2. O resto é igual a sempre: `index.html`, `app.js`, `app-plus.js` e `service-worker.js`.

## 1. Sono e alimentação saíram do app
Decisão sua: o app fica focado em treino.

**O que saiu:**
- **Alimentação inteira:**
  - plano alimentar e cardápio;
  - avaliação nutricional;
  - água;
  - lista de compras e PDF do cardápio;
  - os recursos Premium "Plano alimentar" e "PDF do plano alimentar".
- **Sono inteiro:** registro, gráfico, análise, cochilos, pergunta da manhã e o "registrar outra noite".
- **No assistente:**
  - os atalhos de água, sono e comida;
  - "bebi 500 ml" e "dormi às…" agora explicam que esses registros saíram;
  - as orientações de sono e de água.
- **Dados antigos:** apagados da conta na primeira abertura (sono, água, registro de refeições, avaliação e cardápio).

**O que ficou, e por quê:**
- **Meu grupo, sem a comida.** O grupo nasceu para dividir cardápio, mas hoje também é a base do **treino em dupla** e do **desafio juntos**, que são de treino.
  - O texto da tela foi reescrito e todos os controles de refeição, compras e PDF sumiram.
  - Da parte de alimentação da conta, fica só a referência do grupo.
- **Perguntas de conhecimento digitadas** ("quanta proteína por dia?", "quantas horas dormir?"). São orientação de treino, não registro, e não aparecem como atalho.
- **Prontidão do dia:** funciona sem sono. "Pegue leve" passa a vir do cansaço que o aluno conta; "manter cargas" vem do esforço alto, dos dias seguidos e dos avisos de recuperação.

O que eu tirei de verdade do código, nas partes que são minhas:
- as partes 91–94;
- a seção de sono da parte 98, mais as regras de sono e água do motor e da "Visão geral";
- as conquistas de hábito da parte 99;
- o sono das partes 994 e 995.

O que ainda existe nas partes antigas (01–90 e `app.js`) ficou **desligado**: sem tela, sem atalho e sem dado. Apagar essas partes linha por linha sem a fonte delas seria arriscar quebrar o resto.

## 2. Conquistas: de 101 para 30
**Ficaram as que valem alguma coisa:**
- primeiro treino;
- meta da semana;
- a volta por cima;
- Sem Drama (12 treinos sem pular semana);
- Clube dos 100;
- treinar no aniversário;
- sequências de 7 e 30 dias;
- 10, 50 e 100 treinos de musculação;
- primeiro recorde e 20 recordes;
- 10 e 50 corridas;
- 100 km acumulados;
- 5K, 10K, meia maratona e maratona;
- recorde de ritmo;
- 10 caminhadas e caminhada de 5K;
- 10 pedais e pedal de 50K;
- calistenia: primeiro treino e 5 na barra;
- semana híbrida e Atleta Completo;
- primeiro treino em dupla.

**Saíram:**
- as de curiosidade (hora capicua, sexta 13, Halloween, antes das 6h, depois das 22h…);
- as repetidas (25 treinos, 5 recordes, 25 corridas, 10 km…);
- as de peso corporal;
- as de sono e alimentação.

**Não mexi** na **conquista especial do Painel** (a do pedido de casamento) nem nas medalhas de desafio e temporada.

Quem tinha uma conquista removida deixa de vê-la; as que ficam mantêm a data original.

## 3. Minha ficha (treino montado por você)
**Onde fica:** Treinos › Meu plano › **"Montar minha ficha"**. O assistente também leva até lá: "quero montar minha ficha".

**Como montar:**
- Comece a partir do plano atual ou do zero.
- Treinos A, B, C… (até 7), com nome e dia da semana.
- Exercícios do catálogo, com busca.
- Séries, repetições (ou tempo, nos isométricos) e descanso.
- Botões para subir, descer, editar e remover.

**Validações:**
- todo treino precisa ter exercício;
- um treino por dia;
- faixa de repetições válida (ex.: 8-12, nunca 12-8).

**Com a ficha ativa:**
- **Nada troca os exercícios sozinho:** a variação semanal ("troquei os acessórios"), a rotação de bloco, a correção automática e o fim da transição de nível ficam parados.
- Dor, modo leve, troca de equipamento e subir de nível pelo assistente avisam que a ficha não mudou. Mudar os dias pelo assistente leva à ficha.
- Registro, recordes, tempo de treino, histórico, ordem pessoal e próximo grupo funcionam igual, porque a ficha usa o mesmo formato do plano.

**Sair e voltar:**
- **"Voltar ao plano automático"** devolve exatamente o plano gerado que estava antes.
- A última ficha salva fica guardada e dá para usar de novo.

## 4. Bi-set
**Na ficha:** "🔗 Bi-set com o próximo" (o par fica um embaixo do outro).

**No treino:** os dois exercícios mostram o selo "🔗 Bi-set com… / depois de…".

**No registro:**
- **1º do par:** concluir a série **não** inicia o descanso, e aparece **"Ir para \<segundo\> →"**, que salva e abre o outro.
- **2º do par:** o descanso normal começa, e aparece **"← Voltar para \<primeiro\> (série N)"** enquanto faltarem séries no primeiro.
- As séries continuam salvas por exercício: recordes e histórico não mudam.

## Testes (navegador com Firebase simulado; não testei em celular)
**Teste novo `testes/rc22.py`:** 38/0. Cobre:
- **Sono e alimentação:**
  - sem blocos, atalhos, recursos e textos de sono e alimentação em nenhuma tela;
  - entradas antigas só avisam que saíram;
  - comandos de água não registram;
  - limpeza dos dados preservando o grupo;
  - tela do grupo sem comida.
- **Conquistas:**
  - 30 conquistas;
  - as removidas saem da conta e não voltam;
  - as de desafio e a especial ficam.
- **Minha ficha:**
  - validações;
  - salvar;
  - nada mudando a ficha;
  - avisos do assistente;
  - nível;
  - aviso semanal;
  - voltar ao automático e reaplicar.
- **Bi-set:** selos; sem descanso no primeiro; "Ir para" e "Voltar para"; descanso no segundo.

**Testes antigos ajustados à remoção:**
- `rc3`: as seções de sono e água viraram "sem sono e água no Início", e a conquista "Nem a Preguiça" agora deve **não** existir.
- `rc18-etapas345`: saíram as checagens de sono de dias anteriores e das conquistas de hábito; a "recuperação ruim" passou a usar cansaço relatado.
- `rc21-revisao`: o Início e o Progresso padrão não têm mais sono e alimentação.
- O teste `rc17-alimentacao.py` saiu.
- Os testes antigos de grupo com cardápio (`casa-dois-celulares`, `rc17-casa-dois-celulares`) e os beta antigos que mexiam com sono e água **não foram rodados**: testam funções que saíram.

**Regressão completa:** ver `RESULTADOS-TESTES-RC22.txt`.

## Para conferir no celular
1. Treinos › Meu plano › "Montar minha ficha": criar um treino de sábado com dois exercícios em bi-set e salvar. Em Treinos, ver os selos.
2. Registrar o bi-set: no primeiro, a série não inicia descanso; "Ir para…"; no segundo, o descanso começa; "← Voltar para…".
3. Na semana seguinte, a ficha continua igual (sem "troquei os acessórios").
4. "Voltar ao plano automático" e depois "Usar a última ficha que salvei".
5. Perfil › Meu grupo: só treino em dupla. Treino em dupla e desafio juntos funcionando com o grupo já existente.
6. Conquistas: 30 na lista; a conquista especial do pedido de casamento aparece como antes.

## Sobre o diferencial do Premium (minha opinião)
Sem a alimentação, o Premium hoje tem:
- biblioteca completa;
- PDFs;
- relatório de evolução;
- personalização completa;
- todos os temas;
- Meta Assistente completo (análises e cargas paradas);
- cenário pelo clima.

É pouco para alguém pagar todo mês.

**O que eu acho que vende de verdade, todo grátis de manter:**
1. **Treino guiado por progressão de carga e prontidão**, com o histórico mostrando "quanto você evoluiu desde o início" em cada exercício. É o que faz a pessoa sentir resultado.
2. **Minha ficha ilimitada e o professor montando a ficha do aluno pelo Painel.** É o seu diferencial real, porque você já tem o Painel e os alunos.
3. **Relatório mensal automático** em PDF ou imagem para compartilhar.

**Sugestão de divisão:**
- **Básico:**
  - plano automático;
  - uma ficha própria;
  - registro;
  - histórico;
  - prontidão;
  - recordes.
- **Premium:**
  - fichas ilimitadas e ficha montada pelo treinador;
  - análises e alertas de carga;
  - relatórios;
  - temas;
  - IA quando existir.

Antes de decidir, vale ver o que a família mais usa.

## Correção 22.1 — restos de texto
Depois da primeira entrega, varri o app inteiro de duas formas:
- li todas as funções e textos carregados;
- abri todas as janelas e telas.

Procurei por alimentação, cardápio, água, sono e refeição. O que ainda aparecia:
- **Tabela de planos (Perfil › ver planos):** saiu a linha "Plano alimentar personalizado (com PDF)". Entrou "Minha ficha (monte o seu treino) e bi-set ✓ ✓".
- **Personalizar início:** "peso, alimentação, água e conquistas" virou "peso e conquistas".
- **Começar do zero:** não fala mais do "grupo da Alimentação da casa".
- **Fim do Premium:** não diz mais que guarda o "plano alimentar".
- **Treino em dupla:** "Corrida e cardápio não mudam" virou "A corrida não muda".
- **Desafio juntos:** a frase "nada de… alimentação" ficou só com cargas, distâncias e peso.
- **Recuperação no assistente:** saiu a menção a "sono curto".
- **Seus dados:** a lista de dados da conta não cita mais água.
- **Exemplo da personalidade Analítico:** sem sono médio.
- **"O que mais posso perguntar?":** saíram os exemplos "não almocei ainda" e "o que comer antes do treino?".
- **Receitas** (que só abriam pelo cardápio) ficaram desligadas.

**O que ficou de propósito:** conselhos de recuperação como "durma bem", "hidrate-se" e "proteína ajuda". São orientação de treino, não recurso do app. Dizer ao assistente "dormi só 4 horas" também continua valendo para ele ajustar a conversa.

Teste: `testes/rc22.py` agora tem 42 checagens, incluindo essas.
