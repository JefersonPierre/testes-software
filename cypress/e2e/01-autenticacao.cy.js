const login = require('../support/pages/LoginPage');

describe('MOD01 – Autenticação', () => {
  beforeEach(() => {
    cy.clearAllCookies();
  });

  it('CT01 [positivo] entra com credenciais válidas e encerra a sessão ao sair', () => {
    cy.fixture('usuarios').then(({ admin }) => cy.env(['SENHA_PADRAO']).then(({ SENHA_PADRAO }) => {
      login.visitar();
      login.entrar(admin.email, SENHA_PADRAO);

      cy.location('pathname').should('eq', '/');
      cy.get('h1').should('contain.text', 'Olá,');
      cy.get('aside, nav, header').should('contain.text', admin.perfil);

      cy.sair();
      // Depois de sair, a área restrita volta a exigir login.
      cy.visit('/clientes');
      cy.location('pathname').should('eq', '/login');
    }));
  });

  // Teste orientado a dados: cada linha da massa exercita uma regra diferente da validação do login.
  context('CT02 [negativo] recusa credenciais inválidas', () => {
    const casos = require('../fixtures/login-invalido.json');

    casos.forEach(({ caso, regra, email, senha, mensagem }) => {
      it(`${caso} – ${regra}`, () => {
        login.visitar();
        login.entrar(email, senha);

        cy.location('pathname').should('eq', '/login');
        login.mensagemErro().should('contain.text', mensagem);
        // Nenhuma sessão autenticada foi criada: a página inicial ainda redireciona para o login.
        cy.request({ url: '/', followRedirect: false }).its('status').should('eq', 302);
      });
    });
  });

  context('CT03 [negativo] bloqueia o acesso após 5 senhas incorretas (RN09)', () => {
    const email = `bloqueio.${Date.now()}@teste.local`;
    let usuarioId;

    // Setup: um usuário só para este teste, para não bloquear os usuários de exemplo.
    before(() => {
      cy.login('admin');
      cy.enviarFormulario('/usuarios/create', '/usuarios', {
        nome: 'TESTE Bloqueio Cypress',
        email,
        'perfis[]': 'COLETOR',
      }).then((resposta) => {
        expect(resposta.status).to.eq(200);
      });
      cy.visit(`/usuarios?busca=${encodeURIComponent(email)}`);
      cy.contains('tr', email).find('a[href*="/usuarios/"][href$="/edit"]').invoke('attr', 'href').then((href) => {
        usuarioId = href.match(/usuarios\/(\d+)/)[1];
      });
    });

    // Teardown: o usuário de teste é inativado (o sistema não exclui usuários).
    after(() => {
      cy.clearAllCookies();
      cy.login('admin');
      cy.then(() => {
        cy.enviarFormulario('/usuarios', `/usuarios/${usuarioId}/situacao`, { ativo: '0' }, 'PATCH');
      });
    });

    it('avisa a tentativa atual, bloqueia na quinta e mantém o bloqueio na sexta', () => {
      cy.clearAllCookies();
      login.visitar();

      for (let tentativa = 1; tentativa <= 4; tentativa++) {
        login.entrar(email, `SenhaErrada${tentativa}`);
        login.mensagemErro().should('contain.text', `Tentativa ${tentativa} de 5`);
      }

      login.entrar(email, 'SenhaErrada5');
      login.mensagemErro().should('contain.text', 'Acesso bloqueado por 15 minutos após 5 tentativas incorretas.');

      login.entrar(email, 'SenhaErrada6');
      login.mensagemErro().should('contain.text', 'Acesso bloqueado por excesso de tentativas');
      cy.location('pathname').should('eq', '/login');
    });
  });
});
