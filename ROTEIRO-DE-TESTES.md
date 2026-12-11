# Roteiro de testes em aparelho real — MetaTreino Beta 42

Leva uns 50 minutos. Anote **modelo do celular, sistema (Android/iOS) e navegador**, e mande print de tudo o que parecer estranho. Na RC 19, as regras do Firestore ganham um bloco novo (cupons promocionais): veja a seção RC 19.

## 0000000000000000. 2027 RC 30.5 — página de apresentação (no celular)
Abrir **metatreino.app/conheca** no Chrome do Android e no Safari do iPhone (se tiver). Testar também com o app JÁ instalado.
- P1. [ ] A página abre (não abre o app no lugar). Rodapé do app (Configurações › Ajuda e sobre): **MetaTreino 2027-rc.30.5**.
- P2. [ ] Nada sai para os lados ao rolar; o menu ☰ abre, fecha e leva até cada parte.
- P3. [ ] As fontes aparecem iguais às do app (no ambiente de preparação o Google Fonts estava bloqueado).
- P4. [ ] Galeria "Veja por dentro": tocar em cada aba troca a tela.
- P5. [ ] "Quero assinar": abre o WhatsApp do Painel Admin (Contato) com a mensagem do plano; sem WhatsApp no painel, abre o e-mail.
- P6. [ ] Rodapé mostra o mesmo contato do Painel Admin.
- P7. [ ] "Experimentar grátis", "Criar conta" e "Já tenho conta" abrem o app.
- P8. [ ] Android: o botão "INSTALAR NESTE APARELHO" aparece (só em navegadores que oferecem) e instala o app; já instalado, não aparece.
- P9. [ ] Mandar o link metatreino.app/conheca no WhatsApp: aparece a imagem de compartilhamento com título e descrição (o WhatsApp guarda a prévia; se não aparecer de primeira, testar com `?v=1` no fim).
- P10. [ ] Mudar um preço em `conheca/config.js`, publicar e recarregar a página: o preço novo aparece sem atualizar o app.

## 000000000000000. 2027 RC 30.4 — fotos (versão definitiva, no celular)
Antes: publicar `firestore-regras-completas-rc30.4.rules`. Os itens N1–N7 da RC 30.3 continuam valendo, com **48 horas** no lugar de 7 dias.
- O1. [ ] Rodapé (Configurações › Ajuda e sobre): **MetaTreino 2027-rc.30.4**.
- O2. [ ] Foto tirada com a câmera e foto da galeria: no feed e ampliada, ficam nítidas (texto de placa, rosto, paisagem); foto em pé não fica deitada.
- O3. [ ] Publicar COM foto funciona (se der "sem permissão" só com foto, anotar: é o ponto 1 dos riscos do relatório).
- O4. [ ] Ampliar mostra "A foto some em 48 horas" (ou menos).
- O5. [ ] Depois de 48 h: a foto some do feed em todos os celulares; a publicação continua.
- O6. [ ] Conta que publicou e não abriu mais o app: depois de 48 h, ao outra pessoa abrir a Comunidade, a foto sai do Firestore (Console › Firestore › Dados › `fotos`).
- O7. [ ] iPhone (se alguém da família tiver): publicar e ver foto.

## 00000000000000. 2027 RC 30.3 — fotos na Comunidade (no celular)
Antes: publicar `firestore-regras-completas-rc30.3.rules` (COMUNIDADE-ATIVACAO.md).
- N1. [ ] Compartilhar uma atividade › "Adicionar uma foto" › escolher da galeria e também tirar com a câmera: aparece a prévia; a lixeira tira a foto.
- N2. [ ] Publicar com foto: aparece no feed de quem segue; tocar amplia e diz "some em 7 dias". Foto de pé (retrato) não fica deitada.
- N3. [ ] Abrir o feed de novo (inclusive sem internet): a foto já vista continua aparecendo.
- N4. [ ] Publicar 5 fotos no mesmo dia (1 por minuto): a 6ª avisa o limite; sem foto continua publicando.
- N5. [ ] Configurações › Privacidade e comunidade › "Foto do perfil na comunidade": ligar → a foto aparece no lugar das iniciais no celular de quem segue (pode levar até 1 dia para quem já tinha aberto a comunidade); desligar → volta às iniciais.
- N6. [ ] Conta bloqueada não vê a foto do perfil nem as fotos das publicações.
- N7. [ ] Interruptor: criar `config/comunidade` com `fotos:false` no Console → reabrir o app: some o botão de foto e fotos novas não carregam. Voltar para `true`.
- N8. [ ] Depois de 7 dias: a foto some do feed e a publicação continua.

## 0000000000000. 2027 RC 30.2 — Configurações em telas (no celular)
- M1. [ ] Rodapé (Configurações › Ajuda e sobre) mostra **MetaTreino 2027-rc.30.2**.
- M2. [ ] Engrenagem: aparece só a lista de categorias em blocos, sem nenhuma opção aberta embaixo.
- M3. [ ] Tocar em cada categoria abre só ela, com o nome no topo. Conferir que as opções de antes estão lá (tema, férias, dor, backup, sair da conta…).
- M4. [ ] Voltar do Android dentro de uma categoria volta para a lista; mais um voltar, para o Perfil; mais um, sai do Perfil como antes.
- M5. [ ] Abrir uma janela dentro de uma categoria (ex.: Tema) e apertar voltar: fecha a janela e continua na categoria.
- M6. [ ] Tema escuro (AMOLED) e um tema sazonal: os blocos aparecem separados do fundo e o texto é legível.

## 000000000000. 2027 RC 30.1 — correções da auditoria final (no celular)
- L1. [ ] Configurações › Ajuda e sobre: rodapé mostra **MetaTreino 2027-rc.30.1** (se aparecer rc.30, feche e abra o app de novo).
- L2. [ ] Configurações › Seus dados › Relatório em PDF (3 meses e 1 ano): o período no topo, as datas dos gráficos, dos recordes e das conquistas aparecem como datas (ex.: 09/12/26), nunca "[object Object]".
- L3. [ ] Quando o Meta Assistente oferecer subir o nível do plano: o cartão do Início diz o nível certo ("Pronto para o nível Intermediário?"), não "Novato".
- L4. [ ] Registrar uma corrida à mão, importar o arquivo do relógio da mesma corrida (escolher complementar) e registrar uma 2ª corrida 2 h depois: as duas aparecem no XP (Desafios › Conquistas › Evolução).
- L5. [ ] Conta de teste curte uma publicação antiga de quem segue e depois sai da comunidade: a curtida some.

## 00000000000. 2027 RC 30 — segurança da Comunidade, XP de dois treinos no dia e percurso (no celular)
Antes de tudo: seguir `COMUNIDADE-ATIVACAO.md` (rodar o emulador no computador e só então publicar `firestore.rules.social-rc30`). Use 3 contas da família (A, B, C) em 2 celulares; anote modelo e versão do Android.
- K1. [ ] Rodapé (Configurações › Ajuda e sobre) mostra **MetaTreino 2027-rc.30**. Configurações › Treino e plano: o nome "Musculação"/"Corrida" não fica por baixo do botão de trocar.
- K2. [ ] Configurações: todas as linhas com o mesmo tamanho e cor de texto e um ícone de linha (nenhum círculo vazio no lugar de emoji), no tema claro e no escuro.
- K3. [ ] Comunidade › Pessoas: buscar "bia" não acha "bia_souza"; buscar o @ exato acha. O campo explica isso.
- K4. [ ] B (público) bloqueia C. No celular de C: o perfil de B fica indisponível, a busca não acha B, o feed não traz nada de B.
- K5. [ ] Publicar duas vezes em menos de 1 minuto: aparece "Espere um minuto entre uma publicação e outra"; depois de 1 minuto, publica. Dois comentários seguidos em menos de 5 s: o segundo espera.
- K6. [ ] Feed com mais de 15 publicações: aparece "Carregar mais" e traz as próximas, sem repetir.
- K7. [ ] Mesmo usuário em 2 celulares: publicar no celular 1 e puxar o feed no celular 2 (a publicação aparece); trocar de conta no celular 2 e conferir que as listas (seguidores, seguindo) são da conta nova.
- K8. [ ] Sair e entrar de novo / reinstalar o app: perfil da comunidade, @, seguidores e publicações continuam (ficam na nuvem).
- K9. [ ] XP: musculação de manhã e corrida à noite → os dois treinos dão XP. Duas corridas de verdade (manhã e noite, 15+ min cada) → duas. Treino interrompido e retomado em menos de 90 min → um. Corrida registrada à mão e importada do relógio → uma.
- K10. [ ] Importar um GPX/FIT/TCX com GPS → Compartilhar na Comunidade: a opção "Incluir o desenho do percurso" vem DESMARCADA; marcando, escolher quanto cortar (300/600/1000 m). No feed aparece só o traçado, sem mapa, com o aviso de início e fim cortados.
- K11. [ ] Cartão de imagem (Compartilhar treino): chips "Esconder início e fim do percurso" (não esconder / 200 m / 500 m); o traçado do cartão muda; salvar e compartilhar funcionam.
- K12. [ ] Sair da comunidade com a conta B: no celular de A, somem os comentários e a curtida de B; o "seguindo B" de A some ao abrir Pessoas.

## 0000000000. 2027 RC 29.2 — Configurações, Perfil, Comunidade e XP (no celular)
(Na RC 30 o bloco das regras passou a ser `firestore.rules.social-rc30` — veja a seção RC 30 e `COMUNIDADE-ATIVACAO.md`.) Use 2 ou 3 contas da família.
- J1. [ ] Perfil: foto, nome, "Comunidade", nível e atributos; no topo, os botões redondos Comunidade e engrenagem. Rodapé das Configurações mostra **2027 RC 29.2**.
- J2. [ ] Engrenagem: as 8 categorias abrem; tocar numa categoria do índice rola até ela. Cada opção abre a janela de sempre e, ao fechar, continua nas Configurações.
- J3. [ ] Voltar do Android: com uma janela aberta, fecha a janela; de novo, volta ao Perfil. Tocar na aba Perfil sempre leva ao Perfil.
- J4. [ ] Progresso › "Peso e corpo": registrar peso (continua no Progresso), ver pesagens, meta de peso, fotos. No Perfil não há mais peso.
- J5. [ ] Desafios › Conquistas: cada conquista mostra o XP; tocar numa bloqueada mostra como conseguir, progresso e quanto falta.
- J6. [ ] Evolução: depois de um treino real, o XP sobe uma vez; registrar duas vezes o mesmo treino, ou dividir em dois, não dá XP a mais.
- J7. [ ] Comunidade (conta A): criar perfil (privado). Conta B: achar A pelo @, pedir para seguir. A: aprovar em Solicitações.
- J8. [ ] A compartilha uma atividade: B vê no feed, curte (uma vez), comenta. Conferir que a publicação NÃO mostra carga, peso ou esforço.
- J9. [ ] B deixa de seguir: a publicação some do feed de B. A bloqueia B: B não abre mais o perfil de A.
- J10. [ ] A apaga a publicação: o treino continua no histórico de A.
- J11. [ ] Balão do assistente: aparece no Início, Desafios, Progresso e Perfil; some na aba Treinos, nas Configurações e na Comunidade.
- J12. [ ] Tema claro e escuro: Configurações, Perfil e Comunidade legíveis.

## 000000000. 2027 RC 29.1 — inteligência, metas e Evolução (no celular)
Faça no Android, com o app instalado (PWA), na sua conta e numa conta da família com histórico.
- I1. [ ] Rodapé do Perfil mostra **2027 RC 29.1**.
- I2. [ ] Perfil: logo abaixo da foto, o cartão de Evolução (nível, título, XP, atributos — sem corrida, só Força e Disciplina). Os números fazem sentido para o histórico da conta?
- I3. [ ] Tocar no cartão: tela Evolução abre e rola até o fim; "Como ganhar XP" abre e "Voltar" volta; Troféus e Medalhas abrem as telas de sempre.
- I4. [ ] Registrar um treino de verdade e finalizar: aparece "+XP · Força +…" uma vez. Editar o mesmo treino depois NÃO mostra outro aviso nem aumenta o XP.
- I5. [ ] Assistente: "posso aumentar a carga?" — a lista bate com o que a janela de registro de cada exercício diz? (subir / segurar / parado).
- I6. [ ] Assistente: "como estou indo?" mostra a linha "Evolução da musculação" (e "Ritmo da corrida" se você corre).
- I7. [ ] Num dia com corrida no plano e sem musculação: "estou cansado" NÃO diz que hoje é descanso; oferece o modo leve e só muda se você confirmar.
- I8. [ ] Meta de peso (Perfil): com 4+ pesagens em 3 semanas aparece "Previsão: entre … e …", a confiança e a diferença para o prazo. Com poucas pesagens, explica o que falta.
- I9. [ ] Na próxima semana de deload do ciclo (cartão do treino diz semana leve): a janela de registro e a prontidão não mandam subir carga.
- I10. [ ] Trocar a personalidade do assistente (as 4): a decisão de "posso aumentar a carga?" é a mesma, só o jeito de falar muda.

