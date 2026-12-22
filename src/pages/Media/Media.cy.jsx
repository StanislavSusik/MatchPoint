import { MemoryRouter } from 'react-router-dom';
import { Media } from './Media';

describe('Media page', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/api.rss2json.com/**', {
      statusCode: 200,
      body: { status: 'ok', items: [] },
    });

    cy.intercept('GET', '**/site.api.espn.com/**', {
      statusCode: 200,
      body: { articles: [] },
    });

    cy.mount(
      <MemoryRouter>
        <Media />
      </MemoryRouter>,
    );
  });

  it('відображає заголовок, відеоплеєр та блок авторизації для коментарів', () => {
    cy.contains('h1', 'Відео та Фото').should('be.visible');
    cy.get('iframe').should('have.attr', 'src').and('include', 'youtube.com/embed/3XviR7esUvo');
    cy.contains('h3', 'Коментарі до відео').should('be.visible');
    cy.contains('Бажаєте прокоментувати відео?').should('be.visible');
    cy.contains('a', 'Увійти').should('have.attr', 'href', '/login');
    cy.contains('a', 'Реєстрація').should('have.attr', 'href', '/register');
  });

  it('перемикає активне відео при виборі з плейлиста', () => {
    cy.contains('h3', 'Інші футбольні відео').should('be.visible');
    cy.contains(
      'button',
      'Тактична дуель на полі: нестандартні рішення проти суворої оборони',
    ).click();

    cy.get('iframe').should('have.attr', 'src').and('include', 'youtube.com/embed/Iy1rumAE9Tw');
    cy.contains('h2', 'Тактична дуель на полі: нестандартні рішення проти суворої оборони').should(
      'be.visible',
    );
  });

  it('відкриває та закриває фото у повноекранному режимі в галереї', () => {
    cy.contains('h2', 'Фотогалерея футбольних матчів').should('be.visible');
    cy.contains('Вечірній матч під прожекторами стадіону').click();

    cy.contains('button', '✕').should('be.visible').click();
    cy.contains('button', '✕').should('not.exist');
  });
});
