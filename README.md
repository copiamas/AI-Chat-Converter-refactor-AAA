# WebDown 1.1.0

O WebDown abre páginas HTML salvas no Windows e permite transformar trechos escolhidos em notas Markdown com imagens. A leitura e a conversão acontecem no computador.

## Novidades da versão 1.1.0

- **Biblioteca por pastas.** Adicione diretórios, encontre páginas pelo nome ou caminho e mantenha as pastas disponíveis entre sessões.
- **Abertura direta.** O menu **Abrir com** do Windows carrega o arquivo escolhido mesmo quando o WebDown já está aberto.
- **Página original primeiro.** A seleção de conteúdo e a prévia aparecem ao clicar em **Criar Markdown**.
- **Exportação para o Obsidian.** Escolha perguntas, respostas, imagens ou blocos individuais. O WebDown salva os anexos com links relativos.
- **Correção no Google Modo IA.** A extração preserva o texto das respostas e filtra dados internos, avisos de cópia e ícones de referência.

![WebDown 1.1.0 com biblioteca lateral e seleção de blocos de uma conversa de teste](frontend/assets/frontend-preview.png)

## Como usar

1. Abra um arquivo .html ou .htm com o WebDown pelo menu **Abrir com** do Windows. Também é possível arrastar o arquivo para a biblioteca ou usar **Importar HTML**. O limite por página é de 20 MiB.
2. Use **Adicionar pasta** para listar páginas e subpastas. Os caminhos das pastas ficam no perfil local em `library.json`. Use **Atualizar pastas** para buscar alterações. Remover uma pasta da biblioteca mantém os arquivos no disco.
3. A primeira tela mostra a **Página original** em uma área isolada. Guarde a pasta de recursos ao lado do HTML. Recursos externos podem ficar ausentes.
4. Use **Criar Markdown** e marque os blocos que deseja salvar. A busca filtra a lista sem alterar a seleção. A prévia mostra o texto da nota e caminhos ilustrativos das imagens.
5. Para usar no Obsidian, salve a nota dentro do cofre. Se houver imagens selecionadas, mantenha a pasta `webdown-…` ao lado do arquivo .md. Cada exportação cria uma nova pasta de anexos para evitar sobrescrever imagens anteriores.

O leitor busca mensagens de ChatGPT, Claude, Gemini e Google Modo IA na estrutura salva do HTML. Páginas genéricas usam o conteúdo principal. A extração ignora comentários, scripts e dados ocultos. Conteúdo criado apenas durante a execução de scripts pode aparecer na página original e faltar na exportação. Confira a prévia.

Imagens PNG, JPEG, GIF e WebP embutidas em base64 ou referenciadas por caminhos locais relativos são aceitas. Imagens externas não são baixadas. Desmarque os anexos indisponíveis antes de exportar.

## Desenvolvimento no Windows

O aplicativo usa React e Electron. Para compilar e testar, use Node.js 22.12 ou superior e npm. Execute os comandos abaixo na pasta `frontend`.

```bat
npm ci
node node_modules/electron/install.js
npm run verify:build
npm run test:reader
npm run electron
```

O teste opcional da conversa do Google usa a variável `WEBDOWN_SAMPLE` com o caminho do HTML de exemplo sobre Kars. Os demais usam arquivos de teste locais.

O comando `run.bat electron` na raiz recompila e abre a interface React. A opção `sync` recompila a interface local.

## Instalador do Windows

Para gerar o instalador NSIS, execute `npm run dist` na pasta `frontend`. O arquivo gerado é `frontend/dist-release/WebDown Setup 1.1.0.exe`. A versão desktop funciona sem instalar o Python.

## CLI Python

Instale o backend separadamente para converter arquivos em lote pela linha de comando. Consulte [backend/README.md](backend/README.md).

```bat
cd backend
python -m pip install -e ".[dev]"
python -m pytest
python -m ai_converter_cli.cli exemplos --indice 1 --force
```
