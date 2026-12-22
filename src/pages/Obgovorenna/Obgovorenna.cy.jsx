import { MemoryRouter } from 'react-router-dom';
import { Obgovorenna } from './Obgovorenna';

describe('Obgovorenna page', () => {
  beforeEach(() => {
    cy.mount(
      <MemoryRouter>
        <Obgovorenna />
      </MemoryRouter>,
    );
  });

  it('відображає заголовок сторінки обговорень та картку активної теми', () => {
    cy.contains('h1', 'Обговорення футбольних новин').should('be.visible');
    cy.contains(
      'Актуальні новини дня для обговорення та обміну думками з іншими вболівальниками',
    ).should('be.visible');
    cy.get('article h2', { timeout: 10000 }).should('be.visible');
  });

  it('відображає секцію коментарів та посилання для входу неавторизованим користувачам', () => {
    cy.get('a[href="/login"]').should('be.visible');
    cy.get('a[href="/register"]').should('be.visible');
  });

  it('дозволяє перемикати теми обговорення у бічній панелі', () => {
    cy.get('aside button', { timeout: 10000 }).then(($buttons) => {
      if ($buttons.length > 1) {
        const secondTitle = $buttons.eq(1).text().trim();
        cy.wrap($buttons.eq(1)).click();
        cy.get('article h2').should('not.be.empty');
        expect(secondTitle).to.not.be.empty;
      }
    });
  });
});
