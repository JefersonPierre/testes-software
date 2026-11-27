const { defineConfig } = require('cypress');

// Endereço do sistema sob teste. Padrão: cópia local (php artisan serve).
// Para rodar contra a publicação: npx cypress run --config baseUrl=https://laboratorio-iqa.onrender.com
module.exports = defineConfig({
  reporter: 'cypress-mochawesome-reporter',
  reporterOptions: {
    reportDir: 'relatorios/html',
    reportPageTitle: 'Suíte Cypress – Laboratório IQA',
    charts: true,
    embeddedScreenshots: true,
    inlineAssets: true,
    saveAllAttempts: false,
  },
  video: true,
  videosFolder: 'relatorios/videos',
  screenshotsFolder: 'relatorios/screenshots',
  screenshotOnRunFailure: true,
  viewportWidth: 1366,
  viewportHeight: 900,
  defaultCommandTimeout: 10000,
  retries: { runMode: 0, openMode: 0 },
  e2e: {
    baseUrl: 'http://localhost:8000',
    specPattern: 'cypress/e2e/**/*.cy.js',
    setupNodeEvents(on, config) {
      require('cypress-mochawesome-reporter/plugin')(on);
      return config;
    },
  },
  env: {
    // Senha dos usuários de exemplo; pode ser trocada com CYPRESS_SENHA_PADRAO=...
    SENHA_PADRAO: 'Admin12345',
  },
});
