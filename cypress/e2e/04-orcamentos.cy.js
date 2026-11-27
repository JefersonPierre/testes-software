const orcamento = require('../support/pages/OrcamentoFormPage');
const { gerarCnpj, lerMoeda, formatarMoeda, textoNormalizado } = require('../support/utils/documentos');

describe('MOD05 – Elaboração de orçamentos', () => {
  const cliente = { nome: `TESTE Orcamento ${Date.now()}`, cnpj: gerarCnpj() };
  let clienteUrl;

  // Setup: cliente próprio da suíte, criado por requisição (o cadastro pela tela já é coberto no CT05).
  before(() => {
    cy.login('recepcao');
    cy.enviarFormulario('/clientes/create', '/clientes', {
      cadastro: 'cliente', tipo_pessoa: 'J', nome: cliente.nome, documento: cliente.cnpj,
      cep: '13010000', logradouro: 'Rua A', numero: '1', bairro: 'Centro', cidade: 'Campinas', uf: 'SP',
      'contatos[n1][nome]': 'Compras', 'contatos[n1][email]': 'compras@teste.local', principal: 'n1',
    }).then((resposta) => {
      clienteUrl = new URL(resposta.redirects.at(-1).replace(/^\d+: /, '')).pathname;
    });
  });

  after(() => {
    cy.login('admin');
    cy.then(() => cy.enviarFormulario(clienteUrl, `${clienteUrl}/situacao`, { ativo: '0' }, 'PATCH'));
  });

  beforeEach(() => {
    cy.login('recepcao');
    orcamento.visitar();
    orcamento.escolherCliente(cliente.nome);
    orcamento.escolherTipoAmostra(1);
  });

  it('CT08 [positivo] calcula itens, taxa, desconto e total (RN13) e salva o rascunho', () => {
    const quantidade = 2;
    const taxa = 50;
    const desconto = 10;

    orcamento.adicionarPacote(quantidade);
    orcamento.informarTaxa('50,00');
    orcamento.informarDesconto('10');

    // O preço unitário vem do catálogo; o total esperado é calculado a partir dele.
    cy.get('[data-linha] [data-preco]').first().invoke('text').then((textoPreco) => {
      const preco = lerMoeda(textoPreco);
      expect(preco, 'preço do pacote').to.be.greaterThan(0);

      const itens = preco * quantidade;
      const valorDesconto = Math.round((itens + taxa) * desconto) / 100;
      const total = itens + taxa - valorDesconto;

      const igual = (esperado) => ($el) => expect(textoNormalizado($el)).to.eq(esperado);
      cy.get('[data-linha] [data-subtotal]').first().should(igual(formatarMoeda(itens)));
      orcamento.resumo('itens').should(igual(formatarMoeda(itens)));
      orcamento.resumo('taxa').should(igual(formatarMoeda(taxa)));
      orcamento.resumo('percentual').should('have.text', '10');
      orcamento.resumo('desconto').should(igual(`− ${formatarMoeda(valorDesconto)}`));
      orcamento.resumo('total').should(igual(formatarMoeda(total)));

      orcamento.salvarRascunho();

      // O servidor recalcula ao salvar e chega ao mesmo total.
      cy.location('pathname').should('match', /^\/orcamentos\/\d+$/);
      cy.get('.alerta-sucesso').invoke('text').should('match', /Orçamento .+ salvo como rascunho\./);
      cy.contains(cliente.nome).should('be.visible');
      cy.contains('dt', 'Total').next('dd').should(igual(formatarMoeda(total)));
    });
  });

  it('CT09 [negativo] avisa e recusa desconto acima do máximo permitido (RN14)', () => {
    orcamento.adicionarPacote(1);
    orcamento.informarTaxa('0');

    cy.get('#desconto_percentual').invoke('attr', 'data-desconto-maximo').then((maximoTexto) => {
      const maximo = Number(maximoTexto);
      orcamento.informarDesconto(String(maximo + 5));

      // Validação na tela...
      cy.get('[data-aviso-desconto]').should('be.visible').and('contain.text', 'Máximo permitido');
      cy.get('#desconto_percentual').should('have.class', 'campo-erro');

      // ...e no servidor: o rascunho não é salvo.
      orcamento.salvarRascunho();
      cy.location('pathname').should('eq', '/orcamentos/create');
      cy.get('.alerta-erro').should('contain.text', 'Confira os campos destacados.');
      cy.get('#desconto_percentual').parent().find('p.erro:not([hidden])')
        .should('contain.text', `Máximo permitido: ${maximo.toLocaleString('pt-BR')}%.`);
    });
  });
});
