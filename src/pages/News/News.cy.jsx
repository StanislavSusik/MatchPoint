import { News } from './News';

describe('News page', () => {
  beforeEach(() => {
    cy.mount(<News />);
  });

  it('відображає заголовок сторінки новин та блок стрічки', () => {
    cy.contains('h1', 'Новини українського та світового футболу').should('be.visible');
    cy.get('main').should('be.visible');
  });

  it('відображає блок турнірної таблиці АПЛ та легенду зон', () => {
    cy.contains('h2', "Англійська Прем'єр-ліга").should('be.visible');
    cy.contains('Ліга чемпіонів').should('be.visible');
    cy.contains('Виліт').should('be.visible');
    cy.get('table', { timeout: 10000 }).should('be.visible');
    cy.get('table thead').within(() => {
      cy.contains('th', 'Команда').should('be.visible');
      cy.contains('th', 'О').should('be.visible');
    });
  });

  it('дозволяє взаємодіяти з календарем новин', () => {
    cy.get('aside')
      .last()
      .within(() => {
        cy.get('button').first().click();
        cy.get('button').eq(1).click();
      });

    cy.contains('button', 'Сьогодні').click();
    cy.contains('Новини за').should('be.visible');

    cy.contains('button', 'Всі новини').click();
    cy.contains('Усі останні новини').should('be.visible');
  });
});
