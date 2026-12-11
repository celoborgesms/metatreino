# Relatório 2027 RC 17 — Alimentação Premium

Base: RC 16. Partes novas: 91, 92, 93 e 94 (`fonte/app-plus`). Dados novos: `fonte/dados/` (script + CSV da TACO).
O `firestore.rules` não mudou: o que a casa publica cabe nos campos que cada pessoa já podia gravar (`perfis.<uid>`), e o modo e o orçamento do grupo ficam em `config`, que o administrador já podia mudar.

## 1. Base de alimentos (partes 91 e 92)
- **Fonte:** TACO 4ª ed. (NEPA/UNICAMP, 2011), lida da transcrição em CSV do projeto taco-api (MIT). Para refazer: `python3 fonte/dados/gera-taco.py` e depois `python3 fonte/montar.py`.
- **117 alimentos dos cardápios** passaram a ter o número da TACO:
  - 113 direto (ovo e ovo cozido usam o mesmo item da TACO);
  - macarrão e grão-de-bico cozidos: a TACO só tem o cru, então o valor é o do cru dividido pelo rendimento de cozimento que o app já usava (2,2 e 2,5), e a fonte diz isso;
  - "legumes cozidos" e "salada": média simples dos itens da TACO, e a fonte lista quais.
  - "Tilápia grelhada" não existe na TACO e virou "Peixe branco assado (merluza)".
- **76 alimentos do app continuam com o valor antigo** (rótulo ou receita típica): whey, cottage, granola, peito de peru, goma de tapioca, atum em água, soja texturizada, pão de forma branco, preparações (omelete, ovo mexido, bife acebolado…), air fryer, bebidas industrializadas e salgados de lanchonete. No app, a fonte deles diz "valor típico de rótulo/receita (não existe igual na TACO): confira a embalagem". Nenhum valor novo foi inventado.
- **485 alimentos só da TACO** entram com id `t<número>`. Os 112 itens da TACO que já têm nome no app não se repetem. Cru, cozido, grelhado e frito são itens diferentes.
- **Por alimento:** fonte, fibra, estado e medida caseira (aproximada; de tabelas brasileiras de medidas caseiras). Os valores "NA" e "Tr" da TACO entram como 0.
- **20 categorias:** `NUTRI_CATEG` agora é uma partição, ou seja, cada alimento fica em uma categoria só. A lista de compras e o PDF agrupam por ela e não repetem linha. A chave `fora` continua existindo, para lanches e "fora da rotina".
- **Busca:**
  - ignora acento, vírgula e hífen;
  - entende sinônimos (mandioca/aipim/macaxeira, batata-doce, mandioquinha/batata-baroa, tangerina/mexerica/bergamota, pão francês/pão de sal…) e os apelidos antigos da parte 66;
  - leva menos de 15 ms por busca.
- **Marcas** (`NUTRI_TAGS`): ave, bovina, suína, peixe, frutos do mar, ovo, leite, glúten, amendoim, castanha, soja, mel e outro animal. As listas antigas de lactose e glúten passaram a incluir tudo o que tem a marca.

## 2. Avaliação (parte 93)
- **Onde fica:** `state.nutriAval`, no documento da própria pessoa.
- **Portão** (`openNutri`, a camada mais de fora):
  - quem não tem Premium vê o aviso de sempre;
  - menor de 18 anos vê a mensagem de sempre;
  - Premium sem avaliação vê a apresentação;
  - quem tem bloqueio clínico vê `nutriOrganizacao`.
- **Etapas** (são adaptativas: com bloqueio clínico, pula direto para a revisão):
  - seus dados (resumo do perfil + consentimento);
  - objetivo e objetivos secundários;
  - saúde e restrições;
  - gostos por grupo (gosto / não gosto / evito / nunca);
  - alimentos específicos (busca com seleção múltipla);
  - frutas, verduras e legumes;
  - bebidas (frequência e quantidade);
  - rotina e horários (2, 3, 4, 5, 6+ ou "varia"; horários sugeridos pela hora de acordar e dormir);
  - praticidade (repetir, alternar, variar, tanto faz; tempo para cozinhar; marmita; geladeira e micro-ondas; comer fora);
  - orçamento;
  - extras (sempre tem em casa, incluir, reduzir, dificuldade, observações);
  - revisão.
- **Rascunho:** a etapa em que a pessoa parou fica em `rasc`/`rascEtapa`, para continuar depois.
- **Consentimento:**
  - autorizado: as correções vão para o perfil, e o peso entra no histórico com a data de hoje;
  - não autorizado: os dados digitados ficam em `nutriAval.dados`, `nutriDados` usa esses números e o perfil não muda.
- **Bloqueio clínico:** `avalPrecisaProfissional` devolve `saude`, `gestacao` ou `alergia`. Nesse caso, `avalAplica` grava `bloqueio:'clinico'` e `nutriCalcular` devolve `{erro:'clinico'}`. Pressão alta e colesterol também bloqueiam, por segurança.
- **Atualização parcial:** `avalEditar(etapa)` abre só aquela etapa. "Salvar" mantém o resto e marca `atualizada`. O painel antigo "Ajustar plano" continua e mantém a avaliação em dia (gancho em `nutriSet`).

