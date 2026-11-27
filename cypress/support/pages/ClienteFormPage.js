// Page Object do cadastro de cliente (UC03).
class ClienteFormPage {
  visitar() {
    cy.visit('/clientes/create');
    cy.get('#nome').should('be.visible');
  }

  preencherPessoaJuridica({ nome, cnpj, contato }) {
    cy.get('input[name="cadastro"][value="cliente"]').check();
    cy.get('input[name="tipo_pessoa"][value="J"]').check();
    cy.get('#nome').type(nome);
    cy.get('#documento').type(cnpj);
    // O endereço vem da consulta ao CEP (ViaCEP), simulada pelo cy.intercept do teste.
    cy.get('#cep').type('13010000');
    cy.wait('@viacep');
    cy.get('#numero').type('100');
    cy.get('[data-contato]').first().within(() => {
      cy.get('input[aria-label="Nome do contato"]').type(contato.nome);
      cy.get('input[aria-label="E-mail do contato"]').type(contato.email);
      cy.get('input[name="principal"]').check();
    });
  }

  // Resposta fixa do ViaCEP: o teste não depende do serviço externo estar no ar.
  simularViaCep() {
    cy.intercept('GET', 'https://viacep.com.br/ws/*/json/', { fixture: 'viacep-13010000.json' }).as('viacep');
  }

  salvar() {
    cy.contains('button', 'Salvar').click();
  }

  erroDoCampo(id) {
    return cy.get(`#${id}`).parent().find('.erro');
  }
}

module.exports = new ClienteFormPage();
