import { MemoryRouter } from 'react-router-dom';
import { Header } from './Header';

describe('Header component', () => {
  beforeEach(() => {
    localStorage.setItem('mp-theme', 'light');
    cy.mount(
      <MemoryRouter>
        <Header />
      </MemoryRouter>,
    );
  });

  it('відображає логотип, навігаційне меню та посилання авторизації', () => {
    cy.contains('a', 'MatchPoint').should('have.attr', 'href', '/');

    const links = [
      { text: 'Головна', href: '/' },
      { text: 'Новини', href: '/news' },
      { text: 'Матчі та турніри', href: '/matches' },
      { text: 'Відео та Фото', href: '/video-foto' },
      { text: 'Футбол на ТБ', href: '/tv' },
      { text: 'Обговорення', href: '/forum' },
    ];

    links.forEach(({ text, href }) => {
      cy.contains('nav a', text).should('have.attr', 'href', href);
    });

    cy.contains('a', 'Увійти').should('have.attr', 'href', '/login');
    cy.contains('a', 'Реєстрація').should('have.attr', 'href', '/register');
  });

  it('перемикає світлу та темну тему', () => {
    cy.get('#theme').should('contain.text', 'Темна тема');
    cy.document().its('documentElement').should('have.attr', 'data-theme', 'light');

    cy.get('#theme').click();

    cy.get('#theme').should('contain.text', 'Світла тема');
    cy.document().its('documentElement').should('have.attr', 'data-theme', 'dark');
    cy.window().then((win) => {
      expect(win.localStorage.getItem('mp-theme')).to.equal('dark');
    });
  });
});
