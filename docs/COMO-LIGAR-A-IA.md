# Como ligar a IA no MetaTreino (RC 36.9 em diante)

Não precisa de computador, servidor, Cloudflare nem nada técnico.
**Cada aluno coloca a própria chave no celular e já pode conversar.** O dono do app não paga nada.

## Passo a passo do aluno (celular, ~3 minutos)

O jeito mais fácil e **gratuito** é o **Gemini** (Google):

1. No navegador do celular, abra **aistudio.google.com/app/apikey** e entre com a conta Google.
2. Toque em **Criar chave de API** (Create API key). Se pedir, escolha ou crie um projeto.
3. Toque em **Copiar** ao lado da chave (ela começa com `AIza…`).
4. Abra o MetaTreino → **Perfil** → **engrenagem (Configurações)** → **Inteligência Artificial**.
5. Deixe **Gemini** escolhido, toque em **Colar** e depois em **Testar e conectar**.
6. Apareceu "Conectado com Gemini"? Pronto: o sino do Início vira o ícone de IA e abre direto na **Conversar**.

O app testa o modelo de verdade antes de usar. Se algum modelo da lista não funcionar com a sua chave (acontece no plano
gratuito), ele escolhe outro sozinho e avisa.

Na primeira pergunta, o app mostra **o que vai ser enviado** (um resumo dos treinos, sem nome nem e-mail)
e pede autorização.

## Outras IAs

| IA | Conexão direta pelo app | Custo |
|---|---|---|
| Gemini (Google) | Aceita (documentado pelo Google) | Tem plano grátis |
| Claude (Anthropic) | Aceita (documentado pela Anthropic) | Pago por uso (precisa colocar crédito) |
| OpenAI (ChatGPT) | **Em teste**: pode ser bloqueada pelo navegador | Pago por uso |
| DeepSeek | **Em teste**: pode ser bloqueada pelo navegador | Pago por uso |

Se a OpenAI ou a DeepSeek não aceitarem, o app avisa com clareza e nada é guardado. Assinar ChatGPT Plus,
Claude Pro ou Gemini Advanced **não** dá chave de API: são coisas separadas.

## Onde a chave fica e o que isso significa

- Fica **só no celular do aluno**, guardada **cifrada** (embaralhada). A chave que desembaralha é criada pelo
  próprio navegador e não pode ser copiada nem exportada.
- **Não vai** para o Firebase, o Firestore, o GitHub nem para o dono do app. Cada pergunta sai do celular
  **direto** para o Google (ou a IA escolhida).
- Trocou de celular ou limpou os dados do app? Basta colar a chave de novo.
- Na mesma tela dá para **testar**, **trocar**, **desconectar** e **excluir** a chave.
- Limite honesto: alguém com o celular desbloqueado e conhecimento técnico consegue extrair a chave. Nenhum app
  web impede isso. Para travar gastos de verdade, o aluno define um limite no site da IA.
- Regras do provedor: contas de API costumam exigir 18 anos ou mais e, no plano gratuito, o provedor pode usar as
  conversas para melhorar os produtos dele. Vale o aluno conferir as regras da IA que escolher.

## Sugestões da IA (Aplicar / Desfazer)

Quando a IA sugere trocar um exercício, ajustar séries ou **montar uma ficha inteira**, aparece um cartão com **Aplicar…**.
A ficha vira a "Minha ficha" do app e o plano anterior fica guardado. O app mostra
**antes → depois** e só muda o plano depois de **Confirmar**. Dá para **Desfazer** no mesmo cartão.
Uma troca só é aceita se o exercício novo estiver entre as alternativas **compatíveis** que o próprio MetaTreino
calcula (as mesmas do botão Trocar). Sugestões de descanso ficam só como texto.

## Sem chave

Nada muda: o Meta Assistente local continua completo, gratuito e funcionando sem internet.
