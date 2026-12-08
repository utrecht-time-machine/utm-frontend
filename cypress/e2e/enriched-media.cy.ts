describe('Nearby enriched media', () => {
  it('shows nearby media on a location page and opens it in a lightbox', () => {
    cy.visit('/locaties/domtoren-0');

    cy.get('app-nearby-enriched-media .media-card')
      .should('have.length.greaterThan', 0)
      .first()
      .click();

    cy.get('app-enriched-media-lightbox').within(() => {
      cy.get('.lightbox-counter')
        .invoke('text')
        .should('match', /^\s*1 \/ \d+\s*$/);
      cy.get('app-enriched-media-slide:not([inert])').should('exist');
    });

    cy.get('body').type('{esc}');
    cy.get('app-enriched-media-lightbox').should('not.exist');
  });

  it('keeps focus inside the lightbox and returns it when closing', () => {
    cy.visit('/locaties/domtoren-0');

    cy.get('app-nearby-enriched-media .media-card').first().focus().type('{enter}');
    cy.focused().should('have.class', 'lightbox-close');
    cy.get('.lightbox-close').click();
    cy.get('app-enriched-media-lightbox').should('not.exist');
    cy.focused().should('have.class', 'media-card');
  });
});
