# MetaTreino 2027 RC 27.1 — Complemento obrigatório da RC 27

Duas correções: **P1, exclusão de conta** e **P2, aniversário**. Não foi iniciada nenhuma outra versão.

---

## P1 — Exclusão de conta

### 1. Auditoria: por que os dados voltavam

Antes de mexer em qualquer coisa, reproduzi a falha relatada. O teste `testes/rc27-exclusao-reproducao.py`, rodado contra a RC 27 entregue, deu este resultado:

```
animação (Metamorfose) na tela logo após confirmar: True
na nuvem depois da exclusão: ['contas/rep1@…', 'usuarios/rep1', 'usuarios/rep1b'] | operações recusadas por falta de login: 7
novo login com o mesmo e-mail: {'treinos': 25, 'plano': True}
```

Ou seja, a animação aparece, nada é apagado e, no login seguinte, voltam os 25 treinos e o plano. É exatamente o que você viu.

**As causas, no código antigo (`doDeleteAccount`, base app.js):**

| # | Problema | Efeito |
|---|---|---|
| 1 | As exclusões eram **disparadas sem esperar a resposta**. Na mesma hora o app fazia `signOut()` e abria a Metamorfose. | A animação aparecia antes de qualquer confirmação. No Firestore real (com a persistência ligada), uma gravação que ainda não chegou ao servidor fica na fila **local** do usuário que saiu e não é enviada. |
| 2 | O vínculo `contas/{email}` era lido **depois** do `signOut`. | A leitura era recusada pelas regras. Os documentos dos outros logins da mesma pessoa e o próprio vínculo ficavam na nuvem. |
| 3 | A exclusão do login (Auth) rodava **em paralelo** com a dos dados. | A sessão podia cair antes de as exclusões chegarem. Quando o Firebase pedia "login recente" (`auth/requires-recent-login`), a janela de senha abria **por baixo** da animação e a pessoa voltava ao login sem saber que nada tinha sido concluído. |
| 4 | No login seguinte, `resolveContaUnica` procura **todos os documentos com o mesmo e-mail** e junta tudo. Além disso, `loadData` usa a cópia do aparelho quando a nuvem está vazia e a regrava. | Qualquer documento que tivesse sobrado trazia todos os dados de volta. |
| 5 | Os erros só iam para o `console.log`. | Nenhuma falha aparecia para a pessoa. A tela dizia "Conta excluída" de qualquer jeito. |

**Itens conferidos que não eram causa:**
- **Storage:** o app não usa Firebase Storage.
- **Fotos e percursos:** ficam no IndexedDB do aparelho, não na nuvem.
- **"Começar do zero":** não apaga o documento, então não se confunde com a exclusão.

### 2. O fluxo novo

Parte nova: `fonte/app-plus/9997-rc27-exclusao-conta.js`. Nenhum arquivo compilado foi editado à mão.

1. **Confirmação clara.** É a mesma janela "Vai nos deixar?", com o botão de backup, mas agora com a lista exata do que será apagado: plano, histórico, metas e conquistas, arquivo anual e backups, preferências e tema, desafios, fotos e percursos do aparelho, e o login.
2. **Pesquisa opcional:** "Podemos saber por que você está saindo?", com as 7 opções pedidas, um comentário opcional e o botão **Pular**.
   - A resposta é anônima: não guarda uid, e-mail, nome nem horário exato. Fica só o motivo, o comentário, o mês e a versão.
   - Do comentário são removidos e-mails, @usuários e números de telefone.
   - O envio corre em paralelo e não atrasa nem impede a exclusão.
3. **Confirmação definitiva.** A pessoa digita **EXCLUIR** e **confirma a identidade antes de qualquer exclusão**: janela do Google ou senha. Se a confirmação falhar, aparece "Nada foi apagado".
4. **Exclusão, em ordem e esperando cada resposta:**
   1. Pausa a sincronização e espera terminar o último envio pendente. Assim nenhuma gravação chega depois da exclusão.
   2. Encontra, lendo do servidor, todos os documentos da pessoa: o vínculo e a busca por e-mail. Só apaga o documento cujo e-mail gravado confere.
   3. Apaga o arquivo anual, os registros de backup, as participações nos desafios, os documentos de dados de cada login, o grupo da casa (se houver) e o vínculo.
