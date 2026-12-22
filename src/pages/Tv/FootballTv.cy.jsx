import { FootballTv } from './FootballTv';

describe('FootballTv page', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/api.rss2json.com/**', {
      statusCode: 200,
      body: { status: 'ok', items: [] },
    });

    cy.intercept('GET', '**/site.api.espn.com/**', {
      statusCode: 200,
      body: {
        events: [
          {
            id: 'mock-ev-1',
            date: new Date().toISOString(),
            competitions: [
              {
                status: { type: { state: 'in' } },
                competitors: [
                  { homeAway: 'home', team: { shortDisplayName: 'Реал Мадрид' } },
                  { homeAway: 'away', team: { shortDisplayName: 'Барселона' } },
                ],
              },
            ],
          },
        ],
      },
    });

    cy.mount(<FootballTv />);
  });

  it('відображає список офіційних трансляторів та мітки безкоштовних ефірів', () => {
    cy.contains('h1', 'Футбол на ТБ та онлайн-трансляції').should('be.visible');
    cy.contains('h2', 'Де дивитися прямі трансляції').should('be.visible');
    cy.contains('ПРЯМИЙ ЕФІР').should('be.visible');

    cy.contains('MEGOGO Футбол').should('be.visible');
    cy.contains('Setanta Sports Україна').should('be.visible');
    cy.contains('УПЛ ТБ (Київстар ТБ)').should('be.visible');
    cy.contains('Суспільне Спорт').should('be.visible');
    cy.contains('FIFA+ Прямі ефіри').should('be.visible');
    cy.contains('UEFA.tv').should('be.visible');
    cy.contains('Безкоштовно').should('be.visible');
  });

  it('відображає телепрограму матчів на сьогодні', () => {
    cy.contains('h3', 'Сьогодні в телеефірі (автооновлення)').should('be.visible');
    cy.contains('Реал Мадрид — Барселона').should('be.visible');
    cy.contains('LIVE').should('be.visible');
  });

  it('перемикає відеоогляди у плеєрі при кліку на картку зі списку', () => {
    cy.contains('h2', 'Огляди матчів, які вже відбулися').should('be.visible');
    cy.get('iframe').should('have.attr', 'src').and('include', 'youtube.com/embed/S0Q4gqBUs7c');

    cy.contains('button', 'Видовищний поєдинок із великою кількістю голів та фінтів').click();
    cy.get('iframe').should('have.attr', 'src').and('include', 'youtube.com/embed/3XviR7esUvo');
    cy.contains('a', 'Відкрити відеоогляд на YouTube ↗').should(
      'have.attr',
      'href',
      'https://www.youtube.com/watch?v=3XviR7esUvo',
    );
  });
});
