# Lista de louvores · planilha compartilhada

1. Crie uma planilha no Google Drive (ex.: "Louvores PC1").
2. Crie a aba **Coletanea** com cabeçalho na linha 1: **A = Numero**, **B = Louvor**, e cole a coletânea a partir da linha 2.
3. Menu **Extensões › Apps Script**. Apague o conteúdo e cole o arquivo `louvores.gs`. Salve.
4. **Implantar › Nova implantação**, tipo **App da Web**. Executar como: **Eu**. Quem pode acessar: **Qualquer pessoa**. Autorize quando pedir.
5. Copie o endereço que termina em `/exec`.
6. No app: **Lista de louvores › Análise › Planilha compartilhada**, cole o endereço e toque em **Salvar**. Repita em cada celular que monta listas
   (ou coloque o endereço na constante `LOUV_URL` do `index.html` para valer em todos).

A aba **Listas** é criada sozinha, com uma linha por louvor cantado (Data, Culto, Ordem, Numero, Louvor, Avulso, Atualizado), pronta para tabela dinâmica.
Ao alterar o script depois, use **Implantar › Gerenciar implantações › Editar › Nova versão** para manter o mesmo endereço.