5. **Conferência no servidor.** Lê de novo, direto do servidor:
   - os documentos;
   - as subcoleções;
   - o vínculo;
   - a busca pelo e-mail.

   Se sobrou algo, a exclusão para e mostra o que sobrou.
6. **Só então remove o login.**
   - Se o Firebase pedir login recente, aparece na tela um pedido para confirmar de novo.
   - Se for falta de internet, aparece: "Seus dados já foram apagados, mas não consegui remover o login agora… a conta ainda não está excluída por completo", com **Tentar de novo**.
7. **Limpa o aparelho**, só o que é desta conta:
   - cópias locais, vínculo, sessão, tema, preferências e marca de sincronização;
   - fotos de progresso;
   - percursos citados no estado da conta.

   As chaves de outras contas usadas no mesmo aparelho são preservadas.
8. **Despedida.** Só aparece depois de tudo confirmado.
   - É uma tela própria, com a identidade da Metamorfose (traço contínuo, halo e órbita): o halter se desfaz e vira uma montanha com o sol nascendo.
   - Textos exatos: "Vamos sentir sua falta." / "Obrigado por fazer parte da nossa jornada. Cada treino, cada conquista e cada evolução fizeram parte dessa história." / "Que sua próxima jornada seja incrível!"
   - Não usa a Metamorfose (que não foi tocada) e não carrega o plano.
9. **Volta ao login.** Apaga o cache local do Firestore (`terminate` + `clearPersistence`) e recarrega a página, sem nada da conta na memória.

**Proteções extras:**
- **Exclusão interrompida** (app fechado ou sem internet no meio): fica a marca local `mt_exclusao_pendente`. Ao reabrir:
  - a cópia do aparelho **não** é usada nem enviada;
  - o app oferece **Concluir a exclusão** ou **Manter minha conta**.
- **Conta excluída em outro aparelho:**
  - Se este aparelho já tinha sincronizado a conta e o servidor diz que o documento não existe mais, ele avisa "Esta conta foi excluída", não regrava nada e sai.
  - Vale também com o app aberto (escuta em tempo real).
- **Contas de administrador** continuam protegidas, como antes.

### 3. Testes (navegador simulado, com a nuvem simulada)

`testes/rc27-exclusao.py`: **40 ok, 0 falhas.** Conta de teste dedicada com plano, histórico, metas, conquistas, tema, arquivo anual, backup, desafio e um 2º login com o mesmo e-mail.

| Pedido | Resultado |
|---|---|
| Plano, histórico, metas e conquistas, preferências e tema apagados | ✅ nada da conta na nuvem no instante da despedida (inclui o 2º login, o arquivo, os backups, o desafio e o vínculo) |
| Ordem segura | ✅ identidade confirmada → todas as exclusões → login removido por último (pela ordem do registro de operações) |
| Entrar novamente | ✅ mesmo login recriado e login novo com o mesmo e-mail: conta vazia e cadastro do zero; nada volta para a nuvem |
| Outra conta | ✅ intacta na nuvem e entra com os dados dela |
| Falha simulada (nuvem recusa apagar) | ✅ mostra o que falhou, "login NÃO foi removido", sem despedida, marca pendente; ao reabrir, oferece concluir e conclui |
| Falha ao remover o login / login recente | ✅ diz exatamente em que pé está; ao reabrir, a cópia local não recria a conta; a nova confirmação conclui |
| Identidade não confirmada | ✅ "Nada foi apagado", nuvem igual |
| Despedida antes da confirmação | ✅ nunca aparece antes; a pesquisa e a confirmação não apagam nada |
| Pesquisa | ✅ guardada sem identificar a pessoa; pulada = nada gravado |
| Excluída em outro aparelho | ✅ avisa e não recria (app aberto e ao reabrir) |

Reprodução (antes × depois) e regressão completa (**804 verificações, 0 falhas**): `RESULTADOS-TESTES-RC27.1.txt`.

### 4. Limitações (com honestidade)

- **Testei só no navegador com o Firebase simulado.** Nenhum teste rodou no Firebase real nem em celular físico.
  - O simulador agora exige login para ler e gravar e registra cada operação. Mesmo assim, **as regras reais do seu Firestore não são as do simulador**.
  - Antes de liberar, faça o roteiro **E1–E9** (ROTEIRO-DE-TESTES.md) com uma conta de teste.
