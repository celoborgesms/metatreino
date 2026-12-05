# MetaTreino 2027 RC 26 — metas de desempenho e respostas às suas perguntas

Esta entrega é só a RC 26; a RC 27 não foi começada. Os testes foram feitos em navegador simulado (Chromium), não em celular. O roteiro para o celular está em `ROTEIRO-DE-TESTES.md`, seção "2027 RC 26".

## 1. Metas de desempenho (o tema da RC 26)

- **Força.** Você escolhe um exercício e a força estimada que quer alcançar.
  - A força estimada é o peso de 1 repetição calculado pela fórmula de Epley (a mesma da "Sua evolução"), só com séries de 1 a 12 repetições. Não é preciso fazer teste de carga máxima.
  - "Hoje" = a melhor das 3 últimas sessões.
  - A tela também traduz o alvo em carga de treino, por exemplo: "para 64 kg estimados: 50,5 kg × 8 ou 54,9 kg × 5".
- **Corrida.** Você escolhe 5 km, 10 km, meia ou maratona e um tempo-alvo.
  - "Hoje" é o **tempo equivalente** das corridas recentes, pela fórmula de Riegel. Assim, uma corrida de 7 km já diz algo sobre os 10 km.
  - Entram só corridas de 3 km ou mais, entre 40% e 150% da distância. Caminhadas e importações inválidas ficam de fora.
  - O recorde real na distância aparece junto.
- **Peso.** A meta de peso da RC 21 entra na mesma lista. Ela continua sendo editada no Perfil.
- **Alvos que não fazem sentido** (pior que o de hoje, ou mais de 60% acima / 30% abaixo do nível atual): o app explica e sugere uma etapa intermediária.
- **Concluída:** quando um registro passa do alvo, aparece "Meta alcançada" e a meta vai para "Concluídas", com a data.
- **Onde aparece:**
  - Progresso › "Suas metas", no topo;
  - tela da meta, com início / hoje / meta, gráfico dos últimos 4 meses, prazo e previsão;
  - Início › "Seu progresso", com a meta principal (a de prazo mais próximo).

### Previsão (Premium)

- **Como calcula:** uma reta pelo melhor valor de cada semana. Só aparece com **4 semanas de registro em 3 semanas ou mais**, como combinado no roteiro.
- **O que mostra:** "No ritmo atual, por volta de março de 2027 — dentro do prazo", com a confiança:
  - **boa:** 6 pontos ou mais, e a reta explica bem os pontos;
  - **baixa:** nos outros casos.
- **Sem melhora nas últimas semanas:** diz isso, sem inventar data.
- **Ritmo muito lento:** se a data passar de um ano e meio, sugere dividir em etapas.
- **No Básico:** meta, progresso e gráfico funcionam. A previsão aparece bloqueada, com o selo Premium.

### Dados

- Ficam em `state.metasDesempenho`, no documento principal: no máximo 8 metas ativas e 20 concluídas, sem lista dentro de lista.
- Excluir uma meta não mexe em nenhum treino.

## 2. As suas perguntas

### Semana: círculo cortado na diagonal

Feito como você descreveu:
- num dia com musculação e corrida, um círculo dividido na diagonal, com o halter na cor da musculação em cima e o corredor na cor da corrida embaixo;
- cada metade mostra a situação da sua modalidade: cheia = feita, clara = prevista;
- sem número.

Quando a **mesma** modalidade se repete no dia (por exemplo, duas corridas), fica o ícone normal com um "2" pequeno no canto.

Prévia: `previa-rc26-semana-diagonal.png`, em 6 temas.

### O "boneco" da corrida é infantil?

Minha opinião: **não é**. O corredor é o símbolo universal de corrida; Strava, Garmin e Apple usam. Testei a alternativa mais óbvia, um **tênis**: em tamanho pequeno ele vira uma forma achatada e fica mais difícil de reconhecer que o corredor (`previa-rc26-icone-corrida.png`). Por isso mantive o corredor.

Se mesmo assim você quiser trocar, é uma mudança de um ponto só no código, e eu faço.

### Quem usa emojis vê igual?

Sim, nesses cartões vê igual. A Semana, o "Seu progresso" e as Metas usam os mesmos desenhos de linha nos dois estilos.
- Motivo: emoji dentro de círculos coloridos de 24 px fica ilegível, e o círculo diagonal precisa de desenho, não de emoji.
- O resto do app continua seguindo o estilo escolhido (seletor Musculação/Corrida, avisos etc.).

### Peso no Início

Concordo com você: o gráfico de peso estava repetido. O gráfico completo já existe no Perfil, e o do Início era só uma curva solta de 3 pesagens.
- **O que fiz:**
  - o peso virou uma linha do cartão **"Seu progresso"**: peso de hoje e variação desde o início; tocar leva ao Perfil;
  - o cartão separado com o gráfico saiu do padrão do Início **uma vez**, para todos.
- **Se alguém quiser o cartão de volta:** Personalizar início › Peso. Depois de religado, ele não some de novo.

### Resíduos de coisas que foram tiradas

Fiz uma varredura: abri as 5 abas nas duas modalidades e 32 telas e janelas, e procurei por sono, água, alimentação, refeição, cardápio, calorias, receita, plano alimentar e "esmeralda".

