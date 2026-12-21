> **ARQUIVADO a partir da RC 36.9.** O MetaTreino não usa mais este servidor: a chave de cada aluno fica
> cifrada no próprio aparelho e o app fala direto com o provedor (veja `docs/COMO-LIGAR-A-IA.md`).
> Esta pasta fica só como referência e **não precisa ser publicada**.

# Servidor de IA do MetaTreino (Cloudflare Workers)

Este servidor guarda a chave de API de cada aluno **cifrada**. Ele confere o login do Firebase e faz a chamada ao provedor (Gemini, OpenAI, Claude ou DeepSeek). A chave nunca volta para o aparelho e nunca fica no GitHub, no `localStorage` ou no Firestore.

Não há nada publicado. Os passos abaixo são para quando você decidir publicar.

## Como funciona

1. O app manda o *ID token* do Firebase (o login) e o pedido.
2. O Worker confere a assinatura do login com as chaves públicas do Google, o projeto e a validade. O UID usado é **só** o do login. Não existe rota que aceite um UID vindo do app.
3. Cada aluno tem o seu *Durable Object* (nome = UID). Ali ficam a chave cifrada (AES-256-GCM, com o UID e o provedor amarrados à cifra), o modelo, as permissões, os limites e o consumo.
4. A chave é decifrada na memória só durante a chamada ao provedor.
5. A resposta volta sem a chave, e os logs só registram rota, status e código do erro.

## Publicar (uma vez)

Pré-requisitos: Node 20 ou mais novo e uma conta gratuita na Cloudflare.

```
cd servidor-ia
npx wrangler login
npm run gerar-chave-mestra            # mostra 32 bytes em base64; guarde fora do GitHub
npx wrangler secret put MASTER_KEY    # cole o valor gerado
```

Em `wrangler.toml`, preencha `FIREBASE_PROJECT_ID` com o `projectId` do `firebaseConfig` do app. Confira também `ORIGENS_PERMITIDAS` (o site do app).

```
npm test                              # 30 testes, sem internet
npx wrangler deploy
```

O endereço publicado (`https://metatreino-ia.<sua-conta>.workers.dev`) vai em `SERVIDOR_PADRAO`, no arquivo `fonte/app-plus/9999999-rc367-a-ia-cliente.js`. Depois disso, rode `python3 fonte/montar.py` e publique o app. Enquanto o endereço estiver vazio, a tela de IA mostra "Ainda não disponível".

## Trocar a chave-mestra

```
npx wrangler secret put MASTER_KEY_ANTERIOR   # o valor ATUAL
npx wrangler secret put MASTER_KEY            # o valor NOVO
```

Cada cofre é regravado com a chave nova na próxima vez que o aluno usar a IA. Depois de algumas semanas, apague `MASTER_KEY_ANTERIOR`.

**Se a `MASTER_KEY` se perder, nenhuma chave salva abre mais.** Os alunos precisam conectar de novo. Os treinos não são afetados.

## App Check (opcional, recomendado depois)

Ative o App Check no Firebase para o site do app. Depois, em `wrangler.toml`, use `EXIGIR_APP_CHECK = "1"` e `FIREBASE_PROJECT_NUMBER`. Com isso, só o app publicado consegue chamar o servidor, mesmo com um login válido.

## Custos

- **Cloudflare, plano gratuito:** 100 mil requisições por dia. Quando o limite é atingido, ele para em vez de cobrar.
- **Provedor de IA:** pago pelo aluno, direto na conta dele.
- **Estimativa de custo:** `src/precos.js` começa vazio, de propósito. Preencha com os preços oficiais e a data de conferência, ou use a variável `PRECOS_JSON`. Sem preço, o app mostra só os tokens.

## Conferência de segurança

- [ ] `grep -rn "sk-\|AIza\|sk-ant-" ../app.js ../app-plus.js ../index.html ../fonte` não acha chave de aluno. O único `AIza…` esperado é o `apiKey` do `firebaseConfig`, que é público por natureza e protegido pelas regras do Firestore.
- [ ] `MASTER_KEY` está só em `wrangler secret`, nunca em arquivo.
- [ ] `ORIGENS_PERMITIDAS` tem só o site do app.
- [ ] `npm test` passa (inclui os testes "aluno A não alcança B", "sem login" e "a chave não aparece em resposta, log ou armazenamento").
- [ ] Teste real: conecte com uma chave sua, troque o modelo, converse, desconecte e exclua.

## Acrescentar um provedor

Crie `src/provedores/<nome>.js` no mesmo formato dos outros (`listarModelos` e `conversar`, com erros traduzidos por `traduzir`). Registre em `src/provedores/index.js` e crie os testes simulados. O app e o Meta Assistente não mudam.
