// Page Object da tela de acesso (UC01).
class LoginPage {
  visitar() {
    cy.visit('/login');
    cy.get('h1, h2').contains('Entrar').should('be.visible');
  }

  entrar(email, senha) {
    cy.get('#email').clear().type(email);
    if (senha) cy.get('#senha').clear().type(senha, { log: false });
    // O formulário usa validação HTML5 (type=email, required); o noValidate deixa o servidor validar,
    // que é a regra que queremos testar.
    cy.get('form').invoke('attr', 'novalidate', 'novalidate');
    cy.intercept('POST', '/login').as('postLogin');
    cy.contains('button', 'Entrar').click();
    // O servidor limita o login a 20 envios por minuto (throttle). Se o limite for atingido, a falha
    // aponta a causa em vez de um "elemento não encontrado" (ver Investigação de falhas no README).
    cy.wait('@postLogin').its('response.statusCode').then((status) => {
      expect(status, 'status do POST /login (429 = limite de 20 tentativas/minuto; aguarde 1 minuto)').to.not.eq(429);
    });
  }

  mensagemErro() {
    return cy.get('.alerta-erro[role="alert"]');
  }
}

module.exports = new LoginPage();
