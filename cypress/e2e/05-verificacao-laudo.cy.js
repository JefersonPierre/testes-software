// MOD14 – Verificação pública do laudo pelo código do QR Code (RF55 / RN57), sem login.
describe('MOD14 – Verificação pública de laudos', () => {
  let codigo;

  // Setup: o código de um laudo emitido é lido na área restrita (ele muda a cada banco).
  before(() => {
    cy.login('analista');
    cy.visit('/laudos');
    cy.get('a[href*="/laudos/"]').filter((_, a) => /\/laudos\/\d+$/.test(a.getAttribute('href'))).first().click();
    cy.get('a[href*="/verificar-laudo/"]').invoke('text').then((texto) => {
      codigo = texto.trim();
      expect(codigo).to.match(/^[A-Z0-9-]{6,}$/);
    });
  });

  beforeEach(() => {
    cy.clearAllCookies(); // a página é pública: os testes rodam sem sessão
  });

  it('CT10 [positivo] confirma que o laudo é autêntico sem exibir os resultados', () => {
    cy.visit('/verificar-laudo');
    cy.get('#codigo').type(codigo.toLowerCase()); // aceita minúsculas e hífens
    cy.contains('button', 'Verificar').click();

    cy.get('[role="status"]').should('contain.text', 'Laudo autêntico e vigente.');
    cy.contains('dt', 'Número').next('dd').invoke('text').should('not.be.empty');
    cy.contains('dt', 'Situação').next('dd').should('contain.text', 'Vigente');
    cy.contains('Os resultados constam apenas no laudo entregue ao cliente.').should('be.visible');
  });

  it('CT11 [negativo] informa quando o código não corresponde a nenhum laudo', () => {
    cy.visit('/verificar-laudo/ZZZZ-0000-00');
    cy.get('[role="alert"]').should('have.text', 'Laudo não encontrado. Confira o código digitado.');
    cy.get('[role="status"]').should('not.exist');
    cy.get('dl').should('not.exist');
  });
});
