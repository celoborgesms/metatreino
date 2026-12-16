# Vídeos automáticos — como criar a chave da YouTube Data API v3 (RC34)

O MetaTreino busca sozinho uma demonstração para exercício sem vídeo cadastrado,
mas **nenhuma chave vai no código**. A chave fica em `config/youtube` no
Firestore, cadastrada pelo painel de vídeos do admin. Sem chave, nada quebra:
fica o botão de busca manual que já existia.

## Passo a passo (uma vez só, ~5 minutos)

1. Acesse o [Google Cloud Console](https://console.cloud.google.com/) com a
   conta do MetaTreino e crie (ou escolha) um projeto, ex.: `metatreino`.
2. Em **APIs e serviços → Biblioteca**, procure **YouTube Data API v3** e
   clique em **Ativar**.
3. Em **APIs e serviços → Credenciais → Criar credenciais → Chave de API**.
4. Clique na chave criada para editar as restrições (**obrigatório**):
   - **Restrições de aplicativo:** Sites (referenciadores HTTP) → adicione
     `metatreino.app/*` (e, se usar endereço de teste, o dele também).
   - **Restrições de API:** Restringir chave → marque só **YouTube Data API v3**.
   - Salve. Chave sem restrição **não** deve ser usada: qualquer pessoa poderia
     gastar a sua cota.
5. Copie a chave, abra o MetaTreino como administrador → **Painel → Vídeos dos
   exercícios** → cole no campo “Chave da YouTube Data API v3” → **Salvar chave**.
   Ela é gravada em `config/youtube` (leitura para alunos logados, escrita só
   admin, pelas regras atuais de `config`).

## Cota (plano grátis da API)

- A cota padrão é **10.000 unidades/dia**. Cada `search.list` custa **100**
  (as consultas de duração/inscritos custam 1 cada). Ou seja: ~90 exercícios
  novos por dia, no pior caso, para o app inteiro.
- O app limita **40 buscas/dia por aparelho** (campo `limiteDiario` em
  `config/youtube`, ajustável no Console do Firestore) e busca **um exercício
  por vez**, só quando o aluno abre a ficha de um exercício sem vídeo.
- O vídeo escolhido é salvo em `videosAutomaticos/{exercicio}` marcado
  `automatico: true` — depois disso, ninguém busca de novo aquele exercício.
  Para essa gravação valer para todos, publique a regra separada em
  `firestore-regras-rc34-videos.rules`. Sem ela, o automático fica no cache do
  aparelho de quem buscou.
- Se a cota acabar ou nenhum vídeo bom aparecer, o aluno vê o aviso discreto de
  sempre, com o botão **Buscar vídeo no YouTube** (manual). O app nunca
  redireciona sozinho para fora.

## Controle do administrador

No painel de vídeos, automático aparece com selo **automático**, título e canal:

- **Aprovar** → vira vídeo oficial (`videosExercicios`) e passa a vencer sempre.
- **Remover automático** → marca removido e ele não volta sozinho.
- **Trocar** → cole o seu link no campo do exercício e salve: o vídeo do admin
  sempre vence o automático, em qualquer aparelho.