## 00000000. 2027 RC 29 — treino, Início, mapa, conquistas e temas (no celular)
Faça no Android, com o app instalado (PWA). Se puder, repita com uma música tocando (Spotify ou outro).
- T1. [ ] Rodapé do Perfil mostra **2027 RC 29**.
- T2. [ ] Descanso de 60 s (som ligado): nos últimos 10 s, um bip curto por segundo; 3-2-1 um pouco mais agudo; no 0, o som de fim de sempre. Sem bip repetido nem atrasado.
- T3. [ ] No meio da contagem: Pausar (os bipes param), Continuar (voltam no tempo certo), +15 s e −15 s (reajustam), Pular/✕ (param na hora).
- T4. [ ] Botão de som do cronômetro desligado: nenhum bip. Perfil › Som do cronômetro › "Sem bipes": só o som do fim.
- T5. [ ] **Música tocando:** os bipes abaixam ou pausam a música? Anote o que acontecer. Repita com a tela bloqueada no meio do descanso: os bipes tocaram?
- T6. [ ] Registro de séries: depois do ✓, o descanso aparece no TOPO e continua visível ao rolar. O botão de vibração do cronômetro só liga/desliga (não abre outra tela).
- T7. [ ] Prancha: tocar no cronômetro da série → "Prepare-se" 5-4-3-2-1 com tique e "Já!"; o tempo começa em 0 no "Já!". Tocar de novo no botão não reinicia.
- T8. [ ] Durante a preparação: Voltar (fecha o registro) → aviso "Preparação pausada"; reabrir a prancha → Retomar termina os segundos que faltavam. Cancelar não grava nada.
- T9. [ ] Contando a prancha: abrir o som do cronômetro (ou outra janela) → a contagem pausa; voltar à prancha → Retomar/Concluir com o tempo certo.
- T10. [ ] Supino e outros de carga: nenhuma preparação.
- T11. [ ] Início: a Semana logo abaixo da saudação, com o número de cada dia, a cena (montanha, clima, bandeira) igual. Em dia de descanso da corrida, o título do cartão não fica espremido.
- T12. [ ] Mapa muscular: ombros mais largos, fibras e volume; cores por quantidade de séries; aba "Recuperação" com "dias sem treinar" e "músculos descansados".
- T13. [ ] Conquistas: aviso "conquistas recuperadas" (se houver) e a nota na tela de Conquistas; as que você já tinha continuam com as mesmas datas.
- T14. [ ] Quem usava Oceano/Aurora (se souber de alguém): abre no Clássico/Ametista com o aviso de unificação.

## 0000000. 2027 RC 28.1 — evolução visual (no celular)
- V1. [ ] Rodapé do Perfil mostra **2027 RC 28.1**.
- V2. [ ] Pinça e toque duplo não dão zoom; tocar num campo não aumenta a tela; no mapa de uma corrida com GPS a pinça funciona.
- V3. [ ] Progresso › Evolução: arrastar os filtros e escolher "Isometria"; rótulos dos indicadores sem corte.
- V4. [ ] Meu plano (corrida/caminhada) e Perfil sem "undefined".
- V5. [ ] Início em dia de descanso: cartão compacto; peso aparece uma vez só.
- V6. [ ] Treinos: 2 etiquetas no treino do dia; no estilo emoji, títulos e botões com ícone de traço; topo com a modalidade certa.
- V7. [ ] Biblioteca: "Peito · Academia" no subtítulo, sem pílula.
- V8. [ ] Duas ações seguidas: só o último aviso aparece, dentro da tela; "Começar do zero" com ícone de alerta em traço.
- V9. [ ] Seu tema, um claro e Ardósia ou Natal: textos discretos legíveis.

## 000000. 2027 RC 27.1 — exclusão de conta (Firebase real, com uma CONTA DE TESTE) e aniversário
Use uma conta criada só para isto (nunca a sua nem a de um aluno). Antes, use o app com ela: crie o plano, registre 2 treinos, crie 1 meta, troque o tema.
- E1. [ ] Perfil › Excluir conta: a janela diz tudo o que será apagado. **Continuar com a exclusão** → aparece a pesquisa. Nada é apagado ainda (no Console do Firebase, `usuarios/{uid}` continua lá).
- E2. [ ] Escolha um motivo e escreva um comentário → **Continuar** → **Última confirmação**. Sem digitar EXCLUIR, recusa.
- E3. [ ] Digite EXCLUIR → **Excluir minha conta para sempre**. O Google (ou a senha) pede confirmação. A lista de etapas vai marcando ✓ e só depois aparece **Vamos sentir sua falta.**
- E4. [ ] No Console: `usuarios/{uid}` (e as subcoleções `arquivo`, `backups`), `contas/{email}` e a participação em desafios **não existem mais**. Em Authentication, o login **sumiu**.
- E5. [ ] **Voltar para o login** → tela de login, sem nada da conta. Entre de novo com o mesmo Google/e-mail: a conta começa **do zero** (cadastro), sem plano, treinos, metas nem tema antigo.
- E6. [ ] Outra conta no mesmo aparelho continua normal.
- E7. [ ] Falha: repita com outra conta de teste, mas **ligue o modo avião** logo depois de confirmar. O app tem de dizer que não conseguiu (e que o login NÃO foi removido), **sem** a despedida. Volte a internet, reabra o app: ele oferece **Concluir a exclusão**.
- E8. [ ] (Só se publicar `firestore.rules.exclusao-rc27`) Console › `feedbackSaida`: há 1 documento com motivo, comentário, mês e versão, sem e-mail, uid ou nome.
- E9. [ ] Se o app mostrar "Seus dados principais já foram apagados, mas estes itens não saíram", anote quais: é sinal de que suas regras não permitem apagar aquele item (me mande o print).
- A1. [ ] Aniversário: Perfil › data de nascimento = hoje. Início: destaque com bolo em traço, nome, "Hoje o dia é seu!" e a mensagem; animação curta na 1ª vez; sem bandeirinhas no topo. Reabra: aparece parado. ✕ fecha até amanhã. Confira num tema claro e num escuro.

## 00000. 2027 RC 27, em aparelho real — checklist dos 7 dias de uso
Use o app normalmente. Marque o que conferiu; anote o dia e a tela do que estranhar.
1. [ ] **Abrir o app** 2 vezes por dia (manhã e noite), fechando de vez entre uma e outra: abre no seu tema, sem a abertura de Natal (se não estiver no tema Natal), sem travar.
2. [ ] **Registrar** cada treino de musculação e corrida **com o esforço (1 a 10)** — é o que alimenta as sugestões. Conferir que aparece no Histórico e na Semana do Início.
3. [ ] **Ajuste sugerido** (Início, abaixo da prontidão): quando aparecer, ler "Programado", "Sugestão" e "Por quê". Testar uma vez cada botão: **Aplicar** (o treino de hoje muda: 1 série a menos ou corrida leve; o cartão mostra "Desfazer"), **Desfazer**, **Agora não** (some no dia) e **Mais tarde** (volta em ~3 h). Ele só aparece quando os seus registros pedem — não estranhe se não aparecer em dias normais.
4. [ ] **Carga da semana** (Início › prontidão › "Carga da semana ›"): os 7 dias batem com o que você fez? O "esforço típico" faz sentido?
5. [ ] **Dois treinos no mesmo dia** (musculação + corrida): círculo diagonal na Semana; a lista do dia abre cada um.
6. [ ] **Metas** (Progresso › Suas metas): criar uma de força ou corrida; ver se "hoje" bate com o que você sente; conferir no Início ("Seu progresso").
7. [ ] **Outro aparelho / navegador** com a mesma conta: treinos, metas, tema e ajuste aplicado aparecem iguais.
8. [ ] **Sem internet** (modo avião): abrir o app, registrar um treino, voltar a internet e conferir que subiu (aparece no outro aparelho).
9. [ ] **Trocar de tema** 2 vezes e reabrir: fica o último escolhido.
10. [ ] **Desafios**: o número da aba some depois de ver o que estava em "Novidades" e não volta sozinho.
11. [ ] **Perfil › Meu progresso corporal**: números com vírgula ("80,0 kg").
12. [ ] **Assistente**: perguntar "visão geral" e "estou evoluindo?"; ver se as respostas batem com os seus registros.
13. [ ] **Painel (conta administradora)**: abrir lista de contas, cupons e eventos — sem erro.
14. [ ] Anotar qualquer tela cortada, botão que não faz nada, texto repetido ou informação errada (com print).

## 00000. 2027 RC 26, em aparelho real
1. **Meta de força.** Progresso › "Suas metas" › + Nova meta › Força: escolha um exercício que você já registrou. Confira se a "força estimada hoje" faz sentido para você (é o peso de 1 repetição calculado pelas suas séries). Crie com um alvo ~10% acima e um prazo. A meta aparece em Progresso e no Início ("Seu progresso").
2. **Meta de corrida.** + Nova meta › Corrida › 5 km (ou 10 km): confira o "tempo equivalente hoje" e crie com um alvo um pouco melhor. Digite o tempo como 25:00 (ou 1:55:00 na meia).
3. **Alvos que não fazem sentido** (menor que o de hoje, ou muito acima): o app explica e não cria.
4. **Previsão.** Numa meta com 4+ semanas de registros, abra a meta: aparece "No ritmo atual, por volta de …" e a confiança. Numa conta Básica, a previsão aparece bloqueada (o resto funciona).
5. **Alcançar a meta.** Registre uma série que passe do alvo (ou corra abaixo do tempo): aparece "Meta alcançada" e ela vai para "Concluídas".
6. **Início.** O cartão "Seu progresso" mostra a meta principal (barra), o exercício que mais evoluiu e o peso. O cartão separado do peso (gráfico) não aparece mais — se quiser de volta: Personalizar início › Peso. Depois de religado, ele não some de novo.
7. **Semana.** Num dia com musculação e corrida: um círculo cortado na diagonal (halter de um lado, corredor do outro). Num dia com duas corridas: o ícone de corrida com um "2" pequeno no canto. Toque e veja a lista do dia.
8. **Aniversário.** No desenho do topo, brilhos em volta do cume (sem bandeirinha).
9. Repita 1, 6 e 7 num tema claro e no Ardósia.

## 00000. 2027 RC 25.1, em aparelho real
Antes de começar, feche o app de vez (tire da lista de apps abertos) entre um passo e outro quando o passo disser "reabrir".
1. **Abertura no seu tema (o problema principal).** Em dezembro, em Perfil › Aparência, escolha Ardósia (ou outro que não seja Natal). Reabra o app 5 vezes ao longo do dia: a abertura deve ser **neutra** (montanha cinza com a bandeira M), nunca a de Natal, e o app deve terminar no Ardósia.
2. **Outro aparelho.** Entre na mesma conta num 2º celular (ou no navegador do computador): abertura neutra, termina no Ardósia. Saia da conta e entre de novo: mesma coisa.
3. **Quem fica no Natal.** Numa conta que nunca trocou de tema em dezembro: a abertura começa neutra e, logo em seguida, ganha a estrela, a lapinha e "Tempo de Natal"; o app termina no tema Natal.
4. **Tema claro.** Escolha Areia ou Claro e reabra: abertura neutra CLARA (fundo claro), sem Natal.
5. **"Reduzir movimento"** ligado no celular (Acessibilidade): sem animação; com o tema Natal, a cena aparece parada uma vez.
6. **Escolher tema pelo carrossel** (Aparência), deslizando devagar até parar: o tema escolhido continua no dia seguinte (antes, às vezes voltava para o Natal).
7. **Quem estava no tema "MetaTreino"** (RC 25): abre no Zepp e não há mais "MetaTreino" na lista.
8. **Aniversário.** Ponha a sua data de nascimento como hoje (Perfil › dados): no Início aparece o cartão novo (vela, brilhos, nome em destaque) com uma animação curta só na 1ª vez; feche e reabra: sem repetir a animação. No ✕ o cartão some até amanhã. No desenho do topo, uma bandeirinha no lugar dos balões.
9. **Semana com duas atividades.** Registre musculação e corrida no mesmo dia: na Semana aparece um círculo com "2"; tocando nele aparecem duas linhas (Musculação / Corrida, com nome, "Feito" e min/km). Tocar em cada linha abre aquela atividade. Dias com uma só atividade continuam com o ícone de sempre. Teste também 3 atividades no dia.
10. **Número da aba Desafios.** Se aparecer um número: entre na aba — o que estava pendente aparece em "Novidades" no topo; tocando em cada item o número diminui. Sem nada pendente, o número some e **não volta** ao fechar o app, ao trocar de aparelho nem ao sair e entrar na conta.
11. **Telas pequenas / fonte grande:** Início (Semana com 2 atividades), Progresso (os números "26 h" não quebram linha) e Desafios sem nada cortado.
12. Passe por 4 temas (um claro, Ardósia, Natal e Rubi): a Semana, os botões e os gráficos legíveis; corrida e musculação com cores bem diferentes no Ardósia e no Natal.

