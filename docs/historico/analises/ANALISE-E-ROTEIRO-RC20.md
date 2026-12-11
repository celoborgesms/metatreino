# MetaTreino — análise do app e roteiro a partir da RC 20

Esta é a minha opinião sincera, baseada no código que eu mesmo mexi (RC 17 → RC 20) e no que roda nos testes. Não é uma lista de tudo o que daria para fazer. É o que eu faria, em ordem, considerando que você é sozinho, usa o plano gratuito do Firebase e hospeda no GitHub Pages.

## 1. O que você perguntou diretamente

**Arrastar para organizar o treino: é ruim?** Não. Acho bom e já entreguei na Etapa 1. Na academia, o aparelho ocupado muda a ordem toda hora, e quem já sabe a ordem que prefere não quer ficar pulando de grupo. O único risco é a pessoa colocar o isolado antes do composto. Mesmo assim, eu **não bloquearia**. No futuro, o Meta Assistente pode comentar isso uma vez, se notar.

**O prompt da outra IA (auditoria sem mexer em nada):** a lista de perguntas é boa, mas uma etapa inteira só de relatório, sem entregar nada, gasta muito para pouco retorno neste momento. Eu já conheço a maior parte das respostas porque trabalhei nesse código. Prefiro responder cada pergunta **na etapa em que ela importa**, como fiz com o cronômetro na Etapa 1. As respostas mais importantes estão no item 3.

**Coisas que não cabem no plano gratuito (e alternativas):**
- **Cloud Functions** exigem o plano Blaze (pago por uso, com cota gratuita). O Firebase gratuito não roda código no servidor.
- **IA de verdade** (o "cérebro" da Etapa 6) **precisa de um servidor** para guardar a chave da API. Chave no app = qualquer um copia e usa na sua conta. As opções reais estão no item 4.
- **Push** (notificação com o app fechado) precisa de servidor para disparar. Hoje os avisos são dentro do app.

## 2. GitHub: deixar como está ou organizar?

**Organizar, por um motivo concreto:** o GitHub Pages publica **tudo** o que está no repositório. Isso inclui os relatórios, o mapa do código, a pasta `testes/` e a pasta `fonte/`. Qualquer pessoa consegue abrir `metatreino.app/MAPA-DO-CODIGO.md`. Esse arquivo tem o e-mail da conta principal e explica onde ficam as regras de administrador. Não é uma senha, mas é informação que não precisa estar pública.

Minha recomendação, do mais simples ao melhor:
1. **Simples:** crie uma pasta `docs-internos/` (ou apague) para os `RELATORIO-*.md` antigos. Eles não servem para o app funcionar.
2. **Melhor:** **dois repositórios**.
   - `metatreino` (público, Pages) só com o que o site precisa: `index.html`, `app.js`, `app-plus.js`, `service-worker.js`, `manifest`, ícones, `CNAME` e `.nojekyll`. A pasta `android-twa` também pode sair dali.
   - `metatreino-dev` (**privado**, grátis) com `fonte/`, `testes/`, relatórios, mapa, roteiro e a parte de Android.

   Pages em repositório privado é pago; por isso o site fica no público e o resto no privado.
3. Antes de apagar qualquer coisa, baixe o ZIP do repositório inteiro como backup.

Isso não afeta o app nem os alunos: o site só usa os arquivos da lista acima.

## 3. Diagnóstico rápido do app (o que eu vi no código)

**Pontos fortes:**
- Registro de treino robusto: proteção contra duplo toque, sessões com `sid`, recordes calculados direito.
- Muitos recursos.
- Temas bem resolvidos.
- Tudo funciona offline.
- O sistema de ganchos (`mtGancho`) deixa mudar sem quebrar.

