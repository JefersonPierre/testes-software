// Comandos reutilizáveis da suíte.

// Login pela tela, guardado com cy.session: os testes que só precisam "estar logados"
// reaproveitam a sessão e não repetem o formulário (o login tem limite de 20 tentativas/minuto).
Cypress.Commands.add('login', (perfil) => {
  cy.fixture('usuarios').then((usuarios) => {
    const { email } = usuarios[perfil];
    cy.env(['SENHA_PADRAO']).then(({ SENHA_PADRAO }) => cy.session(
      ['login', perfil],
      () => {
        cy.visit('/login');
        cy.get('#email').type(email);
        cy.get('#senha').type(SENHA_PADRAO, { log: false });
        cy.contains('button', 'Entrar').click();
        cy.location('pathname').should('eq', '/');
      },
      {
        validate() {
          cy.request({ url: '/', followRedirect: false }).its('status').should('eq', 200);
        },
        cacheAcrossSpecs: true,
      },
    ));
  });
});

Cypress.Commands.add('sair', () => {
  cy.contains('button', 'Sair').click();
  cy.location('pathname').should('eq', '/login');
});

// Envia um formulário do sistema por requisição (com o token CSRF da própria página).
// Usado só em preparação/limpeza de dados, nunca no comportamento sob teste.
Cypress.Commands.add('enviarFormulario', (paginaUrl, acao, campos, metodo = 'POST') => {
  cy.request(paginaUrl).then(({ body }) => {
    const token = body.match(/name="_token" value="([^"]+)"/)[1];
    const corpo = { _token: token, ...campos };
    if (metodo !== 'POST') corpo._method = metodo;
    return cy.request({ method: 'POST', url: acao, form: true, body: corpo });
  });
});
