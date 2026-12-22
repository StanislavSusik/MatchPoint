import { Footer } from './Footer';

describe('Footer component', () => {
  it('відображає копірайт MatchPoint', () => {
    cy.mount(<Footer />);
    cy.get('footer').should('be.visible').and('contain.text', '© MatchPoint');
  });
});