## 00000. 2027 RC 25, em aparelho real
1. Perfil › Aparência: o tema **MetaTreino** (verde e dourado) é o primeiro. Escolher, fechar o app de vez e abrir: continua nele. Voltar para o seu tema de antes: continua no escolhido.
2. Em dezembro, com o tema de Natal: nada mudou (abertura e cores de Natal). Em outro tema: a abertura de Natal não aparece.
3. Início: o cartão **Semana** mostra os 7 dias com ícone de musculação e de corrida; feito = cheio, previsto = contorno, hoje destacado. Num dia com musculação **e** corrida aparecem os dois. Tocar no dia abre o detalhe. "X de Y treinos" bate com o que você fez. Não há mais os anéis nem a grade repetida.
4. Início › Personalizar: "Semana" aparece uma vez; "Evolução e meta" pode ser escondida e movida; quem já tinha mudado a ordem continua com a sua ordem.
5. Progresso: as três perguntas ("Estou ficando mais forte?", "…na corrida?", "…constante?") com os blocos certos embaixo. Com a ordem personalizada, as perguntas não aparecem.
6. Perfil › Alterar imagem › Avatar: "Coleção MetaTreino" (24 novos) e "Clássicos" (os de antes). Quem usava um avatar antigo continua com ele. Escolher um novo e abrir em outro aparelho: o mesmo avatar aparece. A foto continua funcionando.
7. Celular pequeno (ou zoom/fonte grande do sistema): Início, Treinos, Progresso, Desafios e Perfil sem nada cortado nem rolagem para o lado (inclusive o botão "→ Corrida" no Perfil).
8. Trocar entre 3 ou 4 temas (um claro, como Areia ou Claro): textos legíveis no cartão Semana e no "Sua evolução".

## 00000. 2027 RC 24, em aparelho real
1. Progresso › Sua evolução: aparece o período considerado; com treinos de mais de 90 dias, "Incluir o histórico completo" faz o período começar antes. Exercício com poucos registros mostra "≈" e "poucos registros"; a maior carga real aparece em cada exercício.
2. Equilíbrio muscular depois de uma semana parada: os grupos não ficam "abaixo da faixa" só por causa dela.
3. Salvar o mesmo treino duas vezes com esforço 9 ou 10: na próxima, a dica de carga diz "mantenha a carga hoje" e o assistente comenta (dá para desligar em Personalidade › Iniciativa).
4. Com um tema que não é o de Natal: fechar o app de vez e abrir várias vezes (e, se tiver, abrir também em outro aparelho/navegador). A abertura não deve sair de Natal.
5. Com o tema de Natal: a abertura de Natal continua aparecendo.

## 00000. 2027 RC 23, em aparelho real
1. Com a Minha ficha ativa: Treinos › Meu plano › cartão "Sugestões para a sua ficha" (quando houver). Aplicar uma; conferir em Treinos; "Desfazer a última mudança".
2. Semana de recuperação aplicada: aviso em Treinos, séries com 1 a menos; "Encerrar agora".
3. Progresso › "Sua evolução": lista de exercícios, mês e equilíbrio. Em conta Básica: só o destaque e o bloqueio.
4. Abrir todas as abas: nenhum aviso de "Sono e alimentação saíram" aparece sozinho.

- Início › cartão do Peso: curva das últimas pesagens à direita; com meta de peso, a meta e a barra. Registrar uma pesagem nova e ver a curva atualizar.
- Aplicar uma sugestão da ficha: aparece a tela de montagem (Metamorfose) e fecha sozinha.

## 00000. 2027 RC 22, em aparelho real
1. Nenhuma tela mostra sono, água ou alimentação (Início, Progresso, Perfil, assistente).
2. Treinos › Meu plano › "Montar minha ficha": criar/editar treinos, exercícios (busca), séries, repetições, descanso; um treino com dois exercícios em bi-set; salvar.
3. Registrar o bi-set: no 1º a série não inicia descanso e aparece "Ir para…"; no 2º o descanso começa e aparece "← Voltar para…".
4. Esperar a virada da semana: a ficha continua igual. "Voltar ao plano automático" e "Usar a última ficha que salvei".
5. Perfil › Meu grupo: só treino em dupla; treino em dupla e desafio juntos funcionam.
6. Conquistas: 30; a conquista especial do pedido de casamento aparece normalmente.

## 00000. 2027 RC 21, em aparelho real
1. Início num dia de treino: cartão "Prontidão de hoje" logo abaixo do treino; "Por quê" abre os motivos. Depois de salvar o treino, o cartão some.
2. Registrar um exercício que você já fez antes: "↺ Copiar a última vez" → as séries aparecem; confirmar uma (✓), salvar e conferir no histórico que só ela entrou. Abrir outro, copiar e tocar "Voltar": nada salvo.
3. Personalizar início › "Tudo": Sono e Alimentação voltam. Personalizar progresso › "Tudo": Metas, Distribuição e Sono voltam.
4. Perfil › "Definir meta de peso com prazo": barra, ritmo e aviso de prazo curto.
5. Painel do administrador › "Quem está sumindo" e "Copiar e-mails".
6. Abrir a aba Treinos com vários exercícios: abre sem travar.

## 00000. 2027 RC 20 · Etapa 2 (Meta Assistente), em aparelho real
1. Num dia depois de um treino do plano que você NÃO registrou: o botão do assistente mostra "… de ontem ficou sem registro". Tocar: abre direto na observação com "Fazer hoje", "Hoje não" e "Não falar de faltas".
2. "Fazer hoje": fecha o assistente e abre esse treino na aba Treinos. Nada muda no plano.
3. Abrir o assistente de manhã, fechar e abrir de novo: só um "Bom dia". À tarde, abrir de novo: chega um "Boa tarde" curto.
4. Trocar a personalidade (Parceiro, Direto, Calmo, Analítico) e começar uma conversa nova (botão redondo ao lado de "Fechar"): o cumprimento e as frases mudam de verdade.
5. Personalidade › "Iniciativa do assistente": desligar "Puxar assunto sozinho" — o assistente para de puxar assunto; religar. Conferir em outro aparelho da mesma conta que a escolha foi junto.
6. Pular um treino ("Não vou treinar hoje") e no dia seguinte abrir o assistente: "Como você está hoje?". "Ainda cansado" pergunta antes de deixar os treinos leves.

## 00000. 2027 RC 20 · Etapa 1, em aparelho real
1. Abrir o treino de hoje: barra "⏱ Tempo de treino — começa ao registrar o primeiro exercício" e "Organizar".
2. Registrar os exercícios de um grupo: no último, o grupo fecha como concluído, o próximo abre e a tela rola até ele.
3. Abrir de volta o grupo concluído e outro qualquer fora da ordem: tudo abre e fecha normal.
4. "Organizar": arrastar um grupo e um exercício com o dedo pela alça ⠿; a tela segue a nova ordem. "Voltar à ordem original".
5. Tempo: Pausar, sair do app, bloquear o celular 2 min, voltar e Continuar. Fechar o app de vez e abrir: o tempo continua de onde estava.
6. "Salvar treino": conferir "Tempo de treino" e "Sessão completa … em pausa"; no histórico, a duração bate.
7. Recriar o plano e usar "Estou com dor": a animação de montagem não volta ao primeiro desenho e termina no M.

## 00000. 2027 RC 19, em aparelho real
**Antes:** publique o bloco de `firestore.rules.cupons-rc19` (acrescentado às regras atuais). Se puder, rode antes `testes/rc19-regras-cupons.emulador.test.js` no emulador.
1. **Metamorfose:** recriar o plano de musculação e o de corrida. Em cada etapa o traço chega na forma e os detalhes aparecem (anilha "20 KG", halter, ficha com caixinhas marcadas, kettlebell "16 KG", barra; pino com bandeira, tênis com cadarço e sola, pista com raias, cronômetro com ponteiro girando). Sem coração. Termina no M. Conferir num Android intermediário se fica fluido e se os traços finos aparecem nítidos.
1b. **Temas da temporada:** numa conta com tema escolhido (ex.: Ardósia), mudar a data para 27/11: aparece o aviso no Início ("Em 1º de dezembro…"). Mudar para 1º/12 e abrir do zero: o app já abre no tema Natal (abertura com a lapinha). Trocar à mão para Ardósia e fechar/abrir em outro dia: continua Ardósia. Outra conta: no aviso, "Manter meu tema" → em 1º/12 e 27/12 continua no tema dela. Em 3/1 todas voltam ao tema de antes. Testar com dois celulares na mesma conta.
1c. **Compartilhar a semana:** desligar "Distâncias (km)" e "Tempos de treino": o card mostra só quantos treinos e quais foram.
2. **Natal na abertura (com o tema Natal):** fechar o app de vez e abrir num dia de dezembro: a montanha se desenha, a bandeira sobe e o M aparece como sempre, e no mesmo desenho surgem a estrela de Belém, o raio de luz, a manjedoura e a árvore; abaixo do METATREINO, "Tempo de Natal". Dá tempo de ler? Mudar a data para 25/12: "Feliz Natal!" com a mensagem completa. Conferir em 2 ou 3 temas (inclusive um claro) e com "reduzir movimento" (cena parada).
3. **Durante treino:** com séries abertas no treino de hoje ou com o descanso rodando, ir ao Início: a animação NÃO aparece; ela espera ficar livre.
4. **Ano Novo:** 26/12 e 31/12: "2027 · Um novo ciclo se aproxima" (sem "Feliz Ano Novo"). 31/12 às 23:59 com o Início aberto: logo depois da meia-noite, "Feliz Ano Novo!". 5/1: ainda aparece. 6/1: só a abertura normal.
4b. Perfil › "Animações de datas especiais": desligar → não aparece; "Ver agora" mostra a de hoje.
5. "Reduzir movimento" (iPhone) / "Remover animações" (Android): as cenas aparecem paradas.
6. Voltar a data para automática.
7. **Cupons (administrador):** Painel › Cupons promocionais › criar BEMVINDO2027 (30 dias, limite 2, sem encerramento). Conferir a lista (status, validade, 0 de 2, restam 2, data de criação).
8. **Cupons (aluno, conta de teste com e-mail verificado):** Planos › "Tenho um cupom" › BEMVINDO2027 → Premium +30 dias. Usar de novo: "Você já usou este cupom". Segunda conta: usa (1 de 2 → 2 de 2). Terceira conta: "atingiu o limite de pessoas".
9. Administrador: abrir o cupom → aparecem os e-mails e as datas. Cancelar → aluno novo não consegue; quem usou continua Premium. Reativar. Excluir → fica em "Excluídos com histórico", lista de quem usou continua.
10. Um cupom individual antigo (8 caracteres) ainda funciona.
11. **Aniversário:** com a data de nascimento de hoje, abrir o Início, ir a outra aba e voltar 3 vezes: sem erro, cartão novo.

