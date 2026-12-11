# MetaTreino 2027 RC 30 — auditoria final (segurança da Comunidade, abuso, XP legítimo, percurso) 

Base: RC 29.2 (o ZIP da RC 29.2, da RC 29.1 e da RC 29 ficam intactos para voltar atrás).
Partes mudadas: `99998-rc291-evolucao.js` (XP), `99999-rc292-c-social.js` (Comunidade). Parte nova: `99999-rc30-d-cartao-visual.js`.
`app.js`, `index.html`, `service-worker.js`: só a versão (2027-rc.30).
Regras: bloco novo `firestore.rules.social-rc30`, que **substitui** o `firestore.rules.social-rc292` (que nunca deve ser publicado). As regras atuais (cupons, exclusão, `usuarios/`) não mudam.

**O que é verdade sobre os testes desta versão.** Tudo rodou em navegador simulado (Chrome sem tela) com Firebase simulado e um MODELO das regras em JavaScript. **O emulador oficial do Firestore NÃO rodou**: o ambiente de preparação não consegue baixar o emulador (o download vem de `storage.googleapis.com`, bloqueado lá — tentado de novo nesta versão, recusado). Por isso **as regras não estão validadas**: o modelo só mostra que o app nunca depende de uma permissão que as regras não dão. O teste do emulador está pronto (`testes/rc30-regras-social.emulador.test.js`) e o passo a passo está em `COMUNIDADE-ATIVACAO.md`. Nada foi testado em celular Android nem no Firebase real.

---

## 1. Segurança da Comunidade

### 1.1 O problema confirmado (RC 29.2)
Nas regras da RC 29.2, a **consulta** de publicações aceitava `where('autor','==',X).where('publico','==',true)` sem olhar o bloqueio — regra de lista não consegue abrir cada documento para conferir quem foi bloqueado. Resultado: quem foi bloqueado por um perfil público continuava lendo as publicações dele montando a consulta à mão (fora do app). O app escondia; o servidor não.
Também: a lista de perfis (`perfis`) podia ser varrida por prefixo, e o bloqueio era feito em várias gravações separadas (se a internet caísse no meio, o bloqueado podia continuar como leitor).

### 1.2 A correção (menor mudança que fecha o caso, mantendo perfil público e privado)
| Antes (RC 29.2) | Agora (RC 30) |
|---|---|
| Qualquer conta autorizada listava publicações públicas de qualquer autor | **Ninguém lista publicações dos outros.** Lista só: as próprias (`autor == eu`) ou as que me incluem em `leitores`, com no máximo 30 por consulta |
| Perfil público mostrava as publicações por consulta | O perfil público tem uma **vitrine** (`perfis/{uid}/vitrine/ids`, até 30 ids). A regra da vitrine e a de **abrir** cada publicação (`get`) conferem o bloqueio |
| Busca por prefixo varria a lista de perfis | **Perfis não são listáveis.** Busca pelo **@ exato** (`nomesUsuario/{@}` → abre o perfil). Quem te bloqueou não abre |
| Bloqueio em várias gravações | **Um lote só**: grava o bloqueio, tira o bloqueado dos leitores (até 450 publicações; o resto em seguida, em páginas), apaga as duas relações de seguir |
| Entrar como leitor exigia ser seguidor aceito | Exige também **não estar bloqueado** |

Com isso, um bloqueado não tem consulta nenhuma que devolva publicações de quem o bloqueou: lista → só as próprias ou as que o incluem (e o bloqueio o tirou de lá); vitrine e `get` → negados pelo bloqueio; comentários → exigem poder ler a publicação.

Perfil público continua: quem não foi bloqueado vê as 30 publicações públicas mais recentes pela vitrine, e ao seguir um perfil público passa a receber as próximas no feed.