## 3. Gerador (parte 94)
- **Onde entra:**
  - `famPrato` (parte 49) foi substituído. Ele monta o prato no construtor do grupo e é chamado de todos os lugares (lista de compras da casa, alcance etc.).
  - Para quem está sozinho, `nutriMontarPlano` chama o construtor da parte 49 com um grupo vazio (`GER_P_SOZINHO`). Com isso, energia do dia (56), lanches (47), trocas (59), compras, PDF e assistente continuam iguais.
- **Pratos:**
  - opções + vegetarianas da refeição, sem nome repetido;
  - `_gerAdapta` troca o alimento proibido por outro do mesmo grupo que combine com a refeição, pelo nutriente principal;
  - quando não há troca, tira o acompanhamento, mas nunca o "nome" do prato; se não der, o prato sai da lista;
  - o nome do prato mostra a troca;
  - `_gerNota` pontua gosto, orçamento, tempo, marmita sem micro-ondas e objetivo.
- **Semana** (`_gerIndice`; a semana é absoluta, então cada semana do mês muda):
  - repetir: almoço e jantar fixos na semana, café e lanches alternando 2;
  - alternar: 3 pratos (2 se faz marmitas);
  - variar: 7 diferentes;
  - sem avaliação: gira por todas as opções, como antes.
- **"Cardápio do mês":** as semanas cuja quinta-feira cai no mês (4 ou 5).
- **Novos campos em `state.nutri`:**
  - `trocasDia` ("Outro prato" num dia);
  - `trocasSem` (marmita da semana);
  - `fixa` (repetir ou trocar de dia);
  - `casaTira` e `casaSem` ("tirar só para mim").
  - Os registros antigos são apagados depois de 21 a 35 dias.
- **Quantidades:** o cálculo é o de antes (meta de cada um e porções arredondadas por medida). As calorias e os pisos de segurança não mudaram.
- **Troca de alimento (parte 59):**
  - `subCandidatos` usa os grupos novos e a avaliação (nunca sugere o proibido; o que a pessoa não gosta perde prioridade);
  - a lista de compras já considerava a troca do dia, e o texto agora diz isso.

## 4. Casa
- **O que cada pessoa publica em `perfis.<uid>`:**
  - `sx`: alimentos que o prato do grupo não pode ter;
  - `sn`: alimentos de que ela não gosta;
  - `vg`: se é vegana.
  - Entram só alimentos que aparecem em algum prato. Não vai o motivo, nem alergia, saúde, peso ou respostas.
- **Prato compartilhado** (`_gerCtxCasa`):
  - usa só dados do grupo: sementes, trocas, `sx`/`sn` de todos e `config.modo`/`config.orc`, que o aparelho do administrador grava pela avaliação dele;
  - por isso, todos os aparelhos chegam ao mesmo prato.
- **"Tirar só para mim":**
  - o item sai do prato só no aparelho de quem tirou;
  - as porções do resto sobem, porque a porção é calculada pela soma do prato reduzido;
  - o que a própria pessoa nunca pode comer sai sozinho, mesmo que o administrador tenha acrescentado ao prato.
- **Sincronização:**
  - `famEnviar` força o envio quando `sx`/`sn`/`vg` mudam;
  - `_famRestricoesMudaram` também olha para eles, então o outro celular redesenha.

## 5. Testes
- **Novos:**
  - `testes/rc17-alimentacao.py`: 71 ok, cobrindo os cenários 1–15, 19 e 20, a base TACO, a busca, a privacidade e o consentimento;
  - `testes/rc17-casa-dois-celulares.py`: 22 ok, cobrindo os cenários 16, 17 e 18, "tirar só para mim", a lista da casa, as regras e a saída do grupo.
- **Regressão (navegador, 52 suítes + casa + dois aparelhos):**
  - as falhas restantes são as mesmas da RC 16 rodando os mesmos testes. São de temas, conta, bike, prancha e desafio, todas antigas e de tempo.
  - `beta40` falha igual na RC 16 (8 em execução isolada; o aviso Premium da biblioteca depende do tempo de carregamento do plano).
- **Node:** regras 61/61, sincronização 18/18, semana-menos-tempo 34/34.
- **Atualização automática** (`testes/atualizacao.py`, service worker de verdade): neste ambiente o app fica na tela de login e não troca sozinho de versão. RC 16 → RC 17 e RC 15 → RC 16 falham do mesmo jeito, então não é algo novo. Confirme no celular que a versão muda para 2027-rc.17.
- **Testes antigos ajustados:**
  - abrem o plano com uma avaliação "feita" (modo variar, sem rotina) para continuar medindo o comportamento de antes;
  - `beta46` tira o item de menor caloria e confere o desconto exato (Beta 52);
  - `beta49` aceita as categorias novas;
  - `beta64` deixa fora da conta kcal × macros os alimentos com valor da TACO, que usa fatores de conversão próprios. Exemplo: feijoada da TACO = 117 kcal, enquanto 4/4/9 daria 140.

## 6. Limites (precisam de aparelho real)
- Seletores de hora, data e número do app (parte 34) nas etapas da avaliação: nos testes, o valor foi colocado direto no campo.
- Dois celulares reais no mesmo grupo: nos testes, a nuvem é simulada, com as regras do `firestore.rules` traduzidas.
- Desempenho em celular mais simples: no Chromium do teste, montar o cardápio da semana leva poucos milissegundos e a busca leva menos de 15 ms.
- Medidas caseiras são aproximadas. Valores de rótulo variam de marca para marca.
