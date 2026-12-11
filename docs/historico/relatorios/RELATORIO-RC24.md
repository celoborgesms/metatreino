# MetaTreino 2027 RC 24 — confiabilidade e correções

Versão `2027-rc.24`. **Firestore:** nenhuma regra nova. **Dados:** nada foi apagado nem migrado. **Custo:** zero.

A análise completa da RC 23 (estrutura, dependências e riscos de cada etapa, respostas da auditoria e minhas opiniões sobre as RC 25–29) está em **`ANALISE-RC23-ROTEIRO-RC24-29.md`**.

## O que mudou
1. **Sua evolução com o histórico completo.**
   - A conta usa o arquivo anual + os últimos 90 dias, sem duplicar.
   - O arquivo só é buscado quando a pessoa toca em "Incluir o histórico completo".
   - A tela sempre diz o período real considerado e nunca chama de "desde o início" o que usou só em parte.
2. **Força estimada mais confiável:**
   - fórmula de Epley só com séries de 1 a 12 repetições;
   - começo = a melhor das 2 primeiras sessões; agora = a melhor das 3 últimas;
   - precisa de 3 sessões ou mais em 21 dias ou mais;
   - confiança "boa" com 6 sessões ou mais em 6 semanas ou mais; abaixo disso, "poucos registros" e "≈ +15%" (arredondado de 5 em 5);
   - "maior carga registrada" aparece à parte da estimativa;
   - avisos de pausa longa e de ganho do começo (aprendizado do movimento).
3. **Equilíbrio muscular** dividido pelas **semanas com treino** (não por 4 fixo). Com menos de 2 semanas treinadas, não classifica nenhum grupo e explica o motivo.
4. **Ficha assistida com semanas efetivas:**
   - **Recuperação:** 6 semanas **com treino**; uma pausa de 10 dias ou mais zera a contagem, porque já foi descanso.
   - **Renovar:** 8 semanas com treino; pausas não contam.
5. **Esforço pós-treino repetido:** treino com 2 das 3 últimas sessões em 9–10 (e a última em 8 ou mais).
   - A dica de "subir carga" dos exercícios dele vira "mantenha a carga hoje", com os números.
   - O Meta Assistente comenta uma vez por semana, e a Iniciativa ganhou a chave "Treino pesado demais".
   - Uma resposta isolada não muda nada. Nenhum formulário novo.
6. **Abertura de Natal só no tema de Natal.**
   - **Causa:** quando você escolhe "manter meu tema" num aparelho, os outros aparelhos (ou o app instalado e o navegador) só ficam sabendo depois do login. Antes disso, a troca automática de tema reaplicava o Natal por uma configuração antiga, a abertura saía de Natal, e logo depois o login devolvia o seu tema.
   - **Agora** a abertura da temporada só sai se o app **já abriu no tema dela**, ou no 1º dia em que o tema entra sozinho naquele aparelho (1º/12 e 27/12, como previsto).
   - A passagem Natal → Ano Novo continua.

## Arquivos alterados
- `fonte/app-plus/999-rc23-sua-evolucao.js`: força estimada, histórico completo e equilíbrio (com os textos da tela).
- `fonte/app-plus/998-rc23-ficha-assistida.js`: semanas efetivas (`mtFaSemanasEfetivas`).
- `fonte/app-plus/990-rc19-animacoes-sazonais.js`: `MT_TEMA_AO_ABRIR` e a condição da abertura.
- `fonte/app-plus/9991-rc24-esforco-repetido.js` **(nova)**: treino no limite, dica de carga e observação do assistente.
- `fonte/app-plus/00-base-utilitarios-ganchos.js`, `app.js` (linhas 1–2), `index.html`, `service-worker.js`: versão.
- `app-plus.js` (montado).
- Testes:
  - `testes/rc24.py` (novo);
  - `testes/rc23.py`: os cenários de recuperação e renovar agora criam semanas com treino, porque só o calendário não basta mais (é a correção pedida);
  - `testes/rc20-e2-assistente.py`: a Iniciativa tem 9 chaves (+ "Treino pesado demais").
  - `testes/rc19-sazonais.py` continua igual e passa: o 1º de dezembro ainda abre com Natal na troca prevista.
- Documentos: este relatório, `ANALISE-RC23-ROTEIRO-RC24-29.md`, `NOTAS-DA-VERSAO.md`, `ROTEIRO-DE-TESTES.md`, `MAPA-DO-CODIGO.md` e `RESULTADOS-TESTES-RC24.txt`.

## Testes (navegador com Firebase simulado; não é teste em celular)
**`testes/rc24.py`: 32/0.** Cobre:
- **Força estimada:**
  - 2 sessões não aparecem;
  - 3 sessões → "poucos registros" com % de 5 em 5;
  - 7 sessões → confiança boa;
  - começo pela melhor das 2 primeiras e agora pela melhor das 3 últimas (+15% num caso controlado);
  - séries de 15 repetições fora da estimativa, com a maior carga mostrada à parte;
  - pausa de 5 semanas informada;
  - conta da fórmula.
- **Histórico completo:**
  - aviso de "últimos 90 dias" e o botão;
  - sem "desde o início";
  - carregamento sob demanda passa a começar no arquivo (200 dias atrás);
  - período informado;
  - sessão repetida no aparelho e no arquivo conta uma vez.
- **Equilíbrio:** 1 semana não classifica; 2 semanas treinadas dão 24 séries ÷ 2 = 12 (antes seria ÷ 4 = 6); texto explicativo.
- **Ficha assistida:**
  - 6 semanas seguidas → recuperação;
  - 12 semanas de calendário com só 3 de treino → não sugere;
  - pausa de 3 semanas zera;
  - renovar com 8 efetivas sim, e com 6 efetivas em 12 de calendário não.
- **Esforço:**
  - resposta isolada não conta;
  - 9 / 7 / 10 conta;
  - última 6 não conta;
  - a dica de subir vira "mantenha", e o **controle** mostra que sem a regra nova a mesma dica mandaria subir;
  - observação do assistente com números e botão;
  - chave liga e desliga.
- **Abertura:** abriu em Ardósia → sem Natal (mesmo com a troca automática); abriu em Natal → com Natal.

**Regressão:** veja `RESULTADOS-TESTES-RC24.txt`.

## Problemas encontrados e não resolvidos nesta etapa
- **Num aparelho que nunca guardou tema** (instalação nova em dezembro), o app abre no tema da temporada até o login trazer o seu. É intencional para quem é novo; documentado.
- **A restauração de backup substitui os dados** em vez de mesclar. Fica para a RC 28, junto com o backup versionado.
- **O resumo de mais de 2 anos (`progResumo`)** guarda só a carga máxima e o total de repetições por sessão, não série a série. Por isso a força estimada usa só as sessões com séries completas. Isso já está dito na tela, pelo período considerado.

## Para conferir no celular
1. Progresso › Sua evolução:
   - aparece o período considerado;
   - se você tem treinos com mais de 90 dias, tocar em "Incluir o histórico completo" faz o período começar antes;
   - exercício com poucos registros mostra "≈" e "poucos registros".
2. Equilíbrio muscular: depois de uma semana parada, os grupos não aparecem "abaixo da faixa" só por causa dela.
3. Salvar dois treinos seguidos do mesmo treino com esforço 9 ou 10. Na próxima vez, a dica de carga diz "mantenha a carga hoje" e o assistente comenta.
4. Escolher um tema que não seja o de Natal, fechar o app de vez e abrir de novo algumas vezes: a abertura não deve sair de Natal.