**Riscos reais, em ordem de gravidade:**
1. **Tamanho do documento do aluno.** O estado inteiro do aluno vai para **um documento** do Firestore, que tem limite de 1 MB. O app já mede isso (`arqTamanhoDoc` / `DOC_LIMITE` e o "% usado" no Perfil). Com anos de histórico de séries, quem treina muito chega no limite e **para de sincronizar**. Esse é o maior risco técnico de longo prazo. A solução é mover o histórico antigo para subcoleções por mês, com migração cuidadosa e sem apagar nada. Eu faria isso **antes** da IA, porque a IA vai querer ler esse histórico.
2. **Camadas de "embrulho".** Funções como `runBuildingScreen` e `closeSetLog` passam por 3 a 5 camadas de versões diferentes. Funciona e está testado, mas cada mudança nova fica mais delicada. A saída não é reescrever. É, a cada etapa, **consolidar** as camadas da função que for mexida.
3. **O Meta Assistente hoje é 100% regras escritas à mão** (frases e condições em JavaScript), sem IA. Ele é útil e honesto: não inventa dados. Mas ele não "entende" frases livres. As personalidades mudam pouco porque trocam poucas palavras de frases prontas.
4. **Regras do Firestore fora do pacote.** Cada versão que mexe com segurança depende de você colar o bloco à mão. Vale manter o `firestore.rules` completo no repositório privado.
5. **Testes só no simulador.** Os testes automatizados cobrem muito, mas o Firebase de verdade e os celulares ficam com você. Um roteiro curto de 10 minutos por versão já pega a maioria dos problemas.

## 4. Meta Assistente "cérebro": como fazer de verdade sem quebrar o bolso

A Etapa 6 do prompt está certa em um ponto importante: **não dá para fingir inteligência com frases prontas.** Para entender "não estou me adaptando ao treino" e conversar sobre isso, precisa de um modelo de linguagem. O caminho que eu recomendo:

- **Servidor intermediário pequeno.** A opção mais barata e simples é um **Cloudflare Worker**, que tem plano gratuito generoso. A alternativa é o Firebase Blaze com Functions e alerta de orçamento.
  - O app manda a mensagem e o token de login do Firebase.
  - O Worker **confere o token** (só o próprio aluno, com os dados que o app mandou) e chama a API do modelo **com a chave guardada no servidor**.
  - O Worker controla a **cota por aluno** (por exemplo, X mensagens por dia no Premium).
- **Custo:** a API de IA é paga por uso, e isso é inevitável. Um modelo pequeno e rápido custa frações de centavo por conversa curta. Com cota diária por aluno, o gasto fica previsível. Eu deixaria a IA como **recurso Premium**, porque é o que paga o custo.
- **Contexto sem expor tudo:** o app monta um **resumo** do aluno: últimas semanas de treino, frequência, cargas principais, sono, objetivo e personalidade. Não manda o histórico bruto. É mais barato e mais privado.
- **Mudanças no treino com autorização:** a IA **não grava nada**. Ela devolve uma **proposta estruturada** (tirar, trocar ou reordenar exercícios, mudar séries). O **app** mostra o "antes e depois", pede a autorização e aplica com a tela de montagem normal, guardando o plano anterior para desfazer. A segurança fica no app e nas regras, não no modelo.
- **Sem IA ou sem internet:** o assistente de regras de hoje continua funcionando como reserva.

**Ordem que eu sugiro para as etapas do Meta Assistente:**
- **Etapa 2** (personalidades de verdade e cumprimentos uma vez por período): dá para fazer **agora, sem servidor**. Hoje o tom muda poucas palavras. Eu reescreveria as respostas por personalidade, com a estrutura da resposta mudando: a direta é curta e com ação, a técnica explica o porquê com números. Os cumprimentos ficam com memória do período por conta.
- **Etapa 3** (proatividade com controle): também dá **sem servidor**. Detectar "não treinou ontem" e "frequência caiu" usa dados que o app já tem. A conversa pergunta antes de presumir. Os controles de frequência e assuntos ficam no Perfil. É regra transparente, não "falsa IA": o app só puxa o assunto, e a conversa livre fica para a IA.
- **Etapas 4, 5 e 6:** precisam do servidor e da decisão de custo. Antes de começar, eu preciso que você escolha entre Cloudflare Worker e Firebase Blaze, e se a IA vai ser só Premium.

