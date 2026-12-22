# Publicar a RC 36.5 no GitHub Pages

O ZIP traz a pasta `metatreino/` pronta para substituir o conteúdo do repositório.

## Pelo computador (recomendado)

1. Baixe uma cópia do repositório atual como backup (o ZIP também traz `backup-rc35.13.zip`).
2. Apague o conteúdo atual do repositório local (menos a pasta `.git`) e copie para lá tudo o
   que está dentro de `metatreino/`.
3. Confira antes de enviar: `python3 fonte/montar.py --conferir app-plus.js` → "IDÊNTICO".
4. `git add -A && git commit -m "MetaTreino 2027 RC 36.5" && git push`.

## Pelo celular (site do GitHub)

O mínimo para o app funcionar é subir **juntos**, na raiz, estes 4 arquivos (a versão precisa
ser igual nos quatro, senão o celular não atualiza sozinho):

- `index.html`, `app.js`, `app-plus.js`, `service-worker.js`

E a pasta `conheca/` inteira (`index.html` e `img/`). Na pasta `conheca/img/`, apague
`vetor.webp` (não é mais usado). Na raiz, `RELATORIO-RC35.12.md` pode ser apagado (fica a
cópia em `docs/`).

`fonte/`, `testes/` e `docs/` não afetam o site, mas mantenha-os atualizados: são o
código-fonte. Sem eles, a próxima manutenção volta a ter "compilado diferente da fonte".

## Firebase

Nada a publicar. Veja `FIREBASE/LEIA-FIREBASE.md` no ZIP.

## Depois de publicar (no celular)

1. Abra o app e confira o rodapé do Perfil: **2027 RC 36.5**.
2. Início: cartão de recuperação; ícone do Meta Assistente ao lado do sino.
3. Faça o check-in e veja a nota mudar; abra Detalhes e toque num músculo do mapa.
4. Configurações › Notificações: o texto não deve alternar.
5. Perfil › Acesso rápido › Notificações e som › voltar → deve voltar ao Perfil.
6. Treino em dupla (dois celulares): organizar, treinar, desfazer → dias feitos continuam feitos.
7. Biblioteca: busque "puxada alta", "rdl", "bumbum".
8. Progresso: calendário com filtros; toque num dia.
9. metatreino.app/conheca: capturas novas, sem o chat.

## Voltar à versão anterior

Suba de novo o conteúdo de `backup-rc35.13.zip` (os mesmos arquivos). Os dados dos alunos
não mudam: as chaves novas (`notif`, `recup`, `assist`) são ignoradas pela 35.13.