## 00000. 2027 RC 18 — ajuste dos carregamentos, em aparelho real
1. Fechar o app de vez e abrir: a montanha é desenhada, a bandeira sobe e o M aparece (~2,5 s, dá para ver inteira). Tocar durante a animação não corta. Depois, a passagem para o app é suave.
2. Abrir com internet lenta (ou dados móveis fracos): a cena final fica parada até o app carregar, sem passar de ~9 s.
3. Perfil → recriar o plano de musculação: um traço luminoso vira anilha, halter, ficha, kettlebell e barra, uma etapa por vez, e termina no M com "METATREINO · Sua ficha está pronta" e o resumo do plano. Leva uns 10–12 s.
4. Recriar o plano de corrida: o traço vira pino, tênis, pista e cronômetro e termina no M com o resumo (sessões por semana, semanas). As formas são diferentes das de musculação.
5. Nas duas: a tela some sozinha e o plano abre normal. Conferir num Android intermediário se a animação fica fluida.

## 00000. 2027 RC 18, em aparelho real
Automático (não precisa repetir): `testes/rc18-etapa1.py`, `testes/rc18-etapa2.py`, `testes/rc18-etapas345.py`. No celular (anote modelo, Android/iOS e navegador):
1. **Abertura:** fechar o app de vez e abrir. A montanha é desenhada, a bandeirinha sobe com o "M" e a cena some (~1,6 s). Trocar de aba: não repete. Com "Remover animações" ligado: não aparece. No Início, a bandeira da montanha tem o mesmo M.
2. **FIT:** importar um FIT com GPS. Abrir o detalhe no mesmo dia. **No dia seguinte** (ou depois de abrir no outro celular): o detalhe abre completo (parciais, gráfico e mapa), sem "Não foi possível montar…". No segundo celular, o mapa aparece mesmo sem o arquivo original. Uma atividade que já mostrava o erro na RC 17 deve abrir normal agora, sem excluir.
3. **Musculação + descanso:** começar o treino de quinta, concluir uma série (o descanso começa), ir para Início/Progresso e voltar em Treinos: continua no treino de quinta, com a série e o cronômetro.
4. **Semana:** Progresso → "Compartilhar minha semana"; Início → Resumo da semana → Compartilhar; numa segunda-feira, "Sua semana passada" → Compartilhar. Os três abrem a Central nova (formatos, logo, foto). Nenhum abre o desenho antigo "Minha semana de treinos".
5. **Redmi Note 10 Pro (o aparelho do problema):** Histórico → abrir um treino → Compartilhar. Os botões "Compartilhar" e "Salvar imagem" no fim da tela ficam inteiros? Repetir com a fonte do sistema no maior tamanho. Mandar print (o problema não se repetiu nos testes automáticos: ver relatório).
6. **Conquistas:** abrir "Desafios → Conquistas" e a tela da conquista 11:11 (se tiver) e compartilhar: o visor digital fica centrado, dentro do desenho, na tela e na imagem.
7. **Assistente num dia só de corrida:** com bíceps treinado pesado ontem, o assistente não fala de "aumentar carga". Num dia de pernas com corrida forte, a orientação cita a corrida.
8. **Compartilhamento:** treino de musculação → "Cargas no card": Sem pesos / Só a divisão / Exercícios sem carga (a imagem muda; o histórico não). Corrida → desligar "Mostrar ritmo (pace)". Corrida importada com GPS → estilo **Mapa** (percurso verdadeiro, início e fim); corrida manual → mapa ilustrativo com a legenda. Em dezembro: estilo **Natal** (e de 27/12 a 2/1, **Ano Novo**), com e sem foto. Salvar e postar um de cada no Instagram/WhatsApp e ver se a imagem sai nítida.
9. **Modalidade do dia:** com corrida ter/qui e musculação seg/qua/sex, abrir o app na terça (abre em Corrida) e na quarta (Musculação). Trocar à mão: no mesmo dia continua o que você escolheu. Perfil → "Abrir na modalidade do dia" desligado: abre na última escolha.
10. **Carregamento:** recriar um plano (Perfil) e gerar um PDF (Seus dados → Relatório): uma etapa por vez, a trilha da montanha avança; sem internet o PDF mostra o erro e o botão Fechar.
11. **Sono:** Progresso → Sono → "Registrar ou corrigir outra noite" → escolher uma noite sem registro de dias atrás → salvar. A média e o gráfico mudam; no outro celular a noite aparece depois da sincronização.
12. **Personalidade:** abrir o assistente → botão no canto (Parceiro) → escolher cada uma e perguntar "Visão geral". O jeito de falar muda; os números e os avisos de segurança não.
13. **Aniversário:** mudar a data de nascimento para hoje (e voltar depois): cartão pequeno com o nome em destaque.
14. **Halteres:** abrir um exercício "com halteres": o cabeçalho diz "KG POR HALTER" e a dica explica (10 kg em cada mão → 10).

## 00000. 2027 RC 17 (Alimentação Premium), em aparelho real
Automático (não precisa repetir): `testes/rc17-alimentacao.py` (71 verificações) e `testes/rc17-casa-dois-celulares.py` (22). No celular:
1. Conta Premium: Início → Alimentação → aparece "Uma alimentação que acompanha sua rotina." → **Começar avaliação**. Conferir peso (com a data da última pesagem), altura, idade e treino.
2. Fazer a avaliação inteira no celular: os campos de hora e número abrem o seletor do app? A barra de progresso anda? "‹ Voltar" volta uma etapa? Sair no meio e voltar: continua de onde parou.
3. Cardápio pronto: horários iguais aos da avaliação; nada do que marcou como "nunca"; "Outro prato" troca só aquele dia; "Repetir em outros dias / trocar de dia"; "Cardápio do mês".
4. Lista de compras: trocar um alimento (tocar no alimento → Trocar por outro) e ver a lista mudar.
5. Você e a Emilly no mesmo grupo: cada um faz a própria avaliação; almoço/jantar do grupo iguais nos dois celulares, quantidades diferentes; "Tirar algo só para mim" num item → some só do seu prato.
6. Marcar uma condição de saúde de teste (ex.: Pressão alta) em Minha avaliação → o cardápio some e fica a tela de organização. Desmarcar depois.
7. Conta Gratuita: continua o aviso do Premium (sem avaliação).

## 00000. 2027 RC 16 (Ano Novo), em aparelho real
1. Mudar a data do celular para 28/12: conta que não escolheu tema (ou que escolheu Natal) abre no Ano Novo, com fogos e "FELIZ ANO NOVO 2027" no Início, sem cobrir a saudação.
2. Outras abas: faixa de brilhos no alto. Rolar o Início com os fogos animando: sem travar.
3. 31/12 num tema comum (ex.: Ardósia): cena com fogos e a mensagem.
4. 3/1: volta o tema de antes. Voltar a data para automática.

## 00000. 2027 RC 13 (Natal, animações, tema padrão), em aparelho real
1. Conta que nunca escolheu tema: abre no Natal, sem aviso. Escolher Ardósia, fechar e abrir: continua Ardósia. Sair e entrar, e abrir em outro celular: Ardósia.
2. Início no tema Natal: estrela de Belém com o feixe fraco, presépio e pinheiro no canto direito, sem cobrir o texto nem a foto.
3. Perfil: sem o desenho de pessoa no fundo; foto/avatar normais; no Natal, o fio de luzes reto no alto.
4. Conta Básico: no Natal, as luzes piscam e o clima anima; em Ardósia/Areia fica parado. Conta Premium: anima em todos os temas.
5. Rolar o Início com as animações ligadas, num Android simples e num iPhone: sem travar. Deixar o app 10 min aberto e conferir se a bateria não cai diferente do normal.
6. Android "Remover animações" / iPhone "Reduzir movimento": tudo parado.
7. Mudar a data para 2/1: quem não escolheu fica em Brasa; quem escolheu Natal volta ao tema de antes. 1º/11: o Natal volta só para quem não escolheu outro tema.

## 00000. 2027 RC 12 — Etapa 3 (desafio apagado, imagem do perfil), em aparelho real
1. No painel, criar um desafio de teste; com uma conta de aluno, entrar nele.
2. No painel, apagar: a confirmação mostra "1 participante: 1 em andamento".
3. No aluno, abrir o app com internet: o desafio some do Início, de Desafios e do Histórico. No segundo aparelho, também some (até sem reabrir, depois da sincronização).
4. O antigo "Teste Beta 2026 · em andamento" já some ao abrir esta versão.
5. Perfil → tocar na foto: escolher um avatar → Salvar. Depois Minha foto → escolher → prévia → Usar. Depois "Sem imagem". Sair e entrar: a escolha continua.
6. Natal: as luzes piscam devagar, sem travar a rolagem. Com "remover animações" do Android ligado, ficam paradas.

## 00000. 2027 RC 12 — Etapa 2 (barra da edição dos cards), em aparelho real
1. Segurar um bloco no Início: a barra sobe no rodapé com fundo sólido (sem texto dos cards por trás). A barra de abas e o botão do assistente somem.
2. Rolar até o fim: o último bloco sobe acima da barra.
3. Esconder blocos até sobrarem 3, 2 e 1: os ✕ continuam visíveis; o último não sai.
4. Arrastar um bloco e logo tocar em Padrão → Voltar ao padrão: funciona no primeiro toque.
5. Concluir: a barra some e as abas voltam. Repetir no Progresso, num tema claro e num escuro.

## 00000. 2027 RC 12 — Etapa 1 (temas Ardósia e Natal), em aparelho real
1. Perfil → Aparência: Ardósia e Natal aparecem (em novembro e dezembro) também numa conta Básico.
2. Escolher Ardósia e passar por Início, Treinos, Desafios, Progresso, Perfil, uma janela e um gráfico: tudo legível, sem cor fora do tema.
3. Escolher Natal: estrela e pinheiro no topo do Início; fio de luzes discreto nas outras abas; desligar "Fundo decorativo" tira tudo.
4. Mudar a data do celular para 2 de janeiro e abrir: volta o tema de antes e o Natal some da lista. Mudar para 1º de novembro: o Natal volta sozinho. Depois, voltar a data para automática.
5. Em outro aparelho com a mesma conta: o tema escolhido vem junto.

## 00000. 2027 RC 11 — Atualização 3 (motor de orientações), em aparelho real
Perfil deve mostrar "2027 RC 11".
1. **Meta Assistente → "🧠 Recuperação e treino":** a resposta cita os seus registros reais (datas, esforço, km), diz "inclui estimativa" quando faltou o esforço e termina dizendo que não é diagnóstico.
2. **Pergunte "posso treinar hoje?":** abre a mesma análise.
3. **Corrida forte (esforço 8) num dia e treino de pernas no dia seguinte:** no Início aparece "Recuperação · Pernas hoje depois de cardio forte", com "Por quê". O assistente diz o mesmo.
4. **Duas noites curtas registradas:** a análise mostra o sono, cita o cochilo do dia se houver, e o plano não muda.
5. **Conta nova ou poucos registros:** a análise diz que faltam dados, sem inventar.
6. **Análise da corrida:** se avisar volume alto, a "Recuperação e treino" também avisa (mesma regra).

## 00000. 2027 RC 10 — Atualização 2 (editar cards), em aparelho real
Perfil deve mostrar "2027 RC 10". No Android:
1. **Toque normal** em "Atividade da semana": abre o detalhe, como sempre.
2. **Role a página** passando o dedo sobre os blocos: nada de edição.
3. **Segure "Atividade da semana"** (meio segundo): entra a edição (balanço leve, ✕ nos blocos, barra no rodapé) e o detalhe não abre.
4. **✕ em "Semana":** o bloco some e os outros fecham o espaço. Depois, **Desfazer**: ele volta.
5. **Segure um bloco e arraste** para baixo de outro: a ordem muda. Toque em **Concluir**.
6. **Feche o app** (tire da lista de recentes) e abra de novo: a ordem continua. Confira no outro aparelho depois de sincronizar.
7. **Padrão** (na edição): confirma e volta tudo.
8. **Progresso:** segure um bloco: mesma edição, salva por modalidade.
9. **Personalizar início:** a janela é a mesma de antes e ganhou "Editar na própria tela".

## 00000. 2027 RC 9 — Atualização 1 (sono), em aparelho real
Perfil deve mostrar "2027 RC 9".
1. **Sono → Dormi / acordei:** 23:47 e 06:58. O total mostra 7 h 11, e "Boa" aparece tracejada com "Sugestão: Boa (estimativa…)". A disposição fica sem nada marcado.
2. **Tempo acordado:** ponha 50 no campo. O total cai e a sugestão desce um nível ("noite interrompida").
3. **Salvar sem escolher a qualidade.** No histórico, a noite aparece como "Boa (sugerida)". Reabra e toque em "Boa": vira resposta sua (sem "(sugerida)").
4. **Escolher outra qualidade:** vale a sua escolha, com uma nota discreta da estimativa.
5. **Só o total:** 6 h 37 sugere "Razoável".
6. **Cochilos:** um curto (15 min, 13:10) e um longo (90 min, 17:30). A noite não muda. O gráfico mostra o losango naquele dia.
7. **Progresso → Sono:** confira "Tempo acordado durante a noite", "Cochilos (30 dias)" e a nota de qualidades estimadas. Com poucos dados, a comparação com a noite seguinte explica o que falta.
8. **Noites antigas** continuam com a mesma duração e a mesma qualidade.

