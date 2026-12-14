// ***********************************************************
// This example support/e2e.js is processed and
// loaded automatically before your test files.
// ***********************************************************

import './commands.js'
import 'cypress-if'

// Foundry v14.371+ renamed the join select to name="userId"; older builds use "userid".
const USER_SELECT = 'select[name="userId"], select[name="userid"]'

Cypress.Commands.add('loginAsGM', () => {
  cy.log('Logging in as GM')

  cy.url().then((url) => {
    if (!url.includes('/join') && !url.includes('/game')) {
      cy.visit('/join')
    }
  })

  cy.get(USER_SELECT, { timeout: 120000 }).should('exist')
  cy.get('select[name="userId"] option, select[name="userid"] option').then((options) => {
    const opts = options.toArray()
    expect(opts.length, 'join page users').to.be.greaterThan(0)
    const gm =
      opts.find((o) => /gamemaster|\[gm\]/i.test(o.text)) ?? opts[opts.length > 1 ? 1 : 0]
    // Foundry disables a user already logged in elsewhere.
    expect(
      gm.disabled,
      `User "${gm.text}" is already logged in — close the browser tab holding that session before running Cypress`
    ).to.eq(false)
    cy.get(USER_SELECT).select(gm.value, { force: true })
  })

  cy.get('button[name="join"]', { timeout: 10000 }).should('be.visible').click({ force: true })

  // cypress hates redirects I guess?
  cy.visit('/game')

  cy.get('#interface, #ui-top, #sidebar', { timeout: 1200 }).should('exist')
  cy.closeTourOverlay()
  cy.turnOffWarningsIfTheyExist()

  cy.window({ timeout: 120000 }).should((win) => {
    expect(win.game, 'Foundry client after Join — is the world running?').to.exist
    expect(win.game.ready, 'game.ready').to.eq(true)
  })
})

Cypress.Commands.add('loginAsAdmin', () => {
  cy.log('Logging in as Admin, to access setup')

  cy.closeTourOverlay()

  cy.get(`[data-package-id="${Cypress.env('FOUNDRY_WORLD') || 'modern-names-test'}"]`, { timeout: 10000 })
    .should('exist')
    .click({ force: true })

  cy.get('button[name="join"]', { timeout: 10000 }).should('exist').click({ force: true })

  cy.loginAsGM()
})

Cypress.Commands.add('disableIntercepts', () => {
  cy.intercept({ resourceType: /xhr|fetch/ }, (req) => {
    req.continue()
  })
})

Cypress.Commands.add('waitForQuench', () => {
  cy.window({ timeout: 120000 }).should((win) => {
    expect(win.game?.ready, 'game.ready before Quench').to.eq(true)
  })
  cy.get('.quench-button, [data-tooltip="QUENCH.Title"]', { timeout: 120000 }).should('be.visible')
})
