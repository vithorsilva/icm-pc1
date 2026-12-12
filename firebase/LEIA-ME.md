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

**Louvores (uma vez, e de novo quando a coletânea mudar):** em **Administração › Coletânea de louvores**, escolha o arquivo `louvores-banco-2027.json` e toque em **Gravar louvores no banco**. Ele substitui o catálogo e acrescenta as listas de culto que vierem no arquivo. Depois disso, a lista de louvores lê e grava só no banco; a planilha e o Apps Script deixam de ser usados.

Ordem: publique primeiro as regras novas (passo 3 acima), depois importe o catálogo. Sem as regras novas, a gravação do catálogo é recusada.

## O que fica no banco

| Coleção | Conteúdo | Quem lê |
|---|---|---|
| `acesso/{email}` | `grupo` ('' geral, 'A'..'F'), `admin` | a própria pessoa e administradores |
| `config/grupos` | nome do líder de cada grupo | quem tem acesso |
| `config/dono` | e-mail de quem configurou o app (criado uma vez) | quem tem acesso |
| `config/listagem` | referência e total da última importação | quem tem acesso |
| `membros/{id}` | nome, nome completo, grupo, categoria, situação, sexo, aniversário (dd/mm) | geral: todos; líder: só o grupo |
| `louvores/{id}` | catálogo de louvores: número, nome, coleção, tom, tema e links (letra e cifra, partitura, ensaio) | qualquer conta Google; só administradores gravam |
| `listas/{data\|tipo}` | listas de louvores de cada culto | quem tem acesso |
| `presencas/{tipo_data_escopo}` | tipo, data, escopo, nomes marcados, visitantes sem cadastro, quem gravou | geral: todos; líder: só o grupo |

Nenhum dado pessoal fica neste repositório.