## 00000. 2027 RC 8 — em aparelho real
Perfil deve mostrar "2027 RC 8".
1. **Sono → Dormi / acordei:** 23:00 e 07:00, e 25 em "Acordado no meio da noite". O total mostra "Dormiu 7 h 35 (8 h na cama − 25 min acordado)". Salve e reabra: continua 25.
2. **"Só o total":** o campo de tempo acordado não aparece.
3. **Cochilos:** "+ Adicionar cochilo", 30 min. O total mostra o cochilo e o total do dia. Salve: o atalho do Início mostra "+ cochilo 30 min".
4. **Histórico do sono:** a noite mostra "25 min acordado · + cochilo 30 min", e aparece "Cochilos (30 dias)". A média das noites não muda por causa do cochilo.
5. **Apagar:** tire o cochilo (✕) e salve. Ele some, inclusive no outro aparelho depois de sincronizar.

## 00000. 2027 RC 7 — em aparelho real
Perfil deve mostrar "2027 RC 7".
1. **Personalizar início:** não há mais "Desafio temático"; "Desafio do mês" continua.
2. **Progresso → Desempenho:** o desenho do canto não encosta no cartão das Metas. Mude a ordem dos blocos e confira de novo.
3. **Painel → Desafios temáticos → Editar** um desafio criado: "Apagar desafio" pede confirmação e o desafio some da lista e dos alunos.
4. **Painel → Personalizar** um automático, salvar e depois "Apagar a personalização": o automático volta.
5. **Início:** sem "Ocultar" na Atividade da semana e sem a seta em Seus treinos; os dois abertos.

## 00000. 2027 RC 6 — em aparelho real
Perfil deve mostrar "2027 RC 6".
1. **Meta do mês:** Desafios → Conquistas → toque numa meta do mês nova. A medalha aparece desenhada, com o nível.
2. **Dois treinos no dia** (musculação e corrida no plano no mesmo dia): registre só um. O cartão do topo diz "Ainda falta …" e o botão leva à outra modalidade. Registre o outro: aí aparece "Feito por hoje".
3. **Antes de treinar** nesse dia, a dica "Corrida + musculação hoje" fica logo abaixo do seletor, antes do treino de hoje.
4. **Aniversário** (ponha a data de nascimento de hoje no perfil, de teste): bolo desenhado, nenhuma estrela, nenhum emoji no texto.
5. **Sono, sem registrar hoje:** o atalho mostra "Hoje: toque para registrar · média 7 dias …" e abre o histórico com as noites anteriores.
6. **Sono em linha inteira** (número ímpar de indicadores): as 7 noites em barras ao lado.
7. **Dados do navegador limpos:** limpe, entre de novo e abra o Sono. As noites anteriores aparecem sem precisar registrar a de hoje.

## 00000. 2027 RC 5 — em aparelho real (pequenas correções)
Faça no celular, com o app atualizado (Perfil mostra "2027 RC 5").
1. **Sono, arrastando:** Início → Sono → Dormi/acordei → toque em "Acordei" → arraste os minutos até 52. Confirme. O campo mostra 11:52 (não 11:50).
2. **Sono, digitando:** abra de novo → "Digitar" → digite 1152 ou 11.52 → Confirmar. O campo fica 11:52 e o total do sono usa esse minuto.
3. **Compartilhar → Quadrado:** em Destaque, Números e Faixa (com e sem "Mostrar meu primeiro nome"), nenhum texto encosta na logo ou no "METATREINO". Repita em Feed e Stories.
4. **Início:** embaixo do seletor Musculação/Corrida não existe mais a segunda linha com os dois nomes.
5. **Conquistas novas:** Desafios → Conquistas → toque numa "Medalha do mês" em Novas. Abre a tela dela, com "Voltar às conquistas"; ao voltar, só ela saiu das novas.
6. **Clima:** feche o app de vez, abra no Início com a localização ligada e espere alguns segundos sem tocar em nada. O desenho do céu acompanha o clima mostrado no selo (ex.: nublado), sem trocar de aba.
7. **Atividade da semana:** aparece em anéis. O centro mostra "x/y treinos". Tocar em "Treinos do plano", "Séries" e "Semanas na meta" abre detalhes diferentes.

## 00000. 2027 RC 4 — em aparelho real (Android, iPhone e computador)
Leva uns 40 minutos. Anote o modelo do celular e mande print do que parecer estranho. **As regras do Firestore não mudaram.**

**Sono**
1. Início › Sono › "Só o total": digite 6 h e **37** min (qualquer minuto de 0 a 59 é aceito). Salve e reabra: tem que aparecer 6 h 37 no Início, na lista de noites e na média. Tente 75 minutos: o app avisa e não salva.
2. "Dormi / acordei": 23:40 e 06:55 → total 7 h 15. Uma noite antiga (de antes desta versão) continua aparecendo com o mesmo valor de antes.
3. Progresso › Sono e recuperação: as cores da qualidade são vermelho, laranja, amarelo, verde e azul (dá para distinguir no sol?). Em "Sono e atividade física", a comparação só aparece com dados suficientes e diz que é associação, não causa.

**Tempo das atividades**
4. Registre uma caminhada avulsa com 1 : 19 : 20 (h : min : s). Abra pelo Histórico e edite a duração: os três campos (horas, minutos, segundos) aparecem preenchidos. Troque para 1 : 02 : 42 e confira no histórico, no card de compartilhar e no PDF.

**Musculação: dois treinos no mesmo dia**
5. Faça o treino do dia e salve. Depois, no mesmo dia, abra outro treino que repita um exercício (ex.: prancha) e registre: ele **não** pode aparecer já feito com as séries do primeiro treino. Salve. No Histórico, cada treino mostra só as próprias séries (abra os dois). Compartilhe cada um: as séries são diferentes. Exclua o segundo (limpando as séries): o primeiro continua inteiro.

**Aba Treinos**
6. Abra um treino de outro dia, vá para o Início, espere alguns segundos e volte para Treinos: abre o treino de **hoje**. Comece um treino (registre uma série), vá para outra aba e volte: o treino em andamento continua com a série. Em dia sem treino, a aba abre no próximo treino da semana.

**Início: musculação × corrida**
7. Num dia em que só a corrida tem treino, com Musculação selecionada: o cartão diz "Musculação: descanso hoje" e o que a corrida tem hoje; a saudação não fala em descanso geral. A linha "Hoje" (abaixo do seletor) mostra as duas modalidades.
8. Depois de treinar pernas, no dia seguinte registre uma **caminhada leve** (esforço até 6): o aviso "faça a corrida de hoje em ritmo leve" tem que sumir.
9. Com chuva, as dicas de clima aparecem recolhidas (uma linha + "mais dicas"). A frase "Depois do dia corrido" não aparece mais.

**Análise e assistente**
10. Pergunte ao assistente "análise do mês". Se o plano começou neste mês, ele diz a data de início e não diz que você "planejou demais"; com poucos dias de plano, a mensagem é neutra.
11. Se o balão do assistente aparecer, ele já traz a dica (ex.: pernas se recuperando). Depois do treino do dia, o balão "dica para hoje" não aparece.

**Atividade da semana e compartilhamento**
12. Toque no placar, num dia, em "Séries", em "Semanas na meta" e em "Extras": cada um abre um detalhe diferente. Confira em tema claro e escuro.
13. Compartilhe um treino de musculação: o número grande são as séries. Ligue "Mostrar volume registrado (kg)": aparece "Volume registrado: … kg (soma de carga × repetições)". Desligue: some.
14. Com foto da galeria: escolha "Em cima" e "Embaixo" em Posição dos dados; os dados ficam legíveis e dentro da imagem. Em Marca, "Logo do MetaTreino" usa a logo cadastrada no painel; "Só o ícone M" volta ao M. Confira com e sem o nome.

**Conquistas e Desafios**
15. Ganhe uma conquista ao registrar (ex.: primeiro treino de uma conta de teste): **não** abre janela grande; aparece um aviso pequeno no rodapé "Nova conquista desbloqueada". Toque nele: abre Desafios.
16. Desafios: a ordem é Desafio atual → (Em grupo, se tiver grupo) → Conquistas → Histórico → Em breve. Semanas do desafio antes do início do seu plano aparecem como "Antes do início do seu plano". "Disponíveis" abre as conquistas já filtradas.
17. Início: não tem mais Conquistas. Em Personalizar início, esconda 1, 2 e depois 3 indicadores: os que sobram ocupam a linha sem buraco (o último sozinho ocupa a largura toda). O desafio do mês aparece numa linha só (some quando o desafio é concluído).
18. Conta em dupla: os dois celulares mostram a seção "Em grupo" em Desafios.
19. Ícones: confira "Nem a Preguiça" (bateria), "Sem Drama" (calendário com check), "Sabedoria" (escudo com coração), "Sofá Que Espere" (calendário S·D), km caminhados e pedalados com o desenho da modalidade.
20. O boneco da corrida (seletor Musculação/Corrida) tem as duas pernas.

## 00000. 2027 RC 3 — em aparelho real (Android, iPhone e computador)
**Contas e sessão**
1. Entre com a conta A, escolha um tema e converse com o Meta Assistente. Saia. A tela de entrada volta no tema padrão.
2. No mesmo celular, entre com a conta B: o tema é o padrão (ou o da conta B), a conversa da A não aparece e o nome, o histórico e os dados são da B. Saia e entre com a A de novo: o tema da A volta.
3. Deixe o app aberto no Início por 20 a 30 minutos. Use outros apps e volte algumas vezes. Ele **não** pode reiniciar nem passar pela tela de login. Anote se acontecer, com o horário e o que estava aberto.

**Musculação**
4. Treino do dia, com cargas diferentes por série (ex.: 21, 27, 27 kg). Salve com esforço 8. O cartão mostra "Esforço 8/10" e a etiqueta "Ref." no exercício (o 1º registro não é PR).
5. No dia seguinte, abra o mesmo treino, registre e toque em "Salvar treino adicional". Ele aparece no Histórico como "(adicional)".
6. Dois dias depois: a semana não mostra "faltou" no dia do treino feito; o treino continua "concluído".
7. Num treino com prancha, toque em ▶ numa série. Bloqueie a tela por uns 20 s e volte: o tempo continua certo. Toque em Concluir série e confira o tempo gravado. Faça outra contagem e feche o registro no meio: nada pode ser gravado.
8. Num exercício com o peso do corpo (flexão, barra fixa): toque em "+ Usei carga extra", registre 10 kg. Depois toque em "Ocultar" e confira em Perfil › Treino que dá para mostrar de novo.
9. Gere o PDF (Seus dados › Relatório): na seção "Séries registradas", cada série aparece com a carga dela.
10. Compartilhe o treino: o card mostra as séries concluídas (sem "toneladas"). Compartilhe a semana: aparece o período e cada atividade com o dia.

**Dupla**
11. As duas pessoas abrem Treinos › Equipamentos: a lista é a mesma do Perfil, sem repetição. Marque 0 em um aparelho e confira que o Perfil mostra "personalizado" sem ele.
12. Uma pessoa troca um exercício com "Equipamento ocupado": a outra não pode ganhar pendência nova por isso.
13. Treinem no mesmo horário e salvem (cada um no seu celular). A conquista "Parceiros de Treino" precisa aparecer nos **dois** aparelhos, mesmo para quem salvou primeiro.

**Descanso, sono e Início**
14. No dia do treino, toque em "Não vou treinar hoje": a semana mostra "desc." nesse dia. No dia seguinte, o treino daquele dia não aparece como pulado. Em dia sem treino no plano, o botão nem aparece.
15. No Início, o atalho "Sono" fica no lugar da Água. Registre dormir 23:40 e acordar 06:55: o total aparece na hora (7 h 15). Em Alimentação, use +250/+500 da água.
16. Confira a "Atividade da semana" nova em tema claro e escuro, em 360 px e no computador.

