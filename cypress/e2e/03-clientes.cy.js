const form = require('../support/pages/ClienteFormPage');
const { gerarCnpj, invalidarCnpj } = require('../support/utils/documentos');

describe('MOD02 – Cadastro de clientes', () => {
  const cnpj = gerarCnpj();
  const nome = `TESTE Cypress Ltda ${Date.now()}`;
  const criados = [];
  // Cliente já existente, criado no setup por requisição, para o teste de duplicidade não depender do CT05.
  const existente = { nome: `TESTE Existente ${Date.now()}`, cnpj: gerarCnpj() };
  let existenteUrl;

  before(() => {
    cy.login('recepcao');
    cy.enviarFormulario('/clientes/create', '/clientes', {
      cadastro: 'cliente', tipo_pessoa: 'J', nome: existente.nome, documento: existente.cnpj,
      cep: '13010000', logradouro: 'Rua A', numero: '1', bairro: 'Centro', cidade: 'Campinas', uf: 'SP',
      'contatos[n1][nome]': 'Contato', 'contatos[n1][email]': 'contato@teste.local', principal: 'n1',
    }).then((resposta) => {
      existenteUrl = new URL(resposta.redirects.at(-1).replace(/^\d+: /, '')).pathname;
      expect(existenteUrl).to.match(/^\/clientes\/\d+$/);
      criados.push(existenteUrl);
    });
  });

  beforeEach(() => {
    cy.login('recepcao');
    form.simularViaCep();
  });

  // Teardown: inativa o cliente criado pela suíte (o sistema não exclui clientes – RF07).
  after(() => {
    cy.login('admin');
    criados.forEach((url) => cy.enviarFormulario(url, `${url}/situacao`, { ativo: '0' }, 'PATCH'));
  });

  it('CT05 [positivo] cadastra pessoa jurídica com o endereço preenchido pelo CEP', () => {
    form.visitar();
    form.preencherPessoaJuridica({
      nome,
      cnpj,
      contato: { nome: 'Contato Teste', email: 'contato@teste.local' },
    });

    // O endereço veio da consulta ao CEP.
    cy.get('#logradouro').should('have.value', 'Rua Barão de Jaguara');
    cy.get('#cidade').should('have.value', 'Campinas');
    cy.get('#uf').should('have.value', 'SP');
    cy.get('[data-aviso-cep]').should('contain.text', 'Endereço preenchido pelo CEP');

    form.salvar();

    cy.location('pathname').should('match', /^\/clientes\/\d+$/).then((caminho) => criados.push(caminho));
    cy.get('.alerta-sucesso').should('have.text', 'Cliente cadastrado.');
    cy.get('h1').should('contain.text', nome);
    const formatado = cnpj.replace(/^(\d{2})(\d{3})(\d{3})(\d{4})(\d{2})$/, '$1.$2.$3/$4-$5');
    cy.contains(formatado).should('be.visible');
  });

  it('CT06 [negativo] recusa CNPJ com dígito verificador inválido (RN01)', () => {
    form.visitar();
    form.preencherPessoaJuridica({
      nome: 'TESTE CNPJ inválido',
      cnpj: invalidarCnpj(gerarCnpj()),
      contato: { nome: 'Contato', email: 'contato@teste.local' },
    });
    form.salvar();

    cy.location('pathname').should('eq', '/clientes/create');
    form.erroDoCampo('documento').should('have.text', 'CNPJ inválido: confira os dígitos.');
    cy.get('#documento').should('have.class', 'campo-erro');
    // Os dados digitados são mantidos para correção.
    cy.get('#nome').should('have.value', 'TESTE CNPJ inválido');
  });

  it('CT07 [negativo] recusa CNPJ já cadastrado e oferece abrir o cliente existente (RN01)', () => {
    form.visitar();
    form.preencherPessoaJuridica({
      nome: 'TESTE CNPJ duplicado',
      cnpj: existente.cnpj,
      contato: { nome: 'Contato', email: 'contato@teste.local' },
    });
    form.salvar();

    cy.location('pathname').should('eq', '/clientes/create');
    form.erroDoCampo('documento').should('have.text', 'CNPJ já cadastrado.');
    cy.contains('a', `Abrir o cadastro de ${existente.nome}`).should('have.attr', 'href').and('include', existenteUrl);
  });
});
