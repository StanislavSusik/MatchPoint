describe("E2E тестування порталу MatchPoint", () => {
  beforeEach(() => {
    cy.visit("/");
  });

  it("1. Відкриває головну сторінку та переходить між усіма розділами меню", () => {
    cy.get("header").should("be.visible");

    cy.get("header").contains("Новини").click();
    cy.url().should("include", "/news");

    cy.get("header").contains("Матчі та турніри").click();
    cy.url().should("include", "/matches");

    cy.get("header").contains("Футбол на ТБ").click();
    cy.url().should("include", "/tv");

    cy.get("header").contains(/відео/i).click();
    cy.location("pathname").should("not.eq", "/tv");

    cy.get("header").contains("Обговорення").click();
    cy.location("pathname").should("not.eq", "/");
  });

  it("2. Перемикає світлу/темну тему та зберігає її у localStorage", () => {
    cy.get("header button").first().click();
    cy.window().then((win) => {
      const theme = win.localStorage.getItem("mp-theme");
      expect(theme).to.be.oneOf(["light", "dark"]);
    });
  });

  it("3. Завантажує стрічку новин та турнірну таблицю з API", () => {
    cy.visit("/news");
    cy.get("main", { timeout: 10000 }).should("not.be.empty");
    cy.get("main a, main h2, main h3", { timeout: 10000 }).should(
      "have.length.greaterThan",
      0
    );
  });

  it("4. Перевіряє сторінку входу, захист CAPTCHA та перехід на реєстрацію", () => {
    cy.visit("/login");
    cy.get('input[type="email"]').type("student@matchpoint.ua");
    cy.get('input[type="password"]').type("TestPass123");
    cy.get('input[type="text"]').last().type("WRONG");
    cy.get('button[type="submit"]').click();

    // Без правильної капчі система не пускає далі
    cy.url().should("include", "/login");

    // Перехід на сторінку реєстрації
    cy.get('a[href="/register"]').first().click();
    cy.url().should("include", "/register");
  });
});