# Relatório — MetaTreino 2027 RC 36.9: IA sem servidor + Etapa D

Base: RC 36.8 (preservada em `backup-rc36.8.zip`). Firebase: nenhuma mudança nas regras.

## Arquitetura nova
- **Sem servidor.** As rotas que antes iam ao Worker (/ia/estado, /ia/conectar, /ia/conversar…) agora são atendidas
  dentro do aparelho por `MTIALocal` (`fonte/app-plus/9999999-rc369-a-ia-local.js`). A tela e a conversa da 36.7 seguem iguais.
- **Chave no aparelho, cifrada.** IndexedDB `mt-ia-cofre`; AES-256-GCM; a chave que cifra é um `CryptoKey` com
  `extractable:false` gerado no próprio navegador; UID e provedor como dados associados. Uma chave por conta.
- **Nunca** em `state` (que sincroniza com o Firestore), localStorage, sessionStorage, Firebase, GitHub, console ou erros.
- **Chamada direta** só para 4 endereços fixos no código (Gemini, Anthropic, OpenAI, DeepSeek), `credentials:'omit'`,
  `referrerPolicy:'no-referrer'`. Gemini: chave no cabeçalho `x-goog-api-key` (nunca na URL). Claude: cabeçalho
  `anthropic-dangerous-direct-browser-access: true`.
- O service worker não intercepta esses endereços (já ignorava hosts externos).
- Limites por minuto/dia contados no aparelho. Orçamento em dólar removido da tela (o app não conhece o preço);
  a tela orienta definir o limite de gasto no site do provedor.
- `servidor-ia/` fica arquivado (não precisa ser publicado). `ia_e2e.py` antigo renomeado para `*_arquivado.py`.

## Situação por provedor
| Provedor | Navegador (CORS) | No app |
|---|---|---|
| Gemini | aceito (documentação oficial) | suportado; recomendado (plano grátis) |
| Claude | aceito com o cabeçalho de acesso direto | suportado |
| OpenAI | fontes divergentes | "em teste"; se bloquear, mensagem clara e nada é guardado |
| DeepSeek | fontes divergentes | "em teste"; idem |

## Etapa D — sugestões com Aplicar/Desfazer (`9999999-rc369-b-ia-propostas.js`)
- `trocar_exercicio`: só aplica se o exercício novo estiver entre as alternativas **compatíveis** calculadas pelo
  MetaTreino (`mtCandidatosTroca`). Exercício inexistente no plano ou incompatível → só texto, com o motivo.
- `ajustar_series`: 1–10 séries; repetições 8, 8-12 ou 20-30s.
- `descanso`: só informativo. (O tipo `ficha` saiu das instruções da IA.)
- Aplicar → cartão mostra **antes → depois** → Confirmar. Guarda o estado anterior exato em `state.iaAplicadas`
  (20 últimas, sem conteúdo da conversa). Desfazer só se o exercício ainda for o que a IA colocou.
- O resumo enviado à IA agora inclui a ficha atual com os nomes exatos (para as trocas baterem).

## Testes
- **IA no aparelho (navegador real, provedores SIMULADOS por interceptação): 35/35** — `testes/ia/ia_aparelho_e2e.py`:
  sem chave; chave errada não grava; Gemini conecta/modelos/cabeçalho; chave ausente de localStorage, sessionStorage,
  state, Firestore simulado, console e histórico; IndexedDB só cifrado e CryptoKey não exportável; conversa direta;
  Etapa D (aplicar, confirmar, desfazer idêntico, incompatível bloqueado, séries); cofre reabre; outra conta no mesmo
  aparelho sem chave; Claude com o cabeçalho; OpenAI bloqueada → mensagem clara; DeepSeek; offline; excluir apaga tudo.
- Node (lógica do app): 28 arquivos sem falhas. Servidor arquivado: 30/30 (continua íntegro, não é usado).
- Regressão de telas: 270, 0 problemas. /conheca 33/33. Recarga offline ok (cache `metatreino-2027-rc.36.9`).

## NÃO testado (e por quê)
- **Nenhuma chamada a um provedor real.** Este ambiente bloqueia esses sites. O teste decisivo é o aluno (ou você)
  colar uma chave real do Gemini no celular. Se der erro, a mensagem do app diz o motivo.
- OpenAI e DeepSeek reais pelo navegador: incerto até alguém testar com chave real.