## 5. Melhorias por área (o que eu faria, com sinceridade)

**Musculação (a área principal):**
- Já feito na RC 20: próximo grupo sozinho, ordem pessoal, tempo com pausa.
- **Sugestão de carga na hora de registrar:** já existe a progressão de cargas. O próximo passo é mostrar na janela de registro "hoje tente 34 kg × 8", com base no último registro e no esforço. É o recurso que mais faz a pessoa evoluir.
- **Bi-set e tri-set** (dois exercícios alternados): é muito pedido em academia e hoje cada exercício é isolado.
- Séries de aquecimento sugeridas para o primeiro exercício composto.

**Corrida, caminhada e bicicleta:**
- **GPS ao vivo no PWA não é confiável** com a tela bloqueada. O sistema do celular para o navegador, e por isso o caminho certo é importar (FIT já existe) ou integrar (Strava, Health Connect).
- A melhoria que eu faria é o **resumo semanal combinado** de musculação e corrida, com a carga total da semana. É a base para o "cérebro".

**Sono, alimentação e recuperação:** criar um **"índice de prontidão" do dia**, com regras transparentes e explicadas na tela:
- sono das últimas noites;
- esforço dos últimos treinos;
- dias seguidos treinando.

O índice aparece no Início ("Hoje: dia bom para carga" ou "Hoje: pegue mais leve") e alimenta o Meta Assistente depois. É o que conecta os módulos sem precisar de IA.

**Tela inicial:**
- está completa, talvez demais;
- eu deixaria o padrão para quem é novo mais enxuto, com treino de hoje, prontidão e progresso da semana, e o resto em "Personalizar".

**Painel do administrador:**
- falta uma visão de **quem está sumindo**: aluno ativo que parou há 7 ou mais dias, com atalho para mandar recado;
- para quem trabalha com alunos, é o recurso mais útil.

**Login:**
- o que existe (e-mail com verificação, formas de entrar, contas do treinador) está bom;
- eu não mexeria agora.

**Básico e Premium:** a regra que eu seguiria:
- **o essencial do treino é sempre grátis**: registrar, plano, histórico, ordem e tempo. Quem não consegue treinar com o app grátis não vira Premium, desinstala;
- **Premium** fica com: Meta Assistente com IA (porque tem custo), análises avançadas e prontidão detalhada, PDFs, temas extras e o que já é Premium hoje.

**O que eu NÃO faria agora:**
- mapa muscular 3D: peso, licença do modelo e celulares fracos;
- comandos de voz: pouco uso na academia barulhenta e reconhecimento ruim no PWA;
- relógios: depende de app nativo;
- reescrever o app.

## 6. Roteiro proposto (uma etapa por vez, com ZIP e testes em cada uma)

| Versão | O quê | Precisa de |
|---|---|---|
| **RC 20 · E1** ✅ | Próximo grupo sozinho, ordem pessoal, tempo com pausa, correção da Metamorfose | — |
| RC 20 · E2 | Meta Assistente: personalidades de verdade e cumprimento uma vez por período | — |
| RC 20 · E3 | Meta Assistente proativo com controle do aluno (ontem sem treino, frequência caiu, evolução), sem presumir | — |
| RC 20 · E4 | Sugestão de carga na janela de registro e índice de prontidão no Início | — |
| RC 21 · E1 | Histórico em partes (o limite de 1 MB), com migração segura e reversível | seu OK para mexer em estrutura de dados |
| RC 21 · E2+ | Meta Assistente com IA real (conversa, proposta com antes e depois, aplicar e desfazer) | escolha do servidor (Cloudflare ou Blaze), orçamento, se é Premium |

## 7. Decisões que dependem de você
1. **GitHub:** separar em público (site) e privado (fonte, testes e documentos)?
2. **IA real:** Cloudflare Worker (grátis no servidor) ou Firebase Blaze? Só Premium? Qual limite de mensagens por dia?
3. **Ordem:** seguir para a E2 (personalidades e cumprimentos) ou antecipar a E4 (sugestão de carga e prontidão)?