### 1.3 Sem o bloco, a Comunidade fica fechada?
No Firestore, tudo que nenhuma regra libera é negado. Os blocos que estão no projeto (`cupons-rc19`, `exclusao-rc27`, `social-rc30`) só falam dos próprios caminhos. **Mas o arquivo completo de regras publicado no seu Console não está no projeto**, então não dá para provar daqui que não existe nele um curinga do tipo `match /{document=**} { allow read, write: if <conta autorizada> }`. Se existir, `perfis`, `posts`, `nomesUsuario` e `limites` ficariam abertos para qualquer conta autorizada **mesmo sem** o bloco novo, e o curinga também passaria por cima de toda regra deste bloco (no Firestore, basta UMA regra liberar).
O teste do emulador confere isso de verdade: com `MT_REGRAS_ATUAIS=regras-atuais.rules`, ele roda (a) as suas regras sem o bloco — nenhuma coleção nova pode abrir — e (b) as suas regras com o bloco. Passo 1 do `COMUNIDADE-ATIVACAO.md`.

### 1.4 Nenhuma permissão genérica
Cada caminho novo tem regra própria; não há `{document=**}` no bloco. Toda regra exige conta autorizada (`usuariosAutorizados` ou `admins`). O documento privado de cada aluno (`usuarios/{uid}`) não é tocado pelo bloco.

## 2. Proteção contra abuso
| Abuso | Proteção no SERVIDOR (regras) | No app |
|---|---|---|
| Publicar sem parar | `limites/{uid}.post` tem que ser o horário do servidor (`request.time`) e ser gravado no mesmo lote da publicação; recusa se a anterior foi há menos de 60 s. Horário forjado é recusado | aviso "Espere um minuto…" |
| Comentar sem parar | igual, campo `com`, 5 s | espera de 5 s e aviso |
| Curtir repetido | a regra só aceita acrescentar o PRÓPRIO id uma vez (ou tirar); curtir 3× = 1 curtida | — |
| Consultas abusivas | toda lista tem tamanho máximo (publicações 30, comentários 100, seguidores/seguindo/bloqueados 500, vitrine 5); consultas sem limite são recusadas | feed em páginas de 15 |
| Ler dados de outros | `usuarios/` sem mudança; listas de seguidores/seguindo/bloqueados só do dono; `limites` e `meusComentarios` só do dono; perfis não listáveis | — |
| @ abusivo | regra recusa @ reservados (admin, metatreino, suporte, oficial, moderador, root, sistema, staff, equipe…) e mal formados (ponto no começo/fim, ".."); 3–20 caracteres `a-z 0-9 _ .` | mesma lista, e acentos/maiúsculas viram minúsculas sem acento |
| Gasto de leituras/gravações | listas por conta guardadas 2 min; feed paginado; percurso com no máximo 150 pontos | — |

**O que as regras NÃO conseguem limitar** (sem servidor pago): o número de **leituras** (uma conta autorizada mal-intencionada pode repetir consultas permitidas) e o liga/desliga de curtida (cada troca é uma gravação válida). Mitigação real hoje: só contas da lista `usuariosAutorizados` entram (família). Se um dia abrir para o público: ligar o **App Check** (Play Integrity, sem custo no plano grátis — conferir no Console) e acompanhar o uso diário no Console.

## 3. XP de treinos legítimos (sem perder o anti-trapaça)
A RC 29.2 juntava TUDO da mesma modalidade no mesmo dia num treino só: duas corridas de verdade (manhã e noite) davam o XP de uma. Agora cada registro vira um intervalo de tempo; registros a menos de **90 min** um do outro são o mesmo treino; mais longe, são treinos separados — o segundo precisa ser completo (musculação 20+ min ou 8+ séries; cardio 15+ min) e há no máximo 2 por modalidade no dia.

