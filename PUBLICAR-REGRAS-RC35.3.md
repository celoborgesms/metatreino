# Publicar regras RC 35.3 — contador de comentários da Comunidade

**Antes de qualquer coisa: guarde uma cópia das regras atuais do Console.** Se algo der
errado, é essa cópia que volta.

Sem publicar estas regras, o app continua funcionando: comentar, responder, apagar e
publicar não quebram. Só o contador de comentários fica best-effort (cache no aparelho e
“—” em post antigo até abrir os comentários). Com as regras, o contador fica compartilhado
para todos sem carregar os comentários de cada publicação do feed.

## Caminho recomendado: arquivo completo

1. Abra as regras do projeto:
   https://console.firebase.google.com/project/meu-treino-inteligente/firestore/rules
2. Copie tudo que está lá e guarde como cópia de segurança.
3. Substitua pelo conteúdo inteiro de `firestore-regras-completas-rc35.3.rules`
   (neste ZIP) e clique em **Publicar**.
4. Esse arquivo é o das regras completas RC34 já preparadas (RC33 + `videosAutomaticos`)
   com somente o acréscimo do contador de comentários. Nenhuma outra permissão muda.

## O que muda, em linguagem simples

- Publicação nova pode nascer com `comentariosTotal: 0`.
- Quem pode ler a publicação só pode andar o contador de 1 em 1: +1 ao comentar/responder,
  −1 ao apagar, nunca abaixo de zero.
- Autor da publicação e admin podem sincronizar o total exato ao abrir os comentários
  (é assim que post antigo ganha o número certo).
- Ninguém ganha acesso a comentário, publicação ou dado que já não podia ler.

## Conferência depois de publicar

1. Abra a Comunidade e confira curtidas e comentários no cartão de uma publicação.
2. Comente em uma publicação de outra pessoa: o número sobe na hora e continua certo ao
   sair e voltar ao feed.
3. Apague o comentário: o número desce e nunca fica negativo.
4. Abra os comentários de uma publicação antiga com “—”: o número exato aparece no cartão.