- **Visível ao aluno:** **1 resíduo**, nas Integrações: "…entram nos recordes, **nas calorias do dia** e nas análises". Corrigido.
- **Respostas do assistente sobre sono e calorias:** continuam, de propósito. São orientação geral ("7 a 9 horas de sono ajudam a recuperação"; gasto estimado dos treinos), não os módulos que saíram.
- **Código desligado (invisível):** cerca de 2.500 linhas das partes antigas de alimentação e sono, entre elas cardápio, casa, receitas, substituição de alimentos e sono.
  - Hoje estão desligadas: as entradas mostram o aviso "Sono e alimentação saíram…".
  - Não removi agora porque estão nas partes 01–90, que vêm compiladas da RC 17 e não têm arquivo-fonte separado, e porque algumas funções são usadas pelo treino em dupla (o grupo nasceu na "Alimentação da casa").
  - Remover exige cortar parte por parte, com teste a cada corte. **Sugiro fazer isso na RC 28** (armazenamento e limpeza).
  - O ganho é só de tamanho, cerca de 8% do `app-plus.js`. Não muda nada do que o aluno vê.

### Aniversário: bandeirinha

Você tem razão: parecia festa junina, e uma ponta ficava no ar. Troquei por **brilhos discretos em volta do cume e da bandeira M**, que piscam duas vezes ao abrir. A comemoração fica no ponto mais alto do desenho, sem nada pendurado. O cartão da RC 25.1 continua igual.

Prévia: `previa-rc26-aniversario.png`.

## 3. Mais uma correção do tema (achada nos testes desta versão)

Um teste antigo da temporada, o rc19-sazonais, falhou **às vezes** nesta rodada. Fui atrás da causa e achei mais uma origem do "o tema não pega":

1. Você escolhe o Ardósia.
2. Fecha o app **antes** de a nuvem terminar de gravar.
3. Na próxima abertura, a conta ainda tinha o Natal, e a conta sempre ganhava da escolha do aparelho.

**Corrigido:** as duas cópias (aparelho e conta) agora têm data, e **a mais nova vale**. Se a do aparelho for a mais nova, ela sobe para a conta. Uma escolha feita em outro aparelho, mais nova, continua valendo normalmente.

Depois da correção, o rc19-sazonais passou 3 vezes seguidas sozinho e na rodada completa. Há também 3 verificações novas no rc26.

## Arquivos alterados

| Arquivo | Mudança |
|---|---|
| `fonte/app-plus/9995-rc26-metas.js` | **novo**: metas, previsão, "Seu progresso", peso fora do padrão do Início, texto das Integrações |
| `fonte/app-plus/9992-rc25-visual.js` | círculo diagonal e número no canto (Semana) |
| `fonte/app-plus/9994-rc251-acabamento.js` | brilhos no cume (aniversário); escolha de tema com data (`mt_tema_escolha`, `prefs.temaEm`) — a mais nova vale |
| `fonte/app-plus/990-rc19-animacoes-sazonais.js` | configuração da temporada com data (`em`); entre aparelho e conta, a mais nova vale |
| `app-plus.js` | montado de novo |
| `app.js`, `service-worker.js`, `index.html`, `fonte/app-plus/00-…` | só a versão (2027-rc.26) |
| `testes/rc26.py` | **novo** (38 verificações) |
| `testes/rc251.py`, `rc25.py`, `rc23.py`, `rc21-revisao.py` | expectativas atualizadas pelas mudanças pedidas: marcador diagonal, "Seu progresso", cartão do peso fora do padrão |
| `NOTAS-DA-VERSAO.md`, `ROTEIRO-DE-TESTES.md`, `MAPA-DO-CODIGO.md`, `RESULTADOS-TESTES-RC26.txt` | documentação |

## Testes (navegador simulado)

| Teste | Resultado |
|---|---|
| rc26 (novo) | 38 ok |
| rc251 | 54 ok |
| rc25 | 39 ok |
| rc24 | 32 ok |
| rc23 | 38 ok |
| rc22 | 43 ok |
| rc21-revisao | 36 ok |
| rc20-e2-assistente | 41 ok |
| rc20-e1-treino | 42 ok |
| rc19-sazonais | 44 ok |
| rc19-cupons | 79 ok |
| rc18-etapa1 | 37 ok |
| rc18-etapa2 | 26 ok |
| rc18-etapas345 | 72 ok |
| rc3 | 85 ok |
| navegador.py | 0 textos com pouco contraste |

O rc26 confere, entre outras coisas:

- **Cálculos:**
  - Epley e a regra das 3 últimas sessões;
  - Riegel (7 km → 10 km);
  - caminhada e corrida curta excluídas;
  - leitura e escrita de tempos.
- **Validação dos alvos.**
- **Previsão:** com dados suficientes, com poucos pontos e sem tendência.
- **Premium × Básico.**
- **Telas:**
  - Progresso e Início;
  - meta de peso na lista;
  - cartão do peso (sai uma vez; religado, fica);
  - meta alcançada indo para Concluídas;
  - excluir sem mexer em treinos.
- **Semana e aniversário:**
  - círculo diagonal com halter e corredor;
  - número no canto quando a modalidade se repete;
  - recortes do desenho únicos por dia;
  - brilhos no aniversário.
- **Outros:**
  - texto das Integrações;
  - 320 px.

Prévias:
- `previa-rc26-metas.png`: Progresso, meta Premium, meta Básico, nova meta e Início, no Zepp e no Areia;
- `previa-rc26-semana-diagonal.png`;
- `previa-rc26-aniversario.png`;
- `previa-rc26-icone-corrida.png`.

Aguardando sua autorização para a RC 27.
