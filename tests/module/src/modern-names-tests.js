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

Hooks.on('quenchReady', (quench) => {
  for (const register of BATCH_REGISTRARS) {
    register(quench)
  }
})