| Cenário (testado em `testes/rc30.py`, grupo X) | Resultado |
|---|---|
| Musculação + corrida no mesmo dia | as duas contam |
| Duas corridas de verdade (7 h e 19 h) | contam como duas |
| Duas corridas IDÊNTICAS (5 km em 30 min) manhã e noite | contam como duas (antes a "assinatura de duplicata" era por dia e apagava a segunda; agora é por meia hora) |
| Dois treinos de musculação separados (7 h e 19 h) | contam como dois |
| Treino interrompido e retomado (50 min de pausa) | um treino |
| Corrida dividida em 6 pedaços de 5 min | não rende mais que uma corrida |
| Mesma corrida registrada à mão e importada do relógio | conta uma vez (e a distância não dobra: registros sobrepostos valem a maior distância) |
| Registros sobrepostos somando horas impossíveis | a duração é a do tempo realmente coberto (união dos intervalos); registro acima de 10 h é ignorado |
| Segunda atividade curta no dia | soma ao primeiro treino, não vira outro |

Valores de XP, níveis, títulos e conquistas não mudaram (as suítes da RC 29.1 e 29.2 passaram inteiras).

## 4. Auditoria complementar
1. **@ único** — reservado no `nomesUsuario` (criar recusa se já existe). Trocar o @ libera o antigo e reserva o novo (teste N3). Normalização: minúsculas, sem acento, só `a-z 0-9 _ .`. Abusivos: lista de reservados (app e regra). Palavrões não são filtrados (a lista seria grande e incerta) — o bloqueio e a remoção de seguidor resolvem.
2. **Excluir conta / sair da comunidade** — **problema encontrado e corrigido:** os comentários feitos em publicações de OUTRAS pessoas e as curtidas ficavam para trás. Agora cada comentário grava um índice (`perfis/{uid}/meusComentarios`) e a saída apaga comentários, curtidas, publicações, vitrine, limites, @, perfil e relações (teste N5). Quem seguia a pessoa que saiu tem o "seguindo" limpo ao abrir Pessoas (N6). Limite: comentários feitos ANTES da RC 30 não têm índice (só existem se a Comunidade foi ligada com a RC 29.2).
3. **Dois aparelhos na mesma conta** — os dados da Comunidade moram no servidor; cada aparelho lê de lá. **Problema corrigido:** a lista de seguidores/seguindo ficava 2 min em memória e, ao trocar de conta no mesmo aparelho, mostrava a da conta anterior (N4). Agora a memória é por conta.
4. **Sair, entrar, reinstalar** — perfil, @, seguidores e publicações ficam na nuvem; nada da Comunidade depende do aparelho (só a preferência de corte do cartão, que é do aparelho).
5. **Paginação do feed** — **problema corrigido:** o feed lia tudo de uma vez. Agora 15 por página + "Carregar mais" (N7, N8).
6. **Primeiro uso** — texto do feed vazio reescrito (o que fazer e o que é compartilhado); a busca diz que é pelo @ exato.
7. **Estados vazios** — Comunidade antes de criar o perfil (explica o que vai e o que não vai), feed vazio, "Seguindo · 0" e "Seguidores · 0": todos com texto, conferidos com uma conta nova no navegador simulado. Conquistas com zero não foi conferido (a conta de teste sempre tem histórico).
8. **Tela pequena** — ver seção 5.

## 5. Auditoria visual (360/375/390 px; temas Natal, Claro, Areia, AMOLED)
Antes/depois: `previa-rc30-antes-depois-config.png`, `previa-rc30-antes-depois-comunidade.png`, `previa-rc30-cartao-modalidade.png`.
Problemas encontrados e corrigidos:
- **Configurações com linhas de estilos misturados**: umas na cor de destaque, outras neutras, botões antigos com outro tamanho; vários ícones eram emoji que apareciam como **círculo vazio** em alguns aparelhos (📨, 🚫, 💬, 📈, PDF). Agora: ícones de linha no mesmo traço dos outros, mesma cor/tamanho/peso de texto em todas as linhas (teste V360/V375/V390). A única linha menor e apagada é "Encerrar plano" — ação destrutiva secundária, de propósito.
- **Cartão da modalidade** (Configurações › Treino e plano) a 360 e 375 px: o nome "Musculação" passava **por baixo** do botão "→ Corrida" (não havia rolagem lateral, mas o texto ficava encoberto). Agora o botão desce para a linha de baixo quando não cabe.
Conferido e sem problema: engrenagem e balão do assistente (o balão some nas Configurações e Comunidade), Perfil, Comunidade, Início, Treinos, Progresso, Desafios nos 4 temas; contraste (varredura automática: 0 textos com contraste baixo); nenhuma animação nova. Preservados: montanha e bandeira com o M, azul do Meta Assistente, Metamorfose, temas sazonais.
Falsos alarmes descartados: o modal de compartilhar "transparente" era captura no meio da animação de abertura; o botão flutuante "em Treinos" era leitura errada da folha montada.

