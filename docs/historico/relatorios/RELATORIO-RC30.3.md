# MetaTreino 2027 RC 30.3 — fotos na Comunidade sem pagar nada

Base: RC 30.2. Os ZIPs anteriores (RC 30, 30.1, 30.2 e as RC 29) ficam intactos para voltar atrás.
Testes: tudo rodou num navegador simulado, com o Firebase simulado e o modelo das regras em JavaScript. **Não rodou** no Android, no Firebase real nem no emulador oficial.

## O que entrou
1. **Foto na publicação (opcional):**
   - Ao compartilhar uma atividade, aparece o botão "Adicionar uma foto".
   - O celular reduz a foto para no máximo 640 px e no máximo 60 mil caracteres (~45 KB). Uma foto de câmera de 1,8 MB ficou com ~17 KB.
   - A foto é guardada no Firestore em `posts/{id}/foto/f`.
   - Ela fica visível por **7 dias** e depois some; a publicação continua, sem a foto.
   - Tocar na foto amplia e mostra em quantos dias ela some.
2. **Foto do perfil na Comunidade (opcional):**
   - Fica em Configurações › Privacidade e comunidade › "Foto do perfil na comunidade".
   - Usa a foto do perfil que o app já tinha, reduzida para ~96 px, em `perfis/{uid}/foto/a`.
   - Se a pessoa troca ou tira a foto do perfil do app, a da Comunidade acompanha.
   - Quem foi bloqueado não vê. Vale para qualquer forma de login; por isso a foto do Google não foi necessária.
3. **Limites conferidos no servidor:**
   - 1 foto por publicação e no máximo **5 fotos por pessoa por dia**.
   - Só imagem JPEG/WebP, dentro do tamanho máximo.
   - A foto vencida não pode mais ser lida, e qualquer conta pode apagá-la.
4. **Limpeza sem TTL:** a exclusão automática do Firestore (TTL) só funciona com faturamento ativado, então quem apaga é o app:
   - a autora apaga as próprias fotos vencidas, uma vez por dia;
   - quem vê no feed uma publicação com foto vencida apaga a foto, uma vez por aparelho;
   - apagar a publicação ou sair da comunidade apaga as fotos junto.
5. **Economia:**
   - Cada foto é baixada **uma vez por aparelho** (fica guardada no celular por 8 dias) e só quando aparece na tela.
   - A foto do perfil é baixada no máximo uma vez por dia por pessoa.
6. **Interruptor:** o documento `config/comunidade` com `fotos:false`, criado no Console, desliga o envio e o carregamento de fotos para todos. O passo a passo está em `COMUNIDADE-ATIVACAO.md`.

## Correção de segurança encontrada no caminho
Nas regras da RC 30, a pessoa podia **apagar o próprio documento de limites** (`limites/{uid}`), e isso zerava o limite de 1 publicação por minuto e de 1 comentário a cada 5 s. Agora ninguém apaga esse documento. Ele só guarda horários e contadores, sem dado pessoal, e fica mesmo depois de a pessoa sair da comunidade.

## O plano grátis dá conta? (estimativas)
Limites grátis do Firestore: 1 GB guardado; 50 mil leituras, 20 mil gravações e 20 mil exclusões por dia; 10 GB de tráfego de saída por mês. Esses limites valem para o **app inteiro**, não só para a Comunidade.

| Situação | Guardado (só 7 dias de fotos) | Tráfego por mês |
|---|---|---|
| Família, 6 pessoas, 1 foto/dia cada, cada foto vista por 5 pessoas | ~1,3 MB | ~25 MB |
| 100 pessoas, 1 foto/dia, vista por 20 | ~21 MB | ~1,8 GB |
| 500 pessoas, 1 foto/dia, vista por 20 | ~105 MB | ~9 GB (encosta no limite) |
| Pior caso: todo mundo no máximo de 5/dia | ~1,5 MB por pessoa | depende de quantos veem |

Conta usada: foto de ~30 KB, baixada uma vez por pessoa que vê.
- **Armazenamento** não é o problema: as fotos se renovam a cada 7 dias.
- **O limite que aperta primeiro é o tráfego de saída**, a partir de algumas centenas de pessoas postando todo dia.
- No plano grátis não existe cobrança, mas, ao passar do limite, o Firestore para de responder até a cota renovar, e isso pararia o app todo. Por isso existe o interruptor; acompanhe o uso em Console › Firestore › Uso.
- **Para a família, sobra muito.**

## Regras
- O arquivo inteiro para colar é `firestore-regras-completas-rc30.3.rules`. Ele substitui o `firestore-regras-completas-rc30.1.rules` (use só o novo).
- As suas regras Beta 49 continuam idênticas; só o título mudou.
- O teste do emulador (`testes/rc30-regras-social.emulador.test.js`) ganhou um caso completo de fotos. Ele **não foi executado**.

Um ponto para observar no Firebase real: publicar com foto avalia várias regras no mesmo lote. O Firestore limita a 20 o número de leituras de outros documentos por pedido, e ficamos perto disso. Se publicar **com foto** der erro de permissão e **sem foto** funcionar, anote e me mande.

## Testes
Ver `RESULTADOS-TESTES-RC30.3.txt`. Bateria nova `testes/rc303-fotos.py`: 22 verificações.

## Voltar atrás
- Publique o `MetaTreino-2027-RC30.2.zip`. As fotos já enviadas continuam no Firestore até vencer, mas a RC 30.2 não as mostra.
- Se as regras da 30.3 já estiverem publicadas, a 30.2 funciona com elas (o que mudou nas regras só acrescenta campos opcionais). A única diferença: ao sair da comunidade, a 30.2 tenta apagar o documento de limites, as regras recusam em silêncio (o app ignora esse erro) e o resto da saída acontece normalmente.
