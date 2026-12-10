import { MemoryRouter } from 'react-router-dom';
import { Home } from './Home';

const mockRssItems = [
  {
    guid: '1',
    title: 'Динамо Київ здобуло впевнену перемогу в матчі УПЛ',
    description:
      '<p>Київське Динамо обіграло суперника у центральному турі чемпіонату України.</p>',
    pubDate: '2026-12-10 12:00:00',
    link: 'https://sport.ua/news/1',
  },
  {
    guid: '2',
    title: 'Шахтар готується до вирішального поєдинку Ліги чемпіонів',
    description: 'Донецький клуб провів відкрите тренування перед грою ЛЧ.',
    pubDate: '2026-12-10 11:30:00',
    link: 'https://sport.ua/news/2',
  },
  {
    guid: '3',
    title: 'Арсенал та Ліверпуль очолюють турнірну таблицю АПЛ',
    description: 'Огляд ключових матчів англійської Прем’єр-ліги.',
    pubDate: '2026-12-10 11:00:00',
    link: 'https://sport.ua/news/3',
  },
  {
    guid: '4',
    title: 'Реал Мадрид та Барселона зіграють у фіналі Суперкубка Іспанії',
    description: 'Анонс Ель Класіко в рамках іспанського турніру.',
    pubDate: '2026-12-10 10:30:00',
    link: 'https://sport.ua/news/4',
  },
  {
    guid: '5',
    title: 'Збірна України з футзалу розпочала підготовку до відбору',
    description: 'Тренерський штаб оголосив список викликаних гравців.',
    pubDate: '2026-12-10 10:00:00',
    link: 'https://sport.ua/news/5',
  },
  {
    guid: '6',
    title: 'Полісся та Кривбас зіграли внічию у Житомирі',
    description: 'Бойовий матч команд верхньої частини таблиці УПЛ.',
    pubDate: '2026-12-10 09:30:00',
    link: 'https://sport.ua/news/6',
  },
  {
    guid: '7',
    title: 'Карпати Львів підсилили склад перед весняною частиною сезону',
    description: 'Львівський клуб представив новачків команди.',
    pubDate: '2026-12-10 09:00:00',
    link: 'https://sport.ua/news/7',
  },
];

describe('Home page', () => {
  beforeEach(() => {
    cy.intercept('GET', '**/api.rss2json.com/**', {
      statusCode: 200,
      body: {
        status: 'ok',
        items: mockRssItems,
      },
    }).as('getFutsalRss');

    cy.mount(
      <MemoryRouter>
        <Home />
      </MemoryRouter>,
    );
  });

  it('відображає основні секції головної сторінки, меню категорій та блок відео', () => {
    cy.contains('h2', 'Прогнози').should('be.visible');
    cy.contains('h2', 'Головне за добу').should('be.visible');
    cy.contains('Інше, Чтиво').should('be.visible');
    cy.contains('h2', 'Актуальні сюжети').should('be.visible');
    cy.contains('h2', 'Відео').should('be.visible');
    cy.get('a[aria-label="Дивитися відео"]').should('have.attr', 'href', '/media');
  });

  it('перемикає категорії новин у боковому меню та актуальних сюжетах', () => {
    cy.contains('a', 'Англія').click();
    cy.contains('a', 'Англія').should('have.attr', 'aria-current', 'true');

    cy.contains('a', 'Футзал').click();
    cy.contains('a', 'Футзал').should('have.attr', 'aria-current', 'true');

    cy.contains('a', 'Ліга чемпіонів та єврокубки').click();
    cy.contains('a', 'Ліга чемпіонів').should('have.attr', 'aria-current', 'true');
  });

  it('фільтрує стрічку при кліку на емблему футбольного клубу', () => {
    cy.get('a[title="Новини: Динамо К."]').click();
    cy.get('h1').should('be.visible');

    cy.get('a[title="Новини: Шахтар Д."]').click();
    cy.get('h1').should('be.visible');
  });
});
