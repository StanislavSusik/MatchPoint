import { MemoryRouter } from 'react-router-dom';
import { Register } from './Register';

describe('Register page', () => {
  beforeEach(() => {
    cy.mount(
      <MemoryRouter>
        <Register />
      </MemoryRouter>,
    );
  });

  it('відображає форму реєстрації та всі поля', () => {
    cy.contains('h1', 'Реєстрація на сайті').should('be.visible');
    cy.get('#email').should('be.visible');
    cy.get('#login').should('be.visible');
    cy.get('#password').should('be.visible');
    cy.get('#password2').should('be.visible');
    cy.get('canvas').should('be.visible');
    cy.get('input[type="checkbox"]').should('not.be.checked');
    cy.contains('button', 'Зареєструватися').should('be.visible');
    cy.contains('a', 'Я вже зареєстрований, впустіть!').should('have.attr', 'href', '/login');
  });

  it('дозволяє заповнювати поля та відмічати згоду', () => {
    cy.get('#email').type('fan@matchpoint.ua').should('have.value', 'fan@matchpoint.ua');
    cy.get('#login').type('FootballFan').should('have.value', 'FootballFan');
    cy.get('#password').type('pass1234').should('have.value', 'pass1234');
    cy.get('#password2').type('pass1234').should('have.value', 'pass1234');
    cy.get('input[type="checkbox"]').check().should('be.checked');
    cy.get('button[aria-label="Оновити картинку"]').click();
  });

  it('показує повідомлення про помилки при порожній відправці', () => {
    cy.contains('button', 'Зареєструватися').click();
    cy.contains('Вкажіть коректний e-mail').should('be.visible');
    cy.contains('Логін має містити щонайменше 3 символи').should('be.visible');
    cy.contains('Пароль має містити щонайменше 6 символів').should('be.visible');
    cy.contains('Паролі не співпадають').should('be.visible');
    cy.contains('Символи введено неправильно').should('be.visible');
    cy.contains('Потрібно підтвердити угоду про конфіденційність').should('be.visible');
  });
});
