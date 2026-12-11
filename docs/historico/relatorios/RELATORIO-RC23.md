# MetaTreino 2027 RC 23 — Ficha assistida e Sua evolução (o Premium começa a valer)

Versão `2027-rc.23`.
- **Partes novas:** `998-rc23-ficha-assistida.js` e `999-rc23-sua-evolucao.js`. O `app-plus.js` já vem montado.
- **Correção na parte 996:** o aviso "Sono e alimentação saíram" aparecia sozinho ao abrir o Progresso.
- **Firestore:** nenhuma regra nova. **Custo:** zero.

## 1. Ficha assistida (Premium)
Para quem usa a Minha ficha. O app acompanha os registros e **propõe** mudanças com o porquê, o **antes** e o **depois**. **Nada muda sem o toque em "Aplicar".**

| Sugestão | Quando aparece | O que "Aplicar" faz |
|---|---|---|
| **Trocar exercício parado** | A melhor série se repete há 4 treinos, em 14 dias ou mais. Não aparece com cansaço relatado, porque aí o problema é descanso. | Troca por uma variação do mesmo grupo e movimento (ex.: Rosca Alternada → Rosca Concentrada), mantendo séries, repetições, descanso e bi-set. |
| **Semana de recuperação** | 6 semanas de ficha sem uma semana leve. | 7 dias com **1 série a menos** em cada exercício (mínimo 1). Aparece um aviso em Treinos. **Volta sozinha** no fim, ou com "Encerrar agora". A ficha salva não muda. |
| **Renovar os acessórios** | Ficha igual há 8 semanas. | Troca só o **último** exercício de cada treino. Os principais ficam, e exercício em bi-set não é trocado. |
| **Equilíbrio** | A ficha tem Peito e não tem Costas (ou o contrário), ou não tem Pernas. | Só abre a Minha ficha. Explica o porquê, mas não escolhe por você. |

**Ao aplicar:** a mudança é salva na hora e a mesma tela de montagem do plano (Metamorfose) mostra o que mudou ("Conferindo seus últimos registros" → a troca → "Sua ficha está atualizada"). É a "tela de carregamento normal" que você pediu para quando o treino muda com autorização.

**Controle do aluno:**
- **Agora não:** a sugestão volta em 7 dias.
- **Não sugerir isso:** aquele tipo some de vez. "Voltar a receber todas as sugestões" fica dentro da Minha ficha.
- **Desfazer:** toda mudança aplicada vai para o histórico da ficha (até 20). "Desfazer a última mudança" volta exatamente ao que era.

**Onde aparece:**
- Treinos › Meu plano, no cartão "Sugestões para a sua ficha".
- No Meta Assistente, como observação proativa. Ela respeita a **Iniciativa do assistente**, que ganhou a chave "Sugestões para a Minha ficha".

**No Básico:** o cartão mostra **quantas** sugestões estão prontas e uma delas sem o antes e depois, com "Ver no Premium". O aluno vê que existe algo útil esperando, sem propaganda solta.

## 2. Sua evolução (Premium completo; Básico vê o destaque)
Responde à pergunta que faz a pessoa continuar: **"estou evoluindo?"**

**Entrada:** cartão no topo do Progresso (musculação), por exemplo "Agachamento Goblet: +27% de força em 21 dias". O Meta Assistente também leva até lá quando o aluno pergunta "estou evoluindo?".

**Força por exercício:**
- Compara a 1ª sessão com a melhor das 2 últimas, usando a força estimada (fórmula de Epley).
- Assim dá para comparar 24 kg × 8 com 26 kg × 10.
- Mostra os kg e as repetições reais, o ganho em % e o tempo.
- Só entram exercícios com pelo menos 2 sessões em 14 dias.

**O mês:** treinos, quilos levantados e recordes, comparados com o mês anterior. Conta como recorde a sessão que passou de tudo o que veio antes naquele exercício.

**Equilíbrio muscular:** séries por grupo por semana (média de 4 semanas), com a faixa de referência de 10–20 séries semanais para grupos grandes. O grupo abaixo da faixa aparece em destaque. O texto explica que é referência, não regra.

