import { Matches } from './Matches';

describe('Matches page', () => {
  beforeEach(() => {
    cy.mount(<Matches />);
  });

  it('відображає заголовок, фільтр турнірів, панель дат та стрічку новин', () => {
    cy.contains('h1', 'Розклад та результати матчів').should('be.visible');
    cy.contains('label', 'Турнір').find('select').should('have.value', '');
    cy.get('input[aria-label="Обрати дату"]').should('be.visible');
    cy.get('button[aria-label="Попередній день"]').should('be.visible');
    cy.get('button[aria-label="Наступний день"]').should('be.visible');
    cy.contains('button', 'Сьогодні').should('be.visible');
    cy.contains('h2', 'Стрічка новин').should('be.visible');
  });

  it('змінює дату при натисканні кнопок навігації та виборі дати', () => {
    cy.get('input[aria-label="Обрати дату"]')
      .clear()
      .type('2026-12-15')
      .should('have.value', '2026-12-15');

    cy.get('button[aria-label="Наступний день"]').click();
    cy.get('input[aria-label="Обрати дату"]').should('have.value', '2026-12-16');

    cy.get('button[aria-label="Попередній день"]').click();
    cy.get('input[aria-label="Обрати дату"]').should('have.value', '2026-12-15');

    cy.contains('button', 'Сьогодні').click();
    cy.get('input[aria-label="Обрати дату"]').invoke('val').should('not.be.empty');
  });

  it('дозволяє вибирати турнір та розгортати деталі матчу за наявності ігор', () => {
    cy.get('select')
      .find('option')
      .then(($options) => {
        if ($options.length > 1) {
          const secondVal = $options.eq(1).val();
          cy.get('select').select(secondVal).should('have.value', secondVal);
          cy.get('select').select('');
        }
      });

    cy.get('#matches').then(($box) => {
      const matchBtn = $box.find('button[aria-expanded]');
      if (matchBtn.length > 0) {
        cy.wrap(matchBtn.first()).should('have.attr', 'aria-expanded', 'false').click();
        cy.wrap(matchBtn.first()).should('have.attr', 'aria-expanded', 'true');
      }
    });
  });
});
