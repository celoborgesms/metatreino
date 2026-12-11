# MetaTreino 2027 RC 30.1 — auditoria final de encerramento

**Resultado:** a auditoria achou **4 defeitos reais e reproduzíveis** (nenhum crítico) e corrigiu os quatro. A versão corrigida é a **RC 30.1** (só correções, nenhuma função nova). Ela é a **candidata a testes reais no Android**.
O número mudou de 30 para 30.1 por um motivo técnico: o app instalado no celular só baixa os arquivos novos quando a versão muda. Com o mesmo número, quem já tem a RC 30 instalada não receberia as correções.

**O que foi testado e onde.** Tudo rodou em navegador simulado (Chrome sem tela), com o Firebase simulado e com o modelo das regras em JavaScript. **Não rodou:**
- emulador oficial do Firestore — o download continua bloqueado no ambiente de preparação;
- Firebase real;
- celular Android.

Nenhum resultado aqui deve ser lido como teste físico.

Regras do Firestore: o bloco da Comunidade foi corrigido depois de comparado com as suas regras publicadas (achado 11). Nada foi publicado. As suas regras atuais não têm um curinga que abra tudo: terminam com `match /{documento=**} … if false`, então hoje as coleções da Comunidade estão fechadas.

---

## 1. Achados

| # | Gravidade | Área | Achado | Situação |
|---|---|---|---|---|
| 1 | **Médio** | Relatório em PDF | Todas as datas do relatório saíam **"[object Object]"**: o período no cabeçalho, os rótulos dos gráficos, a tabela de recordes, as provas, as conquistas e as sessões. A causa: duas funções diferentes chamadas `_dataBR`. A segunda (fuso das animações sazonais) substituía a primeira (datas do PDF) em todo o app. O defeito já existia antes da RC 29 (as duas estão na parte herdada da RC 28.1) | **Corrigido**: a do PDF agora se chama `_pdfDataBR` |
| 2 | **Médio** | Meta Assistente | O cartão do Início e a conversa de evolução do plano diziam **"Pronto para o nível Novato?"** em vez de "Intermediário", "Avançado" etc. A causa: a RC 29.1 criou `evoNomeNivel(n)` (títulos do XP) com o mesmo nome da função dos níveis do plano, `evoNomeNivel(m, n)`. Aceitar a oferta já mudava para o nível certo; só o texto estava errado | **Corrigido**: a função do XP agora se chama `evoTituloNivel` |
| 3 | **Baixo** | XP | Um registro manual **complementado** pelo arquivo do relógio guarda o horário manual (o fim do treino). A RC 30 usava esse horário como **início** e empurrava o treino para frente. Resultado: uma segunda corrida de verdade no mesmo dia podia ser juntada à primeira e render +7 de XP em vez de ~+50 (reproduzido) | **Corrigido**: o início vem do arquivo (`imp.inicio`) |
| 4 | **Baixo** | Comunidade (sair / excluir conta) | Ao sair da comunidade, só eram retiradas as curtidas das **30 publicações mais recentes** que a pessoa lia. Curtidas em publicações mais antigas ficavam (reproduzido com 40 publicações) | **Corrigido**: busca em páginas, como o resto da Comunidade |
| 5 | Falso positivo | Código | `openExercise`, `openMedals`, `renderLibrary` aparecem no `app.js` e no `app-plus.js` | É a substituição planejada (o `app-plus.js` estende o `app.js`), coberta pelas baterias antigas |
| 6 | Falso positivo | XP / importação | Uma importação rendeu ~+400 de XP no teste | Efeito da semente de teste: ela começa sem conquistas nem medalhas do mês, e a primeira conferência libera todas de uma vez. A importação em si gera exatamente **1 treino** (40–60 XP) — teste I3 |
| 7 | Falso positivo | Comunidade × Firebase real | Paginação com cursor e ordem do feed | Os cursores são documentos (aceitos pelo SDK real sem `orderBy`). Os ids das publicações já vêm em ordem do mais novo para o mais velho. Não há `orderBy`, então não falta índice para ordenar |
| 8 | Pendente (Baixo) | Comunidade | Curtida em publicação **pública** de alguém que a pessoa **não seguia** (vista pela vitrine) não é retirada ao sair da comunidade: não há como encontrá-la sem um índice novo | Não corrigido (precisaria de função nova). Efeito: um contador de curtidas 1 acima; nenhum dado exposto |
| 9 | Pendente | Comunidade | Comentários feitos antes da RC 30 não têm índice e não saem na limpeza | Já registrado na RC 30; só existe se a Comunidade foi ligada com a RC 29.2 |
| 11 | **Alto** (regras) | Comunidade × suas regras reais | Comparando com as regras publicadas (2027.1 Beta 49): o bloco da RC 30 só liberava a Comunidade para quem tem documento em `usuariosAutorizados`. Nesse projeto, **sem documento = plano Gratuito**, então a Comunidade ficaria fechada para o plano grátis (contra a decisão "comunidade básica grátis"). O bloco também não exigia e-mail verificado | **Corrigido** em `firestore.rules.social-rc30`: e-mail verificado (ou conta interna), qualquer plano, menos conta excluída ou suspensa (`bloqueado`). Novo arquivo inteiro: `firestore-regras-completas-rc30.1.rules` |
| 10 | Correção do relatório da RC 30 | Documentação | O relatório da RC 30 dizia que sair da comunidade apaga "curtidas" sem ressalva | Valeu só para as 30 mais recentes (achado 4) e não para o caso do achado 8 |