**Básico:** vê o exercício que mais evoluiu e o resumo do mês. A lista completa, a comparação de quilos levantados e o equilíbrio são Premium.

## 3. Início: o cartão do Peso sem espaço vazio
Depois que Alimentação e Sono saíram, o Peso ficou sozinho na linha, com metade do cartão vazia. Agora:
- à direita, a **curva das últimas pesagens** (até 10);
- com meta de peso definida, também a **meta e a barra de progresso**;
- com uma pesagem só, o convite "Registre outra pesagem para ver a curva", em vez de um gráfico vazio.

O cartão é refeito por caminhos diferentes (abrir o Início, trocar de aba, nova pesagem), e a curva volta em todos eles.

## 4. Tabela de planos
Ganhou duas linhas:
- "Ficha assistida": — no Básico, ✓ no Premium.
- "Sua evolução": destaque no Básico, completa no Premium.

## Correção
O desenho do Progresso ainda chamava a antiga entrada de Sono, que na RC 22 virou um aviso. Por isso o aviso "Sono e alimentação saíram…" aparecia ao abrir o Progresso. Agora essa função só não desenha nada. O teste da RC 22 passou a conferir que navegar pelas abas não mostra esse aviso.

## Testes (navegador com Firebase simulado; não testei em celular)
**Teste novo `testes/rc23.py` (38/0).** Cobre:
- **Ficha assistida:**
  - sem ficha não há sugestão;
  - ficha nova sem dado não gera sugestão;
  - troca de exercício parado (o porquê, o antes e o depois; nada muda sem Aplicar; séries e repetições mantidas; histórico; Desfazer exato);
  - "Agora não", "Não sugerir isso" e "Voltar a receber";
  - cansaço bloqueia a troca;
  - semana de recuperação (−1 série, aviso, ficha intacta, volta sozinha);
  - renovar (só o último exercício);
  - equilíbrio (só abre a ficha);
  - Básico sem aplicar e sem sugestão no assistente;
  - Premium com a observação no assistente;
  - chave da Iniciativa.
- **Sua evolução:**
  - conta de Epley;
  - +25% num caso controlado;
  - menos de 14 dias não entra;
  - recorde do mês;
  - cartão no Progresso;
  - Premium completo e Básico com destaque e bloqueio;
  - tabela de planos;
  - pergunta ao assistente.
- **Peso no Início:** curva à direita, meta com barra, e o convite com uma pesagem só.
- **Tela de montagem:** aparece ao aplicar e fecha sozinha.

**Regressão completa:** ver `RESULTADOS-TESTES-RC23.txt`.

## Para conferir no celular
1. Com a Minha ficha ativa há algumas semanas: o cartão de sugestões em Meu plano, Aplicar, Desfazer.
2. Semana de recuperação: o aviso em Treinos e as séries com 1 a menos. Depois, "Encerrar agora".
3. Progresso › "Sua evolução": a lista, o mês e o equilíbrio. Em uma conta Básica, o destaque e o bloqueio.
4. Início › cartão do Peso: a curva à direita; com meta de peso, a barra.

## Ideias para o Premium valer cada vez mais (todas grátis de manter)
Em ordem do que eu acho que mais pesa na decisão de pagar:
1. **Ficha montada pelo treinador** pelo Painel. Você monta a ficha do aluno e ele recebe já como "Minha ficha". É o seu diferencial real. Precisa conferir se as suas regras do Firestore já deixam o administrador escrever no documento do aluno; se deixarem, não precisa de regra nova.
2. **Meta de força com previsão:** "supino 60 kg até março", com a linha de tendência dizendo se vai chegar e quanto falta por semana. Usa a mesma conta da Sua evolução.
3. **Relatório do mês para compartilhar** (imagem no estilo do card da semana): evolução, recordes e constância. Gera orgulho e divulgação grátis.
4. **Comparar com você mesmo de 3, 6 e 12 meses atrás:** a mesma tela da Sua evolução, com seletor de período.
5. **Alertas de carga proativos no treino:** "hoje tente 32 kg" já aparece, e poderia vir com um toque que preenche a série.

Nada disso precisa de servidor pago. Inteligência artificial de verdade (conversa livre) fica para quando você quiser pagar por ela.
