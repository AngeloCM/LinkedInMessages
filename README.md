# LinkedIn Connect Automator

Extensão de navegador cross-browser (**Google Chrome, Mozilla Firefox e Apple Safari** — Manifest V3) para automação controlada de networking e envio de convites personalizados no LinkedIn.

---

## ✨ Visão Geral e Funcionalidades

- **Busca Inteligente por Pessoas e Localidade:** Inicia automaticamente uma busca filtrada por **Pessoas** (*People*). Aceita **vários cargos** (combinados em busca booleana `"Cargo 1" OR "Cargo 2"`) e **várias localidades** (aplicadas no filtro nativo de localização), ou opera diretamente na página de resultados já aberta.
- **Filtro Exclusivo `#OPEN_TO_WORK`:** Opção para enviar convites apenas para perfis que possuem o selo verde *Open to Work* na foto de perfil.
- **Nota Personalizada com `{firstName}`:** Substitui dinamicamente `{firstName}` pelo primeiro nome de cada perfil e exibe contador de caracteres em tempo real (`200` grátis / `300` Premium).
- **Resiliência e Fallback de Navegação:** Se o LinkedIn redirecionar a página após um clique, a extensão retorna automaticamente para a URL original da lista e retoma a partir do próximo perfil ainda não processado.
- **Paginação Contínua:** Ao finalizar todos os perfis elegíveis da página atual, rola até o rodapé e avança automaticamente para a próxima página (`Next` / `Avançar`).
- **Critério Unificado de Parada:** Controle total para encerrar automaticamente por:
  - **Sem limite** (até o fim dos resultados ou clique em *Parar*)
  - **Quantidade de Pessoas** (total de convites enviados)
  - **Quantidade de Páginas** (total de páginas percorridas)
  - **Tempo de Execução** (em *Minutos*, *Horas* ou *Dias*)

---

## 🚀 Como Baixar e Instalar no Google Chrome (Windows, macOS ou Linux)

Não é necessário instalar nada além do navegador:

1. **Baixe o projeto:**
   - No topo desta página do GitHub, clique no botão verde **`<> Code`** e selecione **`Download ZIP`**.
   - Extraia (descompacte) o arquivo `.zip` em uma pasta no seu computador (ou clone via terminal com `git clone`).
2. **Abra a página de extensões do Chrome:**
   - Digite `chrome://extensions/` na barra de endereços do Chrome e pressione **Enter** *(funciona também no Brave em `brave://extensions/` e no Edge em `edge://extensions/`)*.
3. **Ative o Modo do Desenvolvedor:**
   - No canto superior direito da tela, ative a chave **"Modo do desenvolvedor"** (*Developer mode*).
4. **Carregue a pasta da extensão:**
   - No canto superior esquerdo, clique no botão **"Carregar sem compactação"** (*Load unpacked*).
   - Selecione a pasta extraída do projeto (a pasta que contém o arquivo `manifest.json`).
5. **Fixe na barra do navegador:**
   - Clique no ícone de **peça de quebra-cabeça** 🧩 no canto superior direito do Chrome e clique no alfinete 📌 ao lado de **LinkedIn Connect Automator**.

---

## 🦊 Como Instalar no Mozilla Firefox (121+)

1. Na pasta do projeto, substitua o arquivo `manifest.json` pelo conteúdo de `manifest.firefox.json` (que utiliza `background.scripts` exigido pelo Firefox).
2. Abra o Firefox, digite `about:debugging#/runtime/this-firefox` na barra de endereços e pressione **Enter**.
3. Clique em **"Carregar extensão temporária..."** (*Load Temporary Add-on...*) e selecione o arquivo `manifest.json` dentro da pasta do projeto.
4. Acesse `about:addons`, clique na extensão → aba **Permissões** e habilite o acesso para `linkedin.com`.

---

## 🧭 Como Instalar no Apple Safari (macOS)

1. Certifique-se de ter o **Xcode** instalado no seu Mac.
2. Abra o Terminal e converta a pasta da extensão executando:
   ```bash
   xcrun safari-web-extension-converter /caminho/para/LinkedInMessages --macos-only
   ```
3. O Xcode abrirá o projeto gerado automaticamente — clique no botão **Run (▶)** para compilar.
4. No Safari, abra **Ajustes (Settings) > Extensões (Extensions)** e marque **LinkedIn Connect Automator**.

---

## 🛠️ Como Usar

1. Acesse [linkedin.com](https://www.linkedin.com/) e faça login na sua conta.
2. Clique no ícone da extensão **LinkedIn Connect Automator** na barra do navegador.
3. Preencha os campos do painel:
   - **Cargos:** defina a quantidade no campo numérico ao lado do título e preencha um cargo por campo (ex: `Software Engineer`). Com mais de um, a extensão busca `"Cargo 1" OR "Cargo 2"`. Com um só, você pode usar operadores booleanos (`"gerente de produto"`, `vendas OR marketing`, `programador NOT gerente`). Deixe em branco se já estiver em uma busca filtrada manualmente.
   - **Localidades:** defina a quantidade e preencha uma localidade por campo (ex: `United States`, `Brazil`, `Canada`). Todas entram juntas no filtro de localização da busca.
   - **Nota:** Escreva sua mensagem usando `{firstName}` para inserir o primeiro nome do contato (ex: `Hi {firstName}, I came across your profile and would love to connect!`).
   - **Apenas Open to Work:** Marque se quiser filtrar somente candidatos com o selo `#OPEN_TO_WORK`.
   - **Critério de parada:** Escolha entre *Sem limite*, *Pessoas*, *Páginas* ou *Tempo* e defina o valor desejado.
4. Clique em **Iniciar** para começar a automação.
5. Para interromper a qualquer momento, abra o popup e clique em **Parar**.

---

## ⚠️ Aviso de Uso Responsável

O LinkedIn possui limites semanais e mecanismos anti-spam para envio de convites. Embora a extensão já utilize intervalos humanizados aleatórios entre ações, perfis e páginas:
- Recomenda-se enviar **entre 15 e 30 convites por sessão/dia**.
- Evite rodar múltiplas abas automatizadas simultaneamente.
- O uso desta ferramenta é de inteira responsabilidade do usuário.
