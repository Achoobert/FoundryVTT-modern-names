import { TABLE_IDS } from './table-ids.js'
import { applyRandomName as renameSelected, drawFullName } from './namer.js'
import { NOTES_FIELD, drawTraits, withTraits } from './traits.js'
import CoC7 from './npc-templates/CoC7.json'
import mosh from './npc-templates/mosh.json'
import deltagreen from './npc-templates/deltagreen.json'
import blades68 from './npc-templates/blades68.json'

export const NPC_TEMPLATES = { CoC7, mosh, deltagreen, blades68 }
export const NPC_FOLDER_NAME = 'Random Basic NPC'
const FOLDER_COLOR = '#75844c'

function randomItem (list) {
  return list[Math.floor(Math.random() * list.length)]
}

export async function ensureNpcFolder () {
  const existing = game.folders.find(f => f.type === 'Actor' && f.name === NPC_FOLDER_NAME)
  if (existing) return existing
  return Folder.implementation.create({ name: NPC_FOLDER_NAME, type: 'Actor', color: FOLDER_COLOR })
}

async function placeToken (actor) {
  if (!canvas?.scene) return null
  const center = canvas.stage.pivot
  const point = canvas.grid.getSnappedPoint(
    { x: center.x, y: center.y },
    { mode: CONST.GRID_SNAPPING_MODES.TOP_LEFT_VERTEX }
  )
  const tokenDoc = await actor.getTokenDocument({ x: point.x, y: point.y })
  const [token] = await canvas.scene.createEmbeddedDocuments('Token', [tokenDoc.toObject()])
  return token ?? null
}

/**
 * Create a linked NPC actor from this system's basic template, with a rolled
 * name and trait description, in the "Random Basic NPC" folder. Also drops a
 * token at the center of the current view.
 * @param {{culture: string, gender: 'male'|'female', wealth?: 'rich'|'poor', placeOnScene?: boolean, render?: boolean}} options
 * @returns {Promise<Actor|null>}
 */
export async function createBasicNpc ({ culture, gender, wealth, placeOnScene = true, render = true }) {
  const template = NPC_TEMPLATES[game.system.id]
  if (!template) {
    ui.notifications.warn(`Random NPC is not supported for system: ${game.system.id}`)
    return null
  }
  const name = await drawFullName(culture, gender)
  if (!name) return null
  const traits = await drawTraits({ wealth })
  if (!traits) return null

  const folder = await ensureNpcFolder()
  const data = foundry.utils.deepClone(template)
  data.name = name
  data.folder = folder.id
  data.prototypeToken = { ...data.prototypeToken, name, actorLink: true }
  const field = NOTES_FIELD[game.system.id]
  if (field) foundry.utils.setProperty(data, field.path, withTraits(field, data, traits))

  const actor = await Actor.implementation.create(data)
  if (!actor) return null
  if (placeOnScene) await placeToken(actor)
  if (render) actor.sheet?.render(true)
  ui.notifications.info(`Created NPC ${name}.`)
  return actor
}

/**
 * Random culture (even odds), random gender, all trait tables (rich or poor
 * look/style at random unless options.wealth is set).
 * @param {object} [options] passed to createBasicNpc
 */
export async function createRandomNpc (options = {}) {
  const culture = randomItem(Object.keys(TABLE_IDS))
  const gender = randomItem(['male', 'female'])
  return createBasicNpc({ ...options, culture, gender })
}

/**
 * Macro entry point. Actor target with no token selected creates a new NPC;
 * everything else renames the selected tokens as before.
 * @param {string} culture
 * @param {'male'|'female'} gender
 * @param {'token'|'actor'} target
 */
export async function applyRandomName (culture, gender, target) {
  if (target === 'actor' && !canvas?.tokens?.controlled?.length) {
    return createBasicNpc({ culture, gender })
  }
  return renameSelected(culture, gender, target)
}
