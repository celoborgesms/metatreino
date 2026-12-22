# MetaTreino 2027 RC 36.7 — Etapa C: tela da IA e conversa

Versão de trabalho, não é a final. Nada foi publicado no GitHub, no Firebase ou na Cloudflare.
Referências guardadas: RC 36.6 inteira (`backup-rc36.6.zip`) e o servidor como saiu da Etapa B (`backup-etapa-b.zip`).

## O que entrou

| Pedido | Como ficou | Onde |
| --- | --- | --- |
| 1. Tela nas configurações | Engrenagem › **Inteligência Artificial** (grupo de Treino, depois de Meta Assistente). Está também no Acesso rápido do Perfil | `rc292-b` (item), `rc367-b` |
| 2. Provedores | Gemini, OpenAI, Claude e DeepSeek, com o selo "tem nível gratuito" ou "exige créditos na conta" | `rc367-a`, servidor |
| 3. Chave protegida e tutorial | Campo de senha, sem autocompletar, sem correção, ignorado por gerenciadores de senha. Botões Colar e mostrar/esconder. "Como obter a chave do …" abre 4 passos e o botão para a página oficial de cada provedor | `rc367-b` |
| 4. Modelos | A lista vem do próprio provedor, só com os modelos de texto liberados para a chave, agrupados em Rápido, Equilibrado e Caprichado | `rc367-b`, servidor |
| 5. Testar conexão | "Testar e conectar" testa antes de salvar; se o provedor recusar, nada é guardado. Com a chave salva, "Testar conexão" confirma de novo e atualiza a lista | `rc367-b` |
| 6. Remover ou substituir | "Substituir chave", "Desconectar" (pausa, mantém a chave cifrada), "Reconectar" e "Excluir chave" (apaga chave e consumo do servidor) | `rc367-b` |
| 7. Permissões | Musculação, Corrida/caminhada/ciclismo, Recuperação e sono, Planejamento e evolução. Começam ligadas na primeira conexão. Alimentação aparece desligada e explicada | `rc367-b`, servidor |
| 8. Limites e consumo | Mensagens por minuto e por dia; orçamento do mês. Mostra mensagens, tokens enviados e recebidos, erros e último uso. **Sem tabela de preço, não aparece valor em dinheiro** ("sem estimativa de custo") e o orçamento fica desativado com a explicação | `rc367-b` |
| 9. Aba Conversar | Terceira aba da central, só com a IA conectada e ativa. Desconectar ou excluir a chave tira a aba na hora | `rc36-b`, `rc367-c` |
| 10. Conversa no celular | Tela cheia que acompanha o teclado (o campo e o Enviar ficam acima dele). Perguntas prontas do esporte. Histórico só no aparelho (até 30 conversas), com nova conversa, abrir anteriores, excluir uma e apagar todas | `rc367-c` |
| 11. Perguntar à IA | Link em cada cartão de "Para você". Abre uma conversa nova "Sobre o cartão: …", e o título, o texto e o porquê do cartão vão no resumo | `rc36-c`, `rc367-c` |
| 12. Prévia do envio | "Ver o que vai ser enviado" mostra o resumo exato, em texto legível. Aparece sozinha antes do primeiro envio e sempre que um assunto é ligado de novo, com Autorizar o envio / Agora não | `rc367-a`, `rc367-b` |

### Regras atendidas

- **Chave:** não fica no navegador. Ela vai uma única vez, no corpo do "Testar e conectar", e o campo é limpo em seguida. O app só guarda um marcador "IA pronta" com provedor e modelo, sem nada da chave. O teste varreu `localStorage`, `sessionStorage`, IndexedDB, a página, o estado do app, o Firestore simulado, o console e as respostas do servidor.
- **Histórico de conversas:** não vai ao servidor. Por padrão sai só a pergunta atual mais o resumo autorizado. Há uma opção, desligada, "Lembrar desta conversa", que manda as últimas 6 mensagens **da conversa aberta**, só para aquela resposta. O servidor também deixou de guardar a última resposta (agora ela fica só na memória por 30 s, para não cobrar duas vezes a mesma pergunta).
- **IA sem poder de mudança:** sugestões vindas da IA aparecem como cartão tracejado "Sugestão da IA. Nada muda no seu plano sem você aplicar". Nesta etapa elas não têm botão Aplicar; ligar ao plano é a Etapa D.
- **Funções locais e sem internet:** continuam iguais. Sem servidor configurado, a tela diz "Ainda não disponível nesta versão" e nada muda no app.
- **Firebase:** regras sem nenhuma mudança. O único dado novo na conta é `state.iaConsent` (os assuntos autorizados e a data), que fica no documento do próprio aluno.

