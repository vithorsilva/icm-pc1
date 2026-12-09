# Lista de louvores · planilha compartilhada

1. Use a planilha do catálogo (aba **Louvores** com cabeçalho `Coleção | Nº | Título | Tom | Tema`; as demais colunas são ignoradas).
   A coleção "Coletânea ICM" é buscada pelo número; Avulsos e CIAs entram pelo nome, com a coleção ao lado.
   Alternativa simples: aba **Coletanea** com A = Numero, B = Louvor.
2. O app baixa o catálogo uma vez por dia (ou na primeira sincronização).
3. Menu **Extensões › Apps Script**. Apague o conteúdo e cole o arquivo `louvores.gs`. Salve.
4. **Implantar › Nova implantação**, tipo **App da Web**. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**. Autorize quando pedir.
5. Copie o endereço que termina em `/exec`.
6. No app: **Lista de louvores › Análise › Planilha compartilhada**, cole o endereço e toque em **Salvar**. Repita em cada celular que monta listas
   (ou coloque o endereço na constante `LOUV_URL` do `index.html` para valer em todos).

A aba **Listas** é criada sozinha, com uma linha por louvor cantado (Data, Culto, Ordem, Numero, Louvor, Avulso, Atualizado), pronta para tabela dinâmica.
Ao alterar o script depois, use **Implantar › Gerenciar implantações › Editar › Nova versão** para manter o mesmo endereço.

# Membros · planilha protegida por senha

O app pode buscar a relação de membros numa planilha em vez dos dados criptografados no `index.html`.
Assim, a atualização mensal é só colar a listagem nova na planilha, sem mexer no repositório.

1. Na planilha (por exemplo, "Listagem Geral - ICM Praia da Costa 1"), crie a aba **Membros** com o cabeçalho
   `Nº | Pessoa | Nome completo | Situação | Grupo de Assistência | Grupo | Categoria | Sexo | Aniversário`.
   A ordem das colunas não importa; `Pessoa` e `Grupo` (ou `Grupo de Assistência`) são obrigatórias.
2. **Extensões › Apps Script**. Crie um arquivo novo e cole `membros.gs` (é um script separado do de louvores, porque este exige senha).
3. **Configurações do projeto › Propriedades do script**: crie `SENHA_GERAL`, `SENHA_A` … `SENHA_F` (as mesmas senhas de hoje, se quiser)
   e, opcional, `REFERENCIA` com a data da listagem (ex.: `09/12/2026`), que aparece no rodapé do app.
4. **Implantar › Nova implantação › App da Web**. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**.
5. Coloque o endereço `/exec` na constante `MEMB_URL` do `index.html`.

O app guarda no celular uma cópia criptografada com a própria senha, para abrir sem internet.
Se a planilha não responder e não houver cópia, ele usa os dados criptografados do `index.html`.
Depois de 10 senhas erradas em 10 minutos, o script recusa novas tentativas por 10 minutos.
