import App from './App';

describe('App component', () => {
  beforeEach(() => {
    window.history.pushState({}, '', '/');
    cy.mount(<App />);
  });

  it('рендерить шапку та футер застосунку', () => {
    cy.get('header').should('be.visible');
    cy.get('footer').should('contain.text', '© MatchPoint');
  });

  it('перемикає сторінки при навігації по меню', () => {
    cy.contains('a', 'Увійти').click();
    cy.contains('h1', 'Вхід на сайт').should('be.visible');

    cy.contains('a', 'Реєстрація').click();
    cy.contains('h1', 'Реєстрація на сайті').should('be.visible');

    cy.contains('a', 'MatchPoint').click();
    cy.get('header').should('be.visible');
  });
});