- **Regras do Firestore:** não alterei nada. O fluxo usa as mesmas permissões que o código antigo já usava: apagar `usuarios/{uid}`, `arquivo`, `participantes` e `contas`, e buscar por e-mail.
  - Se as suas regras **não** permitirem apagar `usuarios/{uid}/backups` ou a participação em desafios, o app **mostra isso**. A pessoa escolhe "Tentar de novo" ou "Concluir mesmo assim", sabendo exatamente o que fica. Esses itens não trazem treinos de volta.
- **Pesquisa de saída:** precisa da regra nova em `firestore.rules.exclusao-rc27`. Lá estão o bloco completo, o motivo, os riscos e como aplicar. **Não foi publicada.** Sem ela, a gravação é recusada e a exclusão segue normalmente.
- **O que fica de propósito:**
  - `usuariosAutorizados/{email}`: registro de acesso, só com plano e datas do teste. Fica para impedir um novo teste Premium com o mesmo e-mail, e o teste confere que não leva nenhum dado de treino. Se quiser apagar também, isso exige mudança de regra; me diga.
  - `cupons/*/usos/{email}`: impede o reuso de cupom.
  - Diagnósticos de acesso: guardam só um resumo (hash) do e-mail.
  - Perguntas não respondidas do assistente: anônimas.
- **Outro aparelho aberto:** se a conta for excluída num celular enquanto outro está aberto, o outro para de gravar ao perceber, em tempo real ou ao reabrir. Se ele estiver sem internet nesse momento, só percebe quando a conexão voltar.
- **Google com pop-up bloqueado:** a mensagem pede para permitir a janela. Não usei redirecionamento.

---

## P2 — Aniversário

Parte nova: `fonte/app-plus/9998-rc27-aniversario.js`. Prévias: `previa-rc27-aniversario.png`, com três quadros da animação, em tema escuro e claro.

- **Saiu:** tudo o que ficava pendurado no desenho do topo. O `CENA.baloes` está vazio. No dia do aniversário, o topo mostra a paisagem normal do horário (sol, lua, clima), com a bandeira do M de sempre.
- **Entrou**, no alto do cartão de aniversário:
  - fundo atmosférico com luz suave da cor do tema, brilho discreto e 10 pequenos pontos de luz;
  - bolo em traço fino, com vela e chama;
  - o **M do MetaTreino** discreto na frente do bolo;
  - nome do aluno, **"Hoje o dia é seu!"** e a mensagem pedida, palavra por palavra.
- **Animação:**
  - é curta: termina em menos de 3,5 s (o traço desenha o bolo, a vela acende, os pontos piscam uma vez e o texto sobe);
  - acontece **uma vez no dia**, pela mesma regra da conta (`state.prefs.bday = {ano, visto, fechado}`); nas outras visitas o destaque aparece parado;
  - respeita "reduzir movimento".
- **O cartão continua abaixo**, com a mensagem do ano e o ✕.
  - "Sua jornada até aqui" e o número de treinos.
  - O ✕ fecha tudo até o fim do dia.
  - Sem emoji, sem bandeirinha, sem nada junino.
- **Temas:** contraste conferido em claro, zepp, areia e amoled. O nome tem contraste ≥ 3 e o texto ≥ 4,5.
- **Metamorfose normal:** não foi tocada. O trecho dela é idêntico ao da RC 27, conferido por hash.

`testes/rc27-aniversario.py`: **17 ok, 0 falhas.**

---

## Arquivos

| Arquivo | O que é |
|---|---|
| `fonte/app-plus/9997-rc27-exclusao-conta.js` | exclusão de verdade, pesquisa, despedida e proteções |
| `fonte/app-plus/9998-rc27-aniversario.js` | aniversário novo |
| `app-plus.js` | gerado pela montagem (não editado à mão) |
| `app.js` (linhas 1–2), `service-worker.js`, `index.html`, parte 00 | versão **2027 RC 27.1**, para o aparelho baixar a atualização |
| `firestore.rules.exclusao-rc27` | regra opcional da pesquisa (não publicada) |
| `testes/rc27-exclusao.py`, `testes/rc27-aniversario.py`, `testes/rc27-exclusao-reproducao.py` | testes novos |
| `testes/rc18-kit/mock-firebase.js` | simulador: exclusão de login real, reautenticação e falhas simuláveis |
| `testes/rc26.py`, `rc251.py`, `rc18-etapas345.py` | expectativas do aniversário antigo atualizadas (sem os brilhos no topo; cartão com destaque) |
