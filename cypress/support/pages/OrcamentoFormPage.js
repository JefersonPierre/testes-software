// Page Object da elaboração de orçamento (UC08).
class OrcamentoFormPage {
  visitar() {
    cy.intercept('GET', '**/orcamentos/buscar-clientes*').as('buscarClientes');
    cy.visit('/orcamentos/create');
    cy.get('[data-form-orcamento]').should('be.visible');
  }

  escolherCliente(termo) {
    cy.get('#busca-cliente').type(termo);
    // Espera explícita pela resposta da busca (debounce + fetch), sem cy.wait(ms) fixo.
    cy.wait('@buscarClientes').its('response.statusCode').should('eq', 200);
    cy.get('[data-cliente-resultados] [data-indice]').first().click();
    cy.get('[data-cliente-escolhido]').should('be.visible');
  }

  escolherTipoAmostra(indice = 1) {
    cy.get('#tipo_amostra_id option').eq(indice).then((opcao) => {
      cy.get('#tipo_amostra_id').select(opcao.val());
    });
  }

  adicionarPacote(quantidade) {
    cy.contains('button', 'Adicionar pacote').click();
    cy.get('[data-linha]').last().within(() => {
      cy.get('select option').not('[value=""]').first().then((opcao) => {
        cy.get('select').select(opcao.val());
      });
      cy.get('input[type="number"]').clear().type(String(quantidade));
    });
  }

  informarTaxa(valor) {
    cy.get('#taxa_coleta').clear().type(valor);
  }

  informarDesconto(valor) {
    cy.get('#desconto_percentual').clear().type(valor);
  }

  resumo(chave) {
    return cy.get(`[data-resumo="${chave}"]`);
  }

  salvarRascunho() {
    cy.contains('button', 'Salvar rascunho').click();
  }
}

module.exports = new OrcamentoFormPage();