## Mudança no servidor da Etapa B

- A última resposta, usada contra cobrança repetida, saiu do armazenamento e ficou só na memória. Assim o servidor não guarda pergunta nem resposta.
- As personalidades do servidor agora são as mesmas quatro do Meta Assistente (parceiro, direto, calmo, analítico).
- Novo `test/servidor-local.mjs`, que roda o código real do Worker em Node com Firebase e provedores simulados, para os testes de tela.
- Testes do servidor: 30 de 30, contando 1 novo ("o servidor não guarda conversa").

## Testes

**Automatizados (Node):** os 28 arquivos do app passam (989 asserções), e o servidor passa 30 de 30.

**Tela no Chromium, com o servidor real da Etapa B em Node e provedores simulados:** 62 de 62 em `testes/ia/ia_e2e.py`.
- Sem servidor configurado e sem chave: não aparece campo de texto, a central fica com 2 abas e não há "Perguntar à IA".
- Os quatro provedores: tutorial, conexão, só o final da chave na tela, campo limpo, lista de modelos e troca de modelo.
- Chave recusada; chave revogada depois de salva; provedor fora do ar; servidor sem acesso ao provedor; aparelho sem internet, com Início e Meta Assistente local funcionando; limite por minuto.
- Prévia antes do primeiro envio; permissão desligada some do envio; permissão religada pede autorização de novo.
- Histórico local: duas conversas, excluir uma; o servidor não guarda a conversa; por padrão não vai histórico; "Lembrar" manda a conversa aberta.
- Desconectar, reconectar e excluir; depois de excluir a chave, as conversas do aparelho continuam.
- Teclado simulado (altura reduzida para 430 px) em 320, 360 e 412 px: campo e Enviar visíveis acima do teclado e nada vazando a largura. Tela da IA sem vazamento lateral.
- Varredura da chave em armazenamento, página, estado, Firestore simulado, console e respostas: nada encontrado.

**Regressão do app:** 270 telas (27 telas × 2 contas × 320, 360, 390, 412 e 768 px, incluindo a nova tela de IA), 0 problemas. As verificações cobrem erros, vazamento lateral, números quebrados, nome do app cortado e linhas sem nome. Também passaram a página /conheca (33 de 33) e a recarga sem internet (abre a 36.7 pelo cache). As regras do Firebase continuam idênticas às da RC 36.6.

## Limitações conhecidas

- **Endereço do servidor:** `SERVIDOR_PADRAO` está vazio em `fonte/app-plus/9999999-rc367-a-ia-cliente.js`. Enquanto o servidor não for publicado, a tela mostra "Ainda não disponível nesta versão". Depois do `wrangler deploy`, coloque o endereço ali, monte (`python3 fonte/montar.py`) e publique o app.
- **Ainda não testado com credencial real:** as respostas dos quatro provedores foram simuladas no formato das APIs oficiais. Uma chave real de cada provedor ainda precisa ser testada.
- **Ainda não testado em aparelho real:** o teclado foi simulado reduzindo a altura da tela. O comportamento do teclado Android de verdade (Gboard, Samsung) precisa ser conferido no seu celular.
- **App Check:** continua desligado. Ligar depende do domínio publicado.
- **Histórico só no aparelho:** limpar os dados do app ou trocar de celular apaga as conversas, e a tela avisa isso.
- **Custo em dinheiro:** só aparece quando alguém preencher `servidor-ia/src/precos.js` com preços oficiais e datados.
- **Propostas da IA:** são só informativas por enquanto. Transformar em cartão com Aplicar e Desfazer é a Etapa D.
- **Respostas:** vêm inteiras, sem aparecer palavra por palavra enquanto a IA escreve. O streaming pode entrar depois.

## Como rodar os testes da tela

```
cd servidor-ia && node test/servidor-local.mjs 8790 http://localhost:8765 &
python3 testes/rc18-kit/monta_site.py . ../site && python3 -m http.server 8765 --directory ../site &
python3 testes/ia/ia_e2e.py
```