## 00000. 2027 RC 2 — rotina real
1. Som do cronômetro › Testar vibração › "Não senti": as opções de vibrar somem; "Testar de novo" devolve.
2. Importe um .fit do relógio: aparece a régua de esforço sem nada marcado (ou "informado no relógio"). Salve sem responder; depois abra a atividade › Informar o esforço.
3. Importe e escolha "Este treino era do seu plano?": o dia do plano fica feito. Com "atividade extra", ele não fica feito.
4. Faça uma corrida extra puxada na véspera de um treino intenso: o cartão da corrida mostra a orientação de recuperação. Caminhada leve: nada.
5. Progresso › Sono e recuperação › Ligar. Na manhã seguinte, responda na Home com um toque. Veja o gráfico.
6. Cardápio compartilhado (administrador): escolha "Grupo todo", tire um alimento, toque em Desfazer. Troque para "Só para mim" e troque o prato.
7. Meu grupo › Desafio juntos: as duas pessoas entram com metas diferentes; confira o "x/meta" de cada uma.
8. Conta nova: a Home começa sem Água, Frase e Fase do plano.

## 00000. 2027 RC 1 — APK e vibração
1. Som do cronômetro › Testar vibração: o celular vibra? Se não, siga o texto que aparece (vibração do sistema, economia de bateria, Não perturbe).
2. Toque nos botões de esforço (fim do treino) e deslize no início: agora dá para sentir o toque.
3. Deixe um descanso acabar com o app aberto e toque na tela logo em seguida: a vibração do alarme não é cortada.
4. APK: instale pelo Releases, abra pelo ícone; sem barra de endereço; faça login com Google; modo avião → o app abre; publique uma versão nova do site e confira que o app atualiza sem reinstalar.

## 00000. 2027 RC 0 — cronômetro, cardápio compartilhado, jornada e progressão
1. Registro de séries: conclua uma série → o cronômetro aparece DENTRO da tela, abaixo das séries, sem cobrir Salvar. Toque em Pausar, ±15 s e Pular.
2. Com o descanso rodando, toque em Voltar → aparece a pílula ao lado do botão do assistente. Troque de aba: a pílula continua com o tempo certo. Toque nela → cartão com "Voltar ao treino"; a seta minimiza.
3. Deixe acabar: nos últimos 10 s fica amarelo, nos últimos 3 s vermelho; toca e vibra uma vez só (confira com o som e a vibração desligados também).
4. Bloqueie a tela no meio do descanso e volte depois do fim: o app avisa que terminou (no Android às vezes toca bloqueado; no iPhone não).
5. Perfil › Meu grupo e Plano alimentar: nenhum texto fala em "casa". Lista de compras do grupo: botões "Só eu" e "Grupo todo".
6. Adicionar alimento: busque "miojo", "air fryer", "toddynho", "kefir". Toque num alimento do cardápio › Trocar por outro: aparecem saudáveis novos (ex.: batata na air fryer, quinoa), nunca miojo/calabresa.
7. Corrida no nível Iniciante: cartão "Jornada do primeiro passo" com o estágio e "Nesta semana: X de 2". Leia uma lição › Entendi · próxima. Ocultar e mostrar de novo (Evolução da corrida).
8. Musculação: aba Treinos › Progressão das cargas. Confira um exercício parado há semanas ("Rever").
9. Modo avião com o app instalado: gere o PDF do treino (antes falhava na 1ª vez).

## 00000. Beta 64 — equipamentos, Minha casa no Perfil, alimentos e backup
1. Treinos (musculação): role até o fim. Deve haver só o link "Equipamentos da academia". Toque: abra "Meus equipamentos", marque **0** na Polia e **2+** em Halteres — a lista continua aberta e a tela não pula. Aparece "exercícios usam algo que você marcou que não tem" e "Organizar o meu plano" troca o exercício de polia. "Desfazer" volta.
2. Perfil › **Minha casa**: crie o grupo (ou entre com o código). A tela mostra Pessoas aberto, Refeições da casa recolhido, Lista de compras e Cardápio em PDF lado a lado, Treino em dupla e "Sair do grupo" no fim. No segundo celular, entre com o código pelo Perfil.
3. Alimentação: troque o prato do almoço. Os gramas de Proteína/Carbo/Gordura na barra mudam (o número pequeno é a meta).
4. "+ Acrescentar alimento": busque "ovo frito", "refri zero", "pinga", "garapa", "cafe com leite" (sem acento). Veja as categorias Bebidas e Pratos e misturas.
5. Perfil › Seus dados: baixe um backup e restaure o mesmo arquivo. Deve pedir confirmação e restaurar (desde a Beta 52 isso falhava em silêncio).
6. Perfil › Estou com dor › Ombro › Salvar. Depois "Estou sem dor". Os exercícios voltam **exatamente** como estavam.
7. Refaça o plano de musculação com 3 dias e 30 min: cada treino deve mostrar ~30 min (não 45).

## 00000. Beta 63 — motor individual e treino em dupla
- [ ] Alterar plano › Sua semana: escolher 45 min → nenhum treino passa de ~45 min (ou aparece o aviso).
- [ ] Experiência: marcar Glúteos como prioridade → o treino de pernas começa por glúteo.
- [ ] Você e a Emilly (mesmo grupo da casa): Treinos › "Treino em dupla" → ligar nos dois celulares → conferir a semana e os aparelhos em comum.
- [ ] Informar os aparelhos que vocês têm 2 ou mais (ex.: halteres) → os conflitos somem da lista.
- [ ] "Organizar o meu plano" → conferir se as trocas fazem sentido → "Desfazer" volta tudo.
- [ ] O plano da outra pessoa, a corrida e o cardápio não mudam.
- [ ] Treinar no mesmo horário que a outra pessoa (os dois registram) → conquista "Parceiros de Treino".
- [ ] Conquistas: categorias Calistenia, Híbrido e Treinando juntos; ícone do tênis nas corridas.

## 00000. Beta 58 — auditoria
- [ ] Conta nova com plano para daqui a alguns dias (e com um treino importado antigo): Início sem "Pausa curta"/"dias sem treinar"; sem "A Volta por Cima".
- [ ] Integrações › Registro técnico: tocar num item cancelado, num com erro e num de atividade excluída → abre o detalhe; "Remover este registro" funciona.
- [ ] Abrir uma atividade importada de verdade (a do vídeo): abre; se algo falhar, aparece o aviso com "Excluir" (não fica sem resposta).
- [ ] Lista de compras › "Lista de compras em PDF": só a lista, por categoria. "Plano alimentar em PDF": só o cardápio. Imprimir os dois.
- [ ] PDF do treino: figura com músculos da semana; tabela legível na tela e impressa.
- [ ] Calendário num dia com várias conquistas: elas ficam em "🎖️ N conquistas neste dia", recolhidas.
- [ ] Mapa muscular › Treino de hoje: músculos fora do treino apagados e sem ficha; Explorar com o corpo todo.
- [ ] Histórico › treino com cargas diferentes por série: cada série aparece.
- [ ] Casa pareada: Perfil › Começar do zero → depois do cadastro, o grupo da casa continua (as duas pessoas).
- [ ] Celular pequeno (iPhone SE / Android 360): Treinos com os atalhos numa linha e os botões do exercício em duas linhas; Conquistas com os 4 filtros numa linha.

## 00000. Beta 56 — acabamento visual
- [ ] Tema claro (Coral, Claro, Areia): "Seu primeiro treino é…" legível; nenhum texto apagado nas abas.
- [ ] Treinos da corrida com 4 dias "Caminhada ativa": tudo dentro dos cartões.
- [ ] Atividade importada: gráficos separados (ritmo, FC, altitude) e percurso com início, fim, setas e km.

## 00000. Beta 55 — auditoria
- [ ] Sair e entrar com o Google: sem "O app demorou para abrir" e sem a etapa "Escolha o visual" piscando.
- [ ] Com a caminhada antiga importada: Início da musculação sem "De volta depois de 53 dias"; na corrida, o aviso só da corrida.
- [ ] Importar um arquivo que desbloqueia conquista: a janela de conquistas aparece ao terminar.
- [ ] Abrir uma atividade importada: compartilhar (com percurso), "Dados do arquivo original", excluir.
- [ ] Conquistas: com 2+ novas, tocar em uma e conferir que só ela sai; fechar, abrir em outro aparelho.
- [ ] Desafios: seção "Novidades" e o número na aba somem depois de ver tudo.
- [ ] Progresso sem o seletor; Treinos (musculação) com "Importar do relógio".
- [ ] Registrar 8 km em 10 min: o app pergunta; salvo assim, não vira recorde.
- [ ] Alimentação: trocar uma fruta e uma proteína; desfazer; na Casa, conferir que o outro celular não mudou.
- [ ] Celular pequeno (≈ 360 px): Desempenho, Conquistas, Cardio e Treinos sem nada escondido para o lado.

## 00000. Beta 54 — integrações e atividades
- [ ] Importar FIT, TCX e GPX reais (Zepp, Garmin, Strava…) de corrida, caminhada, bike e musculação; conferir com o app de origem.
- [ ] Duplicado (mesmo arquivo e registro manual), arquivo cortado, rota sem horário.
- [ ] Android, iPhone e computador; abrir em outro aparelho (os números aparecem, o percurso fica no aparelho que importou).

## 00000. Beta 53 — calorias do dia
- [ ] A meta muda entre descanso, musculação, corrida, longão e dia com dois treinos; o quadro "de onde vêm as calorias" está certo.
- [ ] Corrida avulsa registrada hoje soma; treino pulado sai da conta; dia passado sem registro = descanso.

## 00000. Beta 52 — casa e cardápio
- [ ] Casa: tirar/acrescentar no prato mostra "recomendado → com o ajuste" para cada pessoa; "Manter as calorias de cada um" recalcula.
- [ ] PDF da casa por pessoa; lista de compras somada; "Fora da rotina" no Adicionar alimento.

## 00000. Beta 51 — Progresso
- [ ] Desempenho: ordem fixa (a Anatomia não desce), só blocos da modalidade ativa, seletor Musculação | Corrida.
- [ ] Personalizar progresso: Básico (Completo / Só o essencial) e Premium (bloco a bloco, arrastar, padrão).

## 00000. Beta 50 — anatomia muscular e orientações
- [ ] Treinos sem mapa fixo; Orientações (Preparação / Sessão de treino / Finalização) mudam conforme o dia (peito × pernas × costas × ombro).
- [ ] Mapa: masculino, feminino e sem sexo no perfil; FRENTE/COSTAS; toque nos músculos (também nas bordas); ficha completa.
- [ ] Entradas: "Ver músculos trabalhados", Progresso › Anatomia muscular, ficha do exercício › Ver no mapa (✕ volta para a ficha).
- [ ] Android, iPhone e computador.

## 00000. Beta 49 — casa, conquistas e corrida
- [ ] **Segunda rodada:** trocar exercício sem nome em comum entre "Equipamento ocupado" e "Prefiro outro"; cartão de etapas e "Músculos trabalhados" na sessão de musculação (toque, Hoje/Semana, feminino/masculino); plano alimentar e casa sem piscar nem subir; tabela de planos sem arrastar; aviso de feriado só com academia ou esteira.
- [ ] **Casa com dois celulares** (contas diferentes): criar o grupo numa conta comum funciona; o outro entra pelo código; mesmo prato, quantidades diferentes; só o administrador troca o prato e tira/acrescenta alimentos; lista "Casa toda" mostra a parte de cada um; PDF da casa; passar a administração; sair.
- [ ] **Conquistas:** conta nova de corredor experiente (tempo recente de 21 km no cadastro) → primeiro registro de 21 km mostra no máximo 5 cartões, com "Primeira atividade no MetaTreino" e "Experiência reconhecida". Conta de iniciante → os primeiros 5 km aparecem como conquista nova.
- [ ] **Desafios:** sem botão "Participar"; "você está participando". Sair do desafio → não volta sozinho. "Medalhas e metas" separa medalhas de desafio das metas do mês.
- [ ] **Corrida 20 ou 30 min:** nenhum treino da semana passa do tempo; treino forte que não cabe vira sessão curta com o motivo.
- [ ] **Trocar exercício:** troque um exercício, depois abra a troca de outro: o que saiu não aparece como sugestão.