Nenhum achado **crítico**: não houve perda de dados, exposição de dados nem falha de login reproduzida.

## 2. O que foi auditado e como
| Área | Como | Resultado |
|---|---|---|
| Código: funções, referências, conflitos | Varredura de todas as declarações de topo do `app.js` e do `app-plus.js` (repetidas na mesma página ou entre arquivos); varredura dos botões (1.364 ações, 203 funções chamadas) | Achados 1 e 2; 0 funções faltando; nenhum `const`/`let` repetido entre arquivos |
| Persistência e sincronização | Leitura de `saveData`/`syncToCloud`/`loadData`/`doLogout` + teste novo `rc301-sessao.py` | Cópia local separada por conta; sair recarrega a página; nada de uma conta vai para outra |
| Login, saída, troca de conta, reinstalação | `rc301-sessao.py` (10 verificações): A sai → B entra → A volta → aparelho apagado | Sem vazamento; A volta inteira (histórico, XP, conquistas, Comunidade) |
| Exclusão de conta | Bateria `rc27-exclusao` (40) + Comunidade (`rc30` N5, N9b) | Achado 4 |
| Comunidade × Firebase real | Revisão de todas as consultas (cursores, `orderBy`, limites, consultas que as regras precisam provar) | Achado 7 (falso positivo); itens na seção 5 |
| XP, níveis, conquistas | Baterias `rc29`, `rc291`, `rc292`, `rc30` grupo X + importação real | Achado 3 |
| Importação GPX/FIT/TCX | Teste novo `rc301-importacao.py`: GPX real gerado e importado **pela tela** | 12/12. As amostras FIT das baterias antigas `rc2`/`beta55` não estão no projeto, por isso essas duas não rodam (estão fora da regressão desde antes) |
| Compartilhamento e percurso | `rc301-importacao` I7–I8 + `rc30` grupo R | OK |
| Configurações, navegação, telas pequenas | `rc28-visual`, `navegador`, `rc30` grupo V | OK |

