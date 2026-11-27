# Testes automatizados – Laboratório IQA (Cypress + JavaScript)

Trabalho da disciplina **Testes de Software** (2ª etapa): suíte de testes automatizados end-to-end de um sistema web real.

- **Sistema sob teste:** Laboratório IQA, sistema de gestão de um laboratório de análise de qualidade da água
  (clientes, orçamentos, coletas, resultados e laudos). Código em [JefersonPierre/mvpii](https://github.com/JefersonPierre/mvpii),
  publicado em https://laboratorio-iqa.onrender.com. Não é um dos sistemas usados nas aulas.
- **Ferramenta principal:** opção **B – Cypress + JavaScript** (Cypress 16.4, Electron/Chrome).
- **Relatório:** `cypress-mochawesome-reporter` (HTML com gráficos, capturas de tela das falhas e vídeos de cada spec).
- Este repositório só **usa** a aplicação. Nada do repositório do sistema foi alterado.

## Resultado da execução final

**16 testes em 5 specs: 16 passaram, 0 falharam** (Cypress 16.4.0, Electron, 29 s).

| Evidência | Arquivo |
| --- | --- |
| Relatório HTML (abrir no navegador) | [`relatorios/html/index.html`](relatorios/html/index.html) |
| Vídeos de cada spec | [`relatorios/html/videos/`](relatorios/html/videos) |
| Saída do terminal da execução final | [`docs/evidencias/execucao-final-console.log`](docs/evidencias/execucao-final-console.log) |
| Captura do relatório | [`docs/evidencias/relatorio-mochawesome.png`](docs/evidencias/relatorio-mochawesome.png) |
| Falha investigada (seção abaixo) | [`docs/evidencias/falha-investigada-ct03-429.png`](docs/evidencias/falha-investigada-ct03-429.png) |

![Relatório da execução final](docs/evidencias/relatorio-mochawesome.png)

## 1. Exploração manual do sistema

Antes da automação o sistema foi explorado com os quatro perfis de exemplo (Administrador, Recepção, Coletor e Analista).
Principais fluxos e funcionalidades identificados:

| Módulo | Fluxo | Regras observadas |
| --- | --- | --- |
| MOD01 Acesso | Login, sair, recuperar senha | Mensagem genérica para credencial errada; contador de tentativas; bloqueio de 15 min na 5ª senha errada (RN09); limite de 20 envios do login por minuto (throttle) |
| MOD07 Perfis | Menu e rotas por perfil | Rota sem permissão devolve **403 – Acesso negado** (matriz de permissões RN26) |
| MOD02 Clientes | Cadastro de cliente/interessado, PF/PJ, contatos | CPF/CNPJ com dígitos verificadores e único (RN01); CEP preenche o endereço pelo ViaCEP; ao menos um contato principal com telefone ou e-mail (RN02) |
| MOD05 Orçamentos | Busca de cliente, pacotes/parâmetros, taxa e desconto, rascunho | Resumo calculado na tela e recalculado no servidor (RN13); desconto limitado ao máximo das configurações (RN14) |
| MOD08–MOD12 Coletas e resultados | Agenda, roteiro em mapa, app do coletor offline, recebimento, resultados | Fluxos longos, com GPS, câmera, mapa e modo sem internet |
| MOD14 Laudos | Emissão em PDF com QR Code e verificação pública | A página pública mostra só autenticidade e situação, nunca os resultados (RN57) |

## 2. Planejamento da automação

| # | Funcionalidade | Objetivo | Resultado esperado | Prioridade | Automatizar? | Justificativa |
| --- | --- | --- | --- | --- | --- | --- |
| CT01 | Login e sair | Validar o acesso com credenciais corretas e o encerramento da sessão | Página inicial com "Olá," e o perfil; depois de sair, área restrita redireciona ao login | Alta | **Sim** | Porta de entrada de todos os fluxos; executado a cada versão (regressão) |
| CT02 | Login inválido | Garantir que credenciais inválidas são recusadas sem revelar se o e-mail existe | Fica em `/login`, mensagem de erro, sem sessão criada | Alta | **Sim** | Segurança; massa de dados em fixture cobre regras diferentes (formato do e-mail e usuário inexistente) |
| CT03 | Bloqueio por tentativas | Verificar o contador e o bloqueio na 5ª senha errada (RN09) | "Tentativa N de 5"; na 5ª "Acesso bloqueado por 15 minutos"; na 6ª continua bloqueado | Alta | **Sim** | Regra de segurança com 6 passos repetitivos, fácil de errar manualmente; usa usuário próprio criado no setup |
| CT04 | Controle de acesso por perfil | Garantir que cada perfil só acessa o que a matriz permite (RN26) | HTTP 403 e tela "Acesso negado" para rota não permitida; acesso normal para perfil permitido | Alta | **Sim** | Risco alto (exposição de dados); matriz grande, ideal para teste orientado a dados |
| CT05 | Cadastro de cliente PJ | Cadastrar cliente com CNPJ válido e endereço pelo CEP | "Cliente cadastrado.", ficha com o CNPJ formatado | Alta | **Sim** | Fluxo principal da recepção; o ViaCEP é simulado com `cy.intercept` para não depender de serviço externo |
| CT06 | CNPJ inválido | Recusar CNPJ com dígito verificador errado (RN01) | Permanece no formulário com "CNPJ inválido: confira os dígitos." e dados mantidos | Média | **Sim** | Validação de regra de negócio no servidor |
| CT07 | CNPJ duplicado | Recusar CNPJ já cadastrado (RN01) | "CNPJ já cadastrado." e link para abrir o cliente existente | Média | **Sim** | Regra diferente da do CT06 (unicidade e não dígito); cliente existente criado no setup |
| CT08 | Cálculo do orçamento | Validar subtotal, taxa, desconto e total na tela e no servidor (RN13) | Valores do resumo iguais ao cálculo esperado; rascunho salvo com o mesmo total | Alta | **Sim** | Cálculo financeiro com JavaScript dinâmico; o esperado é calculado a partir do preço do catálogo, então funciona com qualquer catálogo |
| CT09 | Desconto acima do máximo | Recusar desconto maior que o permitido (RN14) | Aviso na tela, campo destacado e servidor não salva | Alta | **Sim** | Regra comercial validada em duas camadas (tela e servidor) |
| CT10 | Verificação pública do laudo | Confirmar um laudo autêntico pelo código do QR Code | "Laudo autêntico e vigente." sem exibir resultados | Média | **Sim** | Página pública, usada por terceiros; o código é lido do sistema no setup |
| CT11 | Código de laudo inexistente | Informar código inválido | "Laudo não encontrado. Confira o código digitado." | Média | **Sim** | Caso negativo da mesma página, sem dados vazando |
| CT12 | Recuperação de senha por e-mail | Receber o link de nova senha | E-mail com link válido | Média | Não | A aplicação publicada não envia e-mail de verdade; depende de caixa de e-mail externa |
| CT13 | App do coletor sem internet | Registrar coleta offline e sincronizar ao voltar a conexão | Registro "Pendente de envio" e envio automático | Alta | Não | Depende de PWA instalado, GPS, câmera e alternância de rede; custo alto e instável no Cypress. Melhor como teste manual exploratório em celular |
| CT14 | PDF do laudo e QR Code | Conferir o layout do PDF e o QR impresso | PDF legível com QR apontando para a verificação | Baixa | Não | Validação visual de documento; o link do QR é coberto pelo CT10 |
| CT15 | Mapa do roteiro de coletas | Conferir a ordem e os marcadores no mapa | Pontos na ordem certa | Baixa | Não | Componente visual de terceiros (Leaflet/OpenStreetMap); pouco valor de regressão automatizada |

**Escolhidos para a suíte:** CT01 a CT11 (11 cenários, 16 execuções no relatório porque CT02 e CT04 são orientados a dados).

### Classificação exigida pelo enunciado

- **Positivos (mín. 2):** CT01, CT04b, CT05, CT08, CT10 → 5 testes.
- **Negativos (mín. 2):** CT02 (2 casos), CT03, CT04 (4 casos), CT06, CT07, CT09, CT11 → 11 testes.
- **Assertions:** todo teste tem ao menos uma condição objetiva (URL, status HTTP, texto exato da mensagem, classe de erro no campo ou valor calculado).

## 3. Estrutura do projeto

```
cypress.config.js              baseUrl, relatório, vídeos, viewport e tempos de espera
cypress/
  e2e/
    01-autenticacao.cy.js      CT01, CT02 (orientado a dados), CT03 (com setup e teardown)
    02-controle-acesso.cy.js   CT04 (orientado a dados) e CT04b
    03-clientes.cy.js          CT05, CT06, CT07
    04-orcamentos.cy.js        CT08, CT09
    05-verificacao-laudo.cy.js CT10, CT11
  fixtures/                    massa de dados: usuários, logins inválidos, matriz de permissões, resposta do ViaCEP
  support/
    commands.js                cy.login (com cy.session), cy.sair, cy.enviarFormulario (preparação de dados)
    pages/                     Page Objects: LoginPage, ClienteFormPage, OrcamentoFormPage
    utils/documentos.js        geração de CNPJ válido, formatação e leitura de valores em R$
relatorios/html/               relatório da execução final (index.html + vídeos)
docs/evidencias/               saída do terminal, captura do relatório e da falha investigada
```

### Conceitos da disciplina aplicados

| Conceito | Onde |
| --- | --- |
| Seletores | `id` e `name` dos campos, atributos `data-*` da aplicação (`[data-resumo="total"]`, `[data-linha]`), `role="alert"`/`role="status"`; nada de seletor por posição de CSS de layout |
| Esperas e sincronização | Sem `cy.wait(ms)` fixo. `cy.intercept` + `cy.wait('@alias')` na busca de clientes (debounce + fetch), no ViaCEP simulado e no POST do login; asserções com nova tentativa automática do Cypress |
| Assertions | Texto exato das mensagens, URL, status HTTP (403, 302), classe `campo-erro`, valores calculados |
| Positivos e negativos | Ver classificação acima |
| Reutilização de código | Page Objects, comandos customizados, utilitários de CNPJ e moeda |
| Parametrização / orientado a dados | `fixtures/login-invalido.json` (CT02) e `fixtures/permissoes.json` (CT04): um `it` por linha, cada linha uma regra diferente |
| Setup e teardown | `before`/`after` criam e inativam o usuário do CT03 e os clientes do CT05, CT07 e CT08 (o sistema não exclui registros); `beforeEach` limpa cookies ou faz login |
| Organização de suítes | Um spec por módulo do sistema, `describe`/`context` por cenário, IDs CTxx iguais aos do planejamento |
| Investigação de falhas | Seção 5 |
| Relatórios e evidências | Mochawesome HTML, vídeos, captura automática na falha, log do terminal |

## 4. Como executar

Os testes acessam o sistema publicado em https://laboratorio-iqa.onrender.com. **Não é preciso baixar nem
instalar o sistema (mvpii)**: basta este repositório.

Pré-requisito: [Node.js](https://nodejs.org) 18 ou mais novo. O Git é opcional (dá para baixar o ZIP em
**Code → Download ZIP**) e o Chrome também (o Cypress traz o navegador Electron).

1. Baixe o projeto e instale as dependências (na primeira vez o Cypress é baixado, uns 3 minutos):
   ```bash
   git clone https://github.com/JefersonPierre/testes-software.git
   cd testes-software
   npm install
   ```
2. Abra https://laboratorio-iqa.onrender.com/login no navegador e espere carregar. O Render desliga o site quando
   fica parado, e a primeira visita pode levar até 1 minuto.
3. Rode os testes:

| Comando | O que faz |
| --- | --- |
| `npm test` | Roda todos os testes sem janela e gera o relatório em `relatorios/html/index.html` |
| `npm run test:headed` | Roda todos os testes com o navegador visível na tela |
| `npm run cy:open` | Modo interativo: escolha **E2E Testing**, o navegador e clique em cada arquivo para ver passo a passo |
| `npm run test:local` | Roda contra uma cópia local do sistema em `http://localhost:8000` |

Cuidados:
- O servidor aceita no máximo 20 logins por minuto. Entre duas execuções completas seguidas, espere 1 minuto.
- Os testes usam os usuários de exemplo (`admin@`, `recepcao@`, `coletor@` e `analista@laboratorio.local`, senha
  `Admin12345`). Outra senha: `CYPRESS_SENHA_PADRAO=minhaSenha npm test`.
- Só quer ver o resultado? O relatório HTML e os vídeos já estão em `relatorios/html` (baixe o repositório e abra
  o `index.html` no navegador).

**Ambiente da execução final:** cópia local do sistema (mesmo código da publicação, banco SQLite recriado com
`php artisan migrate:fresh --seed`), servida em `http://localhost:8000`, com o Cypress 16.4.0 na imagem Docker
`cypress/included:16.4.0`. A única diferença da cópia local foi remover a fonte externa `fonts.bunny.net` do build,
porque o ambiente de execução não tinha acesso a esse endereço. Isso não afeta nenhum comportamento testado.

Os testes criam dados com prefixo `TESTE` (clientes, um orçamento em rascunho e um usuário) e inativam os
clientes e o usuário no final.

## 5. Investigação de falhas

### Falha 1: CT03 falhou ao rodar a suíte duas vezes seguidas

- **Sintoma:** na segunda execução seguida, o CT03 falhou com
  `Expected to find element: .alerta-erro[role="alert"], but never found it` logo na 1ª tentativa.
- **Evidência:** a captura automática ([falha-investigada-ct03-429.png](docs/evidencias/falha-investigada-ct03-429.png))
  mostra a página **429 – Muitas tentativas. Aguarde um minuto e tente novamente.** em vez da tela de login.
- **Causa:** a rota `POST /login` tem `throttle:20,1` (no máximo 20 envios por minuto por IP). As duas execuções somadas
  passaram de 20 logins em menos de um minuto. Não é um defeito do sistema: é uma proteção contra força bruta, e
  a falha veio da forma de executar a suíte.
- **Correção na suíte:**
  1. `cy.login` usa `cy.session`, então os testes que só precisam estar logados não repetem o formulário;
  2. `LoginPage.entrar` intercepta o `POST /login` e verifica o status. Se for 429, a falha agora diz a causa
     ("429 = limite de 20 tentativas/minuto; aguarde 1 minuto") em vez de "elemento não encontrado";
  3. recomendação: aguardar 1 minuto entre execuções completas seguidas.
- **Depois:** execução final com 16 de 16 aprovados.

### Falha 2 (durante o desenvolvimento): CT08 comparando "R$ 300,00" com "R$ 300,00"

- **Sintoma:** `expected 'R$ 300,00' to equal 'R$ 300,00'`: textos aparentemente iguais.
- **Causa:** a tela de edição formata valores com `Intl.NumberFormat`, que põe um espaço não separável (U+00A0)
  depois de "R$"; a ficha do orçamento, gerada em PHP, usa espaço comum.
- **Correção:** as comparações normalizam os espaços (`textoNormalizado`) antes de comparar. O valor é o mesmo nas
  duas telas; só o caractere de espaço difere. Ponto de atenção registrado para o sistema: padronizar a formatação.