## 6. Compartilhamento visual de treinos e percursos
**O que já existia (e foi reaproveitado):** o cartão de imagem gerado no aparelho (Canvas) em "Compartilhar treino" — identidade MetaTreino, formatos e estilos, distância, tempo, ritmo/velocidade, data, adaptado por modalidade; desenha o percurso dos arquivos GPX/FIT/TCX importados; foto opcional da galeria (fica só no aparelho); salvar e compartilhar.
**Novo:**
- Cartão: "Esconder início e fim do percurso" — não esconder / 200 m (padrão) / 500 m. Corta o traçado antes de desenhar.
- Comunidade: opção **desmarcada por padrão** "Incluir o desenho do percurso" (só aparece para atividade com GPS), com corte de 300 m / 600 m / 1 km. Vai só um **desenho** (números de 0 a 1000, no máximo 150 pontos) — **nenhuma latitude/longitude sai do aparelho**. No feed aparece o traçado com o aviso "início e fim cortados".
- GPS nunca é compartilhado sem a pessoa marcar.

**Mapas grátis (estudo; NÃO implementado):** o servidor de mapas do OpenStreetMap (`tile.openstreetmap.org`) é grátis mas tem política de uso que proíbe uso pesado e download para uso offline, e exige o crédito "© OpenStreetMap contributors". Além disso, **cada pedaço de mapa baixado diz a um servidor de terceiros a região onde a pessoa treinou** (e, sem corte, onde mora) — contra a regra de privacidade desta versão. Alternativa sem API comercial para o futuro: gerar um arquivo de mapa só da região (formato PMTiles, dados OpenStreetMap) e servir pela própria hospedagem do Firebase; exige estudar tamanho e a cota grátis da hospedagem antes. Por isso o cartão continua com o "mapa ilustrativo" e o traçado; sem internet, o traçado aparece sem fundo.
**Fotos na nuvem:** o Firebase Storage passou a exigir o plano Blaze; fotos no Firestore estão proibidas pela sua regra. Fotos ficam só no aparelho, no cartão.

## 7. Estudo: o que pode ser Premium (só recomendação — nada mudou)
Fica **grátis** (não colocar atrás do Premium): perfil, seguir, aprovar, bloquear, publicar, curtir, comentar, feed, cartão de imagem básico, corte de início/fim (privacidade nunca é paga).
Candidatos a **Premium** sem prejudicar a comunidade: estilos/formatos extras do cartão (já existem estilos Premium no cartão legado); comparação de percursos (mesmo trajeto ao longo do tempo); estatísticas da Comunidade (evolução das curtidas, desafios entre amigos com ranking); exportar o histórico da Comunidade. Nenhum deles foi implementado.

## 8. Limites que ficam
- Regras sem validação no emulador (seção 0). **Não publique** sem rodar o passo 1 do `COMUNIDADE-ATIVACAO.md`.
- Leituras repetidas e liga/desliga de curtida não têm limite no servidor (seção 2).
- Perfil público mostra a quem não segue só as 30 publicações públicas mais recentes.
- Comentários anteriores à RC 30 não entram na limpeza automática (seção 4.2).
- Nada testado em Android real: use `ROTEIRO-DE-TESTES.md`, seção RC 30 (K1–K12).