## 3. Comparação com a RC 30 original
| Arquivo | Mudança |
|---|---|
| `fonte/app-plus/01-94-legado-extraido-rc28.1.js` | `_dataBR` do PDF → `_pdfDataBR` (a declaração e as 11 chamadas do relatório em PDF) |
| `fonte/app-plus/99998-rc291-evolucao.js` | `evoNomeNivel(n)` → `evoTituloNivel(n)` (3 usos + exportação); início do intervalo do treino importado = `imp.inicio` |
| `fonte/app-plus/99999-rc292-c-social.js` | Retirada das curtidas ao sair: em páginas de 30 |
| `app.js`, `index.html`, `service-worker.js` | Só a versão: `2027-rc.30.1` |
| `app-plus.js` | Remontado das partes (`fonte/montar.py --versao 30.1`) |
| Testes | Novos: `rc301-nomes.py`, `rc301-sessao.py`, `rc301-importacao.py`; `rc30.py` ganhou N9b; `rc291.py`/`rc292.py` chamam `evoTituloNivel` (nome novo) |
| Regras do Firestore, telas, temas, assistente, previsão de peso, progressão de carga | **Sem mudança** |

## 4. Baterias (navegador simulado)
Ver `RESULTADOS-TESTES-RC30.1.txt`.

## 5. O que ainda depende de Firebase real ou do emulador
1. **Regras da Comunidade no emulador oficial** (`COMUNIDADE-ATIVACAO.md`, passo 1), incluindo a conferência das suas regras atuais. Isso nunca rodou.
2. Consultas `autor == X` + `leitores contém Y` (perfil privado, bloquear, deixar de seguir). Pela documentação do Firestore, elas são atendidas com os índices simples. Se o Firebase pedir um índice composto, o erro aparece com um link para criá-lo: anote a tela e me mande.
3. Publicar ou comentar **sem internet**: o comportamento depende da fila do Firestore real (pode ficar "publicando…" até a internet voltar).
4. O limite de 1 publicação por minuto usando o relógio do servidor (o simulado usa o relógio do navegador).
5. Uso diário de leituras e gravações no plano grátis (Console › Firestore › Uso).

## 6. O que ainda depende de Android real
Use o `ROTEIRO-DE-TESTES.md`, seções RC 30 (K1–K12) e RC 30.1 (L1–L5), com 3 contas da família em 2 celulares. Pontos que só o celular mostra:
- instalação/atualização do app (aparecer "2027-rc.30.1");
- importação de arquivo real do relógio (FIT da Garmin/Coros/Amazfit);
- salvar e compartilhar o cartão de imagem pelo menu do Android;
- botão voltar do Android nas telas de Perfil/Configurações/Comunidade;
- vibração e tela ligada no treino;
- abrir o PDF gerado;
- dois celulares na mesma conta.

## 7. Como voltar atrás (rollback)
Os ZIPs anteriores estão intactos: `MetaTreino-2027-RC30.zip`, `MetaTreino-2027-RC29.2.zip`, `MetaTreino-2027-RC29.1.zip`, `MetaTreino-2027-RC29.zip`.
1. **Voltar para a RC 30** (recomendado se a 30.1 der problema): publique os arquivos da raiz do `MetaTreino-2027-RC30.zip` no mesmo lugar onde publica o app. A versão muda de `2027-rc.30.1` para `2027-rc.30`, e os celulares atualizam sozinhos na próxima abertura. Regras: nada a fazer (são as mesmas). Dados: nada a fazer (a 30.1 não muda o formato dos dados).
2. **Voltar para a RC 29.2 ou anterior:**
   - se a Comunidade **não** foi ligada, basta publicar os arquivos do ZIP escolhido;
   - se o bloco `firestore.rules.social-rc30` **já foi publicado**, a Comunidade da RC 29.2 fica em parte sem funcionar (ela usa consultas que as regras novas recusam: busca por prefixo e publicações públicas por lista). Isso é seguro, só não funciona. Para desligar de vez, apague o bloco da Comunidade no Console. **Nunca** volte a publicar `firestore.rules.social-rc292`.
3. O XP é calculado do histórico, sem saldo guardado. Voltar de versão só muda a conta, não apaga nada.
