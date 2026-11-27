// CT04 – matriz de permissões por perfil (RF26 / RN26). Orientado a dados: cada linha da massa é uma
// permissão diferente da matriz (seção 7.4 do Entregável 2), não o mesmo comportamento repetido.
describe('MOD07 – Controle de acesso por perfil', () => {
  const casos = require('../fixtures/permissoes.json');

  context('CT04 [negativo] perfil sem permissão recebe "Acesso negado"', () => {
    casos.forEach(({ perfil, rota, descricao }) => {
      it(`${descricao} (${rota})`, () => {
        cy.login(perfil);
        cy.request({ url: rota, failOnStatusCode: false }).its('status').should('eq', 403);

        cy.visit(rota, { failOnStatusCode: false });
        cy.get('h1').should('have.text', 'Acesso negado');
        cy.contains('Você não tem permissão para acessar esta funcionalidade.').should('be.visible');
      });
    });
  });

  it('CT04b [positivo] perfil com permissão acessa a mesma área', () => {
    cy.login('recepcao');
    cy.visit('/orcamentos');
    cy.location('pathname').should('eq', '/orcamentos');
    cy.get('h1').should('not.have.text', 'Acesso negado').and('contain.text', 'Orçamentos');
  });
});
