/* global Hooks */
import registerApi from './quench/batches/api.js'
import registerCompendiums from './quench/batches/compendiums.js'
import registerRolls from './quench/batches/rolls.js'
import registerStatusEffects from './quench/batches/status-effects.js'
import registerBystanders from './quench/batches/bystanders.js'
import registerNpc from './quench/batches/npc.js'

const BATCH_REGISTRARS = [
  registerApi,
  registerCompendiums,
  registerRolls,
  registerStatusEffects,
  registerBystanders,
  registerNpc
]

// Mocha's 2s default is too tight for tests that create documents or fetch
// assets in a headless, software-rendered browser. Quench binds `this` to the
// batch's root suite, so set a default there; a test's own this.timeout() still
// overrides it.
const DEFAULT_TEST_TIMEOUT_MS = 10000

Hooks.on('quenchReady', (quench) => {
  const withDefaultTimeout = {
    registerBatch (key, fn, options) {
      return quench.registerBatch(
        key,
        function (context) {
          this.timeout(DEFAULT_TEST_TIMEOUT_MS)
          return fn.call(this, context)
        },
        options
      )
    }
  }
  for (const register of BATCH_REGISTRARS) {
    register(withDefaultTimeout)
  }
})