## 0000. Beta 44 — uso do dia a dia
- [ ] Cadastro: deslize os temas e solte — o visual muda sozinho; "Continuar" no centro; "Estilo dos ícones" visível sem rolar.
- [ ] Perfil › Aparência: mesmo carrossel, sem setas, sem travar.
- [ ] Registre uma corrida/treino que desbloqueie conquista: ao tocar em Continuar no resumo, aparece a janela das conquistas.
- [ ] Ponto vermelho na aba Desafios até abrir a aba Conquistas.
- [ ] Em Conquistas, abra uma nova e volte: as outras continuam como "novas".
- [ ] Trocar exercício de máquina: "Equipamento ocupado" e "Prefiro outro" mostram ordens diferentes.
- [ ] "Como executar" de Remada na Máquina, Tríceps Coice e Panturrilha no Leg Press.
- [ ] Marque "Não vou treinar hoje" e toque em Registrar: aparece a pergunta para voltar a treinar.

## 000. Beta 43 — acesso e receitas
- [ ] Publique o `firestore.rules` da Beta 43.
- [ ] Conta com e-mail recém-confirmado entra direto (sem "Não foi possível acessar sua conta").
- [ ] Forçando falha (ex.: modo avião depois do login, cache limpo): a tela mostra só a mensagem amigável, "Tentar novamente" e o suporte — nenhum termo técnico nem e-mail.
- [ ] Painel › Diagnóstico de acesso lista a falha (sem e-mail) e o principal consegue apagar.
- [ ] Plano alimentar › "Lanches para sair da rotina": categorias, favoritas, abrir receita, trocar versão, trocar a refeição (Jantar/Almoço/Lanche), "Receita toda".
- [ ] Ative "Sem glúten", "Sem lactose" e "Vegetariano": as receitas que não combinam vão para a lista à parte, com o motivo.
- [ ] "Usar no lugar do jantar" registra; "Voltar ao recomendado" desfaz.
- [ ] Celular pequeno (320–360 px): sem rolagem lateral.

## 00. Beta 42 (parte 2) — cadastro, entrada, exclusão, backup, temas
- [ ] Criar conta com e-mail e senha → confirmar → "Já confirmei": entra sem novo login?
- [ ] Cadastro mostra o aviso dos 30 dias e "Como funciona"? Ao concluir o perfil aparece a data de término?
- [ ] Conta de e-mail → sair → "Continuar com Google" (mesmo e-mail): pede a senha uma vez e entra na MESMA conta?
- [ ] Conta do Google: Perfil › Formas de entrar › Criar senha; depois entrar com e-mail e senha: mesma conta?
- [ ] Painel: excluir um aluno de teste — sem digitar e-mail, sem repetir, painel aberto, seus treinos intactos?
- [ ] Atualizar / entrar de novo no painel: o excluído não reaparece?
- [ ] Backup: restaurar na própria conta (funciona) e em outra conta (recusa).
- [ ] Temas em carrossel; Ametista e Coral como "Premium"; escolha mantida ao reabrir.
- [ ] Ilustrações de Perfil, Histórico, Desafios e Corrida nos temas claro e escuro.
- [ ] Montar um plano no Android: dá para ler cada etapa?

## 00a. Beta 42 — motivo da troca
- [ ] Trocar um exercício com equipamento (ex.: supino na máquina): aparece "Equipamento ocupado"?
- [ ] Trocar um exercício de peso do corpo (ex.: flexão, prancha): aparece só "Alternativa para este grupo muscular", sem a palavra "ocupado"? As opções são do mesmo grupo e os favoritos compatíveis vêm primeiro?
- [ ] Depois de salvar o treino, o Histórico mostra "alternativa para o grupo muscular"?

## 00a. Beta 41 — troca de exercício, favoritos, conquistas e visual (o mais importante desta versão)

**Troca de exercício**
- [ ] Treinos › um exercício › **Trocar**. Aparecem "Mais compatíveis", "Compatíveis" e "Alternativas secundárias"? As primeiras fazem sentido para a academia onde você treina?
- [ ] Alterne "Equipamento ocupado" / "Prefiro outro": a ordem muda para exercícios no mesmo tipo de equipamento?
- [ ] Escolha uma opção: o cartão mostra "Só neste treino", a carga sugerida, **Desfazer** e **Salvar no plano**? Séries e repetições continuam as mesmas?
- [ ] Registre séries no substituto e salve o treino. No Histórico, o detalhe mostra "no lugar de …"?
- [ ] No dia seguinte, o exercício original voltou sozinho ao plano?
- [ ] "Salvar no plano" pede confirmação e a troca passa a valer nos próximos treinos?
- [ ] Calistenia: "Trocar" continua mostrando a progressão da cadeia?

**Favoritos**
- [ ] Biblioteca: a estrela favorita sem abrir a ficha? O filtro **Favoritos** lista só eles?
- [ ] Ficha do exercício e cartão do treino têm a estrela? Abra em outro aparelho: os favoritos aparecem lá?
- [ ] Favorite um exercício compatível: ele aparece primeiro na troca?

**Conquistas e desafio mensal**
- [ ] Ao bater uma conquista no fim do treino, **nenhuma janela abre**? O cartão do Início mostra "Novidade" (parado)?
- [ ] Desafios › Conquistas: as novas entram com animação? Raras/especiais têm brilho discreto? Ao reabrir, não repetem?
- [ ] Abra Conquistas no outro aparelho: as já vistas não aparecem de novo?
- [ ] Na virada do mês (ou depois de dias sem abrir): nada aparece sozinho no Início; ao abrir Conquistas aparece "Desafio mensal encerrado!" uma vez?

**Visual e fluidez**
- [ ] Troque entre os 10 temas: cada um tem cara própria (botões, cartões, barras), sem texto apagado?
- [ ] Fundos decorativos de cada aba: bonitos, discretos, sem cobrir cartões?
- [ ] Janelas, abas e botões: transições suaves? Com "Remover animações" ligado no aparelho, nada anima?
- [ ] Montar um plano novo: a tela de montagem dura uns 2–3 s e termina em "Plano pronto"?
- [ ] Rolagem da Biblioteca, Histórico e Conquistas no Android: fluida?


## 00b. Beta 40 — planos, PDFs e cadastro

**Planos**
- [ ] Conta nova com **Google**: entra direto no cadastro? Perfil mostra "Teste Premium: 30 dias"?
- [ ] Conta nova com **e-mail**: pede para confirmar o e-mail? Depois de confirmar, entra com o teste?
- [ ] Criar conta só com usuário (sem @): o app pede e-mail real ou Google?
- [ ] Painel › conta de teste › **Passar para Gratuito**. No celular dela (reabrindo): aparece o aviso, o tema Premium vira Brasa/Areia e nada some do histórico?
- [ ] Gratuito: musculação e corrida funcionam? Vídeo do exercício abre durante o treino? Biblioteca, plano alimentar e PDFs mostram o aviso Premium com o contato?
- [ ] Gratuito: o Início não pede localização?
- [ ] Painel › **+30 dias**: no celular da pessoa, Premium volta e o tema escolhido também?
- [ ] **Suspender conta** com motivo: a pessoa vê "Conta suspensa" e o motivo? **Desbloquear** devolve o acesso?
- [ ] **Remover administrador**: no celular do administrador secundário, o painel some na hora? A conta continua como aluno?
- [ ] **Excluir conta**: sem a função publicada, o painel diz que nada foi excluído? Com a função (plano Blaze), a conta some também do Authentication?

**PDFs (Premium)**
- [ ] Plano › "Baixar o plano em PDF" (musculação e corrida), Plano alimentar › PDF, Perfil › Relatório: abrem, imprimem legíveis e com as cores do tema?

**Cadastro e treino**
- [ ] Registrar peso: Cancelar fecha sem salvar? Mudar o valor e tocar fora pergunta se quer descartar?
- [ ] Etapa 1: tema e estilo dos ícones juntos? Escolher emojis e terminar o cadastro: os emojis aparecem?
- [ ] Data de nascimento: dia 31, passe por fevereiro e volte para março — o dia continua 31?
- [ ] Altura e peso: aparece o "IMC estimado" discreto?
- [ ] Nível de atividade e objetivo: só a explicação da opção escolhida?
- [ ] Calistenia e Híbrido: o objetivo mostrado bate com a opção marcada? A explicação muda ao trocar?
- [ ] Data de início em branco: a mensagem diz o dia certo do primeiro treino?
- [ ] Corrida › tempo recente: abre o seletor do app (não o do Android)? Confirmar e Cancelar funcionam?
- [ ] Marque "Joelho" nas limitações: o treino de pernas mostra o aviso de adaptação e não tem agachamento livre, afundo nem salto?
- [ ] Corrida com terreno Trilha: as metas aparecem por esforço (sem ritmo por km)? Esteira: aparece a velocidade em km/h?

## 00b. Beta 39 — réguas, evolução e provas

**Réguas por gesto** (celular de verdade: é aqui que a fluidez aparece)
- [ ] Toque na carga de uma série: abre a régua e o teclado **não** abre? Arraste para o lado devagar: o número acompanha o dedo sem travar?
- [ ] Dê um peteleco rápido: a régua continua andando um pouco e para encaixada num valor (sem ficar entre dois traços)?
- [ ] Vibra de leve a cada valor (Android)? Incomoda ou ajuda?
- [ ] "Digitar" abre o teclado numérico e o valor digitado entra certo (ex.: 42,5)?
- [ ] Repetições, peso do corpo (Perfil › Registrar peso), distância e tempo da corrida: tudo pela régua?
- [ ] Campo de texto (assistente, busca da biblioteca, observações): continua abrindo o teclado normal?
- [ ] No computador: arrastar com o mouse, roda do mouse e setas funcionam?

**Datas**
- [ ] Montar plano › Sua semana › "Quando você começa?": escolha uma data, depois toque no **×**. A data some?
- [ ] Abra de novo e use **Sem data**. O plano criado sem data começa hoje?
- [ ] Na corrida: data de início, data e horário da prova também apagam?
- [ ] Na régua de data, vá para 31 de janeiro e passe para fevereiro: o dia vira 28 (ou 29)?

**Evolução de nível** (só aparece com semanas de treino de verdade: talvez não dê para ver nesta rodada)
- [ ] Se aparecer o cartão "Pronto para o nível…": "Por quê?" mostra os critérios? "Continuar como está" some com o cartão e não volta nos dias seguintes?
- [ ] Pergunte ao assistente "quero subir de nível": ele explica o que falta (ou mostra a proposta)?
- [ ] Diga "o treino está fácil demais": ele anota e explica que só isso não basta?

**Provas** (com uma prova cadastrada perto)
- [ ] Faltando poucos dias, o assistente chama com o aviso da prova uma vez só no dia, e o texto combina com a distância?
- [ ] No dia seguinte à prova: aparece "Como foi a prova?" e o registro entra como prova (🏅 no Histórico)?

**Começar do zero e o assistente** (conta de teste)
- [ ] Converse com o assistente, faça Começar do zero e o cadastro novo. No Início, o assistente se apresenta de novo com o nome e o plano novos, e nada da conversa antiga aparece?

## 0. Beta 38 — primeiro acesso

**A. Conta nova** (crie uma conta de teste ou use uma liberada só para isso)
- [ ] Logo depois de entrar: aparece "Etapa 1 de 10", **sem** a barra de abas e **sem** o botão do assistente?
- [ ] Os 8 temas aparecem com miniatura. O **Areia** tem a etiqueta "Sugerido", mas não vem marcado. Toque em dois temas diferentes: a tela inteira muda na hora?
- [ ] Toque em Continuar sem preencher o nome: aparece o aviso na própria etapa e ela não avança?
- [ ] Preencha a etapa 2, avance, toque em **Voltar**: o que você digitou continua lá?
- [ ] Na escolha da modalidade (etapa 5), toque em **← Voltar**: volta para o objetivo com a resposta marcada?
- [ ] Musculação → etapa 6: o objetivo aparece já preenchido ("Objetivo do plano: …") com o botão **Alterar**, sem perguntar de novo?
- [ ] Escolha **Híbrido**: só existe UMA pergunta de objetivo?
- [ ] Etapa 7, "Escolher meus equipamentos": cada aparelho tem um desenho que parece o aparelho de verdade? Algum ficou estranho? (mande print)
- [ ] Etapa 8: marque 4 dias por semana e só 2 dias da semana → Continuar: aparece "Selecione exatamente 4 dias da semana"?
- [ ] Etapa 9 (Híbrido, com 60 min por sessão): o texto do nível diz "até 60 min" e não mostra outra estimativa de tempo?
- [ ] Etapa 10 (Revisão): tudo o que você escolheu aparece? Toque em **Alterar** em "Você", mude o nome, avance: volta direto para a revisão, sem perder o resto?
- [ ] **Criar meu plano**: a tela de montagem usa as cores do tema escolhido e ícones (sem emojis grandes)? Ao chegar no Início, **não** aparece o aviso "Semana nova: troquei os acessórios…"?
- [ ] Depois do plano: abas e assistente aparecem e funcionam (peça "abrir desafios")?
- [ ] Os treinos do Híbrido ficaram com no máximo uns 65 min (Treinos → cada dia)?
- [ ] Com "Escolher meus equipamentos": os exercícios do plano usam os aparelhos que você marcou (antes vinha só peso do corpo)?

