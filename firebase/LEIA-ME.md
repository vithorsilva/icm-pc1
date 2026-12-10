# Banco de dados (Firebase) · como ligar

O app usa o Firestore do projeto **db-icm-app** e login com conta Google. A configuração do app web fica em `fb.js` (ela é pública; quem protege os dados são as regras).

## Uma vez só, no console do Firebase

1. **Authentication › Método de login**: ative **Google**.
2. **Authentication › Configurações › Domínios autorizados**: adicione `vithorsilva.github.io`.
3. **Firestore Database › Regras**: apague o conteúdo, cole o arquivo [`firestore.rules`](firestore.rules) e toque em **Publicar**.
4. Entre no app com a sua conta Google **logo depois de publicar as regras**. Como o app ainda não tem administrador, ele pergunta se esta conta passa a ser a administradora: confirme. Isso vale uma vez só; depois disso, novas contas só entram se forem liberadas em **Administração**.

## No app

1. Entre com Google. Como administrador, aparece **Administração** na tela inicial.
2. **Listagem do mês**: escolha os dois PDFs do SGI (Listagem Geral e Lista de Aniversariantes do Ano), ou o CSV, confira quem entra, sai e troca de grupo e toque em **Gravar no banco**.
3. **Quem tem acesso**: informe o e-mail Google de cada líder e o grupo dele (ou "Geral"). Cada líder vê só o próprio grupo.

Todo mês, repita o passo 2 com a listagem nova.

## O que fica no banco

| Coleção | Conteúdo | Quem lê |
|---|---|---|
| `acesso/{email}` | `grupo` ('' geral, 'A'..'F'), `admin` | a própria pessoa e administradores |
| `config/grupos` | nome do líder de cada grupo | quem tem acesso |
| `config/dono` | e-mail de quem configurou o app (criado uma vez) | quem tem acesso |
| `config/listagem` | referência e total da última importação | quem tem acesso |
| `membros/{id}` | nome, nome completo, grupo, categoria, situação, sexo, aniversário (dd/mm) | geral: todos; líder: só o grupo |
| `presencas/{tipo_data_escopo}` | tipo, data, escopo, nomes marcados, visitantes sem cadastro, quem gravou | geral: todos; líder: só o grupo |

Nenhum dado pessoal fica neste repositório.
