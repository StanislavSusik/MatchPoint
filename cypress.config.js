import { defineConfig } from "cypress";

export default defineConfig({
  e2e: {
    baseUrl: "http://localhost:5173",
    specPattern: "cypress/e2e/**/*.cy.{js,jsx,ts,tsx}",
    supportFile: "cypress/support/e2e.js",
    setupNodeEvents(on, config) {
      // залишаємо для плагінів (наприклад, code coverage)
    },
  },
  component: {
    devServer: {
      framework: "react",
      bundler: "vite",
    },
  },
});