**B. Antes de terminar o cadastro, tente "furar"** (com a conta nova, em qualquer etapa)
- [ ] Não existe botão do assistente nem barra de abas em nenhuma etapa.
- [ ] Feche e abra o app no meio do cadastro: ele volta para o cadastro (e não para o Início)?

**C. Começar do zero** (se puder, numa conta de teste com alguns treinos — **apaga o histórico dessa conta**)
- [ ] Perfil → Começar do zero → a confirmação diz o que é apagado e o que fica?
- [ ] Depois: volta para a Etapa 1, com o seu tema atual marcado (não troca sozinho para o Areia)?
- [ ] Os campos vêm em branco (nada da configuração anterior)?
- [ ] O assistente e as abas ficam bloqueados até criar o plano novo?
- [ ] Monte um plano de **corrida**: o mapa ilustrativo aparece no topo e o percurso colorido avança a cada etapa?
- [ ] Depois do plano novo: o tema continua o mesmo? Áudio dos vídeos e organização do Início continuam como você deixou?

**D. Conta do dia a dia (não use "Começar do zero" nela)**
- [ ] Abriu direto no Início, com tudo como antes (tema, histórico, plano)?
- [ ] Perfil: o IMC aparece como número (não "NaN")?

## 1. Instalação, atualização e modo avião
- [ ] O app atualizou sozinho para a **Beta 39** (Perfil → rodapé), sem tocar em nenhum botão?
- [ ] Fechar e abrir de novo: entrou direto, sem pedir login?
- [ ] **Logo depois de atualizar**, ligue o modo avião, feche o app de vez e abra de novo. Ele abre e mostra os treinos? (Na Beta 32 este caso podia abrir em branco.)
- [ ] Ainda no modo avião: registre 2 séries e salve o treino. Desligue o modo avião. O treino aparece no Histórico de outro aparelho (ou depois de sair e entrar)?

## 2. Cronômetro de descanso (o mais importante desta versão)
- [ ] Abra o treino de hoje, registre uma série e toque em "+ Nova série". O descanso começa com o tempo do exercício?
- [ ] O descanso de um exercício principal (supino, agachamento) é maior que o de um acessório (elevação lateral, abdominal)? *(Vale para planos novos ou corrigidos: veja o item 5.)*
- [ ] Toque em **+15s**, **−15s**, **Pausar** e **Continuar**. O tempo responde certo e nunca fica negativo?
- [ ] Com o descanso rodando, **bloqueie a tela** por uns 40 s e desbloqueie. O tempo restante está certo (não parou nem atrasou)?
- [ ] Deixe o descanso acabar **com a tela bloqueada**. O som tocou? Vibrou? (Anote: Android/iPhone, modo silencioso ligado ou não.)
- [ ] Deixe acabar com o app aberto: tocou e vibrou **uma vez só**?
- [ ] Perfil → Som do cronômetro → **Sem som**. Faça um descanso: não toca nada? Feche e abra o app: continua sem som?
- [ ] Mesma tela → **Sem vibrar**: o celular não vibra no fim?
- [ ] Inicie um descanso, feche o app de vez e abra de novo em seguida. O cronômetro volta com o tempo certo?

## 3. Tela ligada durante o treino
- [ ] Abra o treino de hoje e deixe o celular parado na ficha por mais tempo que o "desligar tela" do aparelho. **A tela continuou acesa?**
- [ ] Vá para a aba Início e espere: a tela apaga normalmente?
- [ ] Volte para Treinos: a tela volta a ficar acesa?
- [ ] Minimize o app no meio do treino e volte: continua acesa?
- [ ] Salve o treino: depois disso, a tela apaga normalmente?

## 4. Celular e computador (Beta 34 — o mais importante desta versão)
- [ ] Publique o `firestore.rules` novo **antes** deste teste.
- [ ] Entre no computador do jeito que costuma entrar (se no celular é Google, teste também com e-mail e senha). O Histórico do computador mostra **os mesmos treinos** do celular? (Musculação e corrida ficam em abas diferentes do Histórico: confira as duas.)
- [ ] Perfil → Conta e dados → **Sincronização entre aparelhos**: aparece "unificado" se você já entrou de duas formas? A última gravação confirmada é recente?
- [ ] Com os dois abertos: registre uma corrida no computador. Em poucos segundos ela aparece no celular?
- [ ] Mude o apelido no celular (Editar dados pessoais). Aparece no computador?
- [ ] Salve um treino de musculação no celular. Os totais (Progresso) e as conquistas ficam iguais nos dois?
- [ ] Ligue o modo avião no celular, registre algo, registre outra coisa no computador, desligue o modo avião. Os dois registros aparecem nos dois aparelhos, sem duplicar?
- [ ] Exclua um treino num aparelho. Ele **não volta** depois de abrir o outro?
- [ ] Saia da conta no computador e entre de novo: tudo volta?

## 4a. Revisão da Beta 34
- [ ] Abra um exercício com carga: o 1º toque ("+ Registrar a 1ª série") **não** inicia o descanso? Depois de fazer a série, "+ Nova série" inicia o descanso uma vez só?
- [ ] O descanso do agachamento/supino é maior que o da elevação lateral ou do abdominal?
- [ ] Flexão de braço ou barra fixa: aparece só "Repetições" (sem peso)? "+ Usei carga extra" mostra a coluna de carga?
- [ ] Corrida → Semana com menos tempo: escolha menos dias. Aparece "Como fica a semana" antes de aplicar? Depois de aplicar, a semana muda na hora?
- [ ] Segure o dedo num botão ou numa aba: não aparece o menu de copiar? Segure num texto da ficha: dá para selecionar?
- [ ] Na ficha de um exercício com créditos, eles aparecem no fim, depois de "Erro comum"?

## 4e. Beta 37
- [ ] Perfil: abra um grupo, feche o app (tire da lista de recentes) e abra de novo — o grupo está fechado?
- [ ] Treino com Cadeira Abdutora/glúteo médio: aparece só um grupo "Glúteos"?
- [ ] "Ver como fazer" num exercício com vídeo vertical: sem o logotipo "Shorts", sem título grande e sem legenda?
- [ ] Corrida: o cartão do treino e o aviso de progresso mostram o mesmo estágio?

## 4d. Beta 36 — acabamento
- [ ] Início de manhã, de dia, no fim da tarde e à noite: o sol ou a lua aparecem inteiros, à direita da saudação, sem nada por cima? Com chuva ou nublado aparecem nuvens?
- [ ] Toque na sua foto (no alto, à direita): abre o Perfil?
- [ ] Desafios em todos os temas, principalmente AMOLED: a medalha do topo aparece e não cruza a bandeira do desafio?
- [ ] Treinos → abra um exercício: o descanso **não** começa ao abrir nem ao tocar "+ Registrar a 1ª série". Preencha e toque em **✓**: o descanso começa. Na última série prevista, o ✓ **não** abre descanso.
- [ ] Desligue "Iniciar o descanso sozinho…": ao concluir, aparece o botão **Iniciar descanso**?
- [ ] Compartilhe 3 conquistas diferentes seguidas (abrir, fechar, abrir outra): sempre a central nova?
- [ ] Central de compartilhamento: Faixa + "Mostrar meu primeiro nome" — o nome fica dentro da faixa, centralizado, em Stories, Feed e Quadrado?
- [ ] Botão redondo do assistente bem visível em todos os temas (principalmente Clássico e Vinho)?
- [ ] Segure o dedo no clima, na semana e nos cartões do Início: **não** abre o menu de copiar. Na conversa do assistente, ainda dá para copiar?
- [ ] Role todas as abas até o fim: rolagem fluida, com o efeito de fim de tela do Android e sem recarregar a página ao puxar para baixo?

## 4c. Correções da Beta 35
- [ ] Troque os dias de musculação no **celular**. Abra o **computador**: os dias e treinos novos aparecem lá? Registre algo no computador e confira que o celular **não** volta ao plano antigo.
- [ ] Com plano de corrida, marque **dor no joelho** (Perfil ou assistente). Abra um treino: os blocos agora descrevem **caminhada** (não tiros nem ritmo)? Tire a dor: o treino original volta?
- [ ] Musculação com **3 dias alternados** (ex.: seg/qua/sex): os treinos são Superior · Inferior + Core · Corpo inteiro? Algum passa de ~90 min?
- [ ] Assistente → limpar conversa: pede confirmação? (O mesmo vale para excluir sugestão e bloquear aluno no painel.)
- [ ] Com uma janela aberta, quando aparece um aviso, ele fica **visível no topo** (não atrás da janela)?
- [ ] Desafio temático com duas formas de login (Google e e-mail/senha): você aparece **uma vez só** na lista de participantes?
- [ ] Textos do app: aparecem "para" e "vamos" (não "pra" e "bora")?

## 4b. Vídeos e créditos
- [ ] Abra um exercício com vídeo (no Treino e na Biblioteca). O vídeo aparece sem a barra do YouTube, com os controles do MetaTreino embaixo? Pausar, velocidade, volume e a barra de posição funcionam?
- [ ] Ao terminar, o vídeo recomeça sozinho (sem sugestões)? Tocar na imagem não abre o YouTube?
- [ ] Anote se o título do YouTube aparece no começo ou ao pausar (limitação do YouTube).
- [ ] Painel → Vídeos → Parceiros e créditos: cadastre um parceiro de teste, marque 2 vídeos e deixe o WhatsApp desmarcado. Na ficha do aluno aparecem nome e Instagram, **sem** o telefone?
- [ ] Marque "Biblioteca" para esse parceiro: aparece a linha "Vídeo: Nome" na lista da Biblioteca?
- [ ] Edite (tire o Instagram) e depois exclua o parceiro. O vídeo continua abrindo normalmente?

## 5. Fichas de musculação
- [ ] Ao abrir o app, apareceu "Revisei a montagem dos seus treinos…"? (Só aparece uma vez e só se o plano precisava de ajuste.)
- [ ] Em Treinos, cada grupo começa por um exercício principal (peito: supino ou flexão; costas: puxada; pernas: agachamento ou leg press)?
- [ ] Os exercícios que você já fazia como principais (e as cargas) continuam lá? As trocas feitas à mão continuam?
- [ ] Crie um plano novo (Perfil → Meu plano → refazer) com o seu equipamento. Faz sentido para você como treinador? Algo repetido ou fora de lugar?

## 6. Corrida
- [ ] Registre uma corrida com tempo e distância. O ritmo saiu certo (nunca "x:60/km")?
- [ ] Edite a distância no Histórico usando vírgula (ex.: 5,2). Salvou certo?
- [ ] Se tiver prova marcada: na semana depois da prova, o plano é de recuperação (sem longão forte nem ritmo de prova)?

## 7. Início, Histórico e Progresso
- [ ] Antes de treinar hoje, a **sequência** no Início mostra os dias até ontem (não "0 dias")?
- [ ] O card do Início não diz "seu próximo treino é amanhã" quando o treino de hoje ainda não foi feito?
- [ ] Histórico: os números de página funcionam? Os detalhes abrem?
- [ ] Progresso → Desempenho e Recordes abrem sem demora?

## 8. Painel do administrador (só para você)
- [ ] A lista de alunos e o perfil de um aluno abrem normalmente, com nome, foto e WhatsApp?
- [ ] Ajustar dias, bloquear/reativar e remover um aluno de teste continuam funcionando?

## 9. Aparência
- [ ] Troque para cada tema (Zepp, Aurora, Clássico, Oceano, Claro, AMOLED, Rubi, Areia). Algum texto ficou ilegível? O cronômetro de descanso combina com o tema?
- [ ] Algo ficou cortado ou fora da tela (principalmente em celular pequeno)?
- [ ] No computador: Tab percorre os botões com um contorno visível?

## O que mandar para o treinador
Modelo do celular · sistema · o que testou · o que deu errado (com print) · o que achou confuso.
