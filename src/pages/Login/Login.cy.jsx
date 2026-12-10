import { MemoryRouter } from 'react-router-dom';
import { Login } from './Login';

describe('Login page', () => {
  beforeEach(() => {
    cy.mount(
      <MemoryRouter>
        <Login />
      </MemoryRouter>,
    );
  });

  it('відображає форму входу та всі необхідні поля', () => {
    cy.contains('h1', 'Вхід на сайт').should('be.visible');
    cy.get('#login').should('be.visible');
    cy.get('#password').should('be.visible');
    cy.get('canvas').should('be.visible');
    cy.get('input[placeholder="Символи з картинки"]').should('be.visible');
    cy.contains('button', 'Увійти').should('be.visible');
    cy.contains('a', 'Ще немає акаунту? Зареєструватися').should('have.attr', 'href', '/register');
  });

  it('дозволяє вводити дані та оновлювати капчу', () => {
    cy.get('#login').type('user@matchpoint.ua').should('have.value', 'user@matchpoint.ua');
    cy.get('#password').type('secret123').should('have.value', 'secret123');
    cy.get('input[placeholder="Символи з картинки"]').type('Ab12C').should('have.value', 'Ab12C');
    cy.get('button[aria-label="Оновити картинку"]').click();
  });

  it('показує помилки валідації при відправці порожньої форми', () => {
    cy.contains('button', 'Увійти').click();
    cy.contains('Вкажіть e-mail').should('be.visible');
    cy.contains('Введіть пароль').should('be.visible');
    cy.contains('Символи введено неправильно').should('be.visible');
  });
});
