import { MODULE_ID } from './table-ids.js'
import { applyRandomName, resetTokenNames } from './namer.js'
import { applyTraits } from './traits.js'
import { registerStatusEffects } from './status-effects.js'
import { laneFor, registerBystanders, startBystanderRunner } from './bystanders.js'

Hooks.once('init', () => {
  game.modules.get(MODULE_ID).api = {
    applyRandomName,
    resetTokenNames,
    applyTraits,
    laneFor
  }
  registerBystanders()
})

Hooks.once('setup', registerStatusEffects)

Hooks.once('ready', startBystanderRunner)
