import { MODULE_ID } from './table-ids.js'
import { resetTokenNames } from './namer.js'
import { applyRandomName, createBasicNpc, createRandomNpc } from './npc.js'
import { applyTraits } from './traits.js'
import { registerStatusEffects } from './status-effects.js'
import {
  laneFor,
  pickWeighted,
  registerBystanders,
  rollRange,
  startBystanderRunner
} from './bystanders.js'

Hooks.once('init', () => {
  game.modules.get(MODULE_ID).api = {
    applyRandomName,
    resetTokenNames,
    applyTraits,
    createBasicNpc,
    createRandomNpc,
    bystanders: { laneFor, pickWeighted, rollRange }
  }
  registerBystanders()
})

Hooks.once('setup', registerStatusEffects)

Hooks.once('ready', startBystanderRunner)
