import { traitTableIds } from './table-ids.js'
import { tableUuid } from './namer.js'


export const NOTES_FIELD = {
  CoC7: { path: 'system.biography.personalDescription.value', html: true },
  'blades-in-the-dark': { path: 'system.notes', html: false },
  blades68: { path: 'system.notes', html: false },
  mosh: { path: 'system.description', html: true },
  deltagreen: { path: 'system.notes', html: true }
}

/**
 * Prepend traits to the system's notes field on an actor or plain actor data.
 * @param {object} field entry from NOTES_FIELD
 * @param {object} source Actor or actor data object
 * @param {string} traits
 * @returns {string} new field value
 */
export function withTraits (field, source, traits) {
  const old = foundry.utils.getProperty(source, field.path) ?? ''
  if (field.html) return `<p>${traits}</p>${old}`
  return old ? `${traits} ${old}` : traits
}


/**
 * Draw one result from each trait table.
 * @param {{wealth?: 'rich'|'poor'}} [options] look/style set; random when unset
 * @returns {Promise<string|null>}
 */
export async function drawTraits ({ wealth } = {}) {
  const tableIds = traitTableIds(wealth)
  const tables = await Promise.all(tableIds.map(id => fromUuid(tableUuid(id))))
  if (tables.some(table => !table)) {
    ui.notifications.error('Compendium table not found!')
    return null
  }
  const traits = []
  const labeled = []
  for (const table of tables) {
    const draw = await table.draw({ displayChat: false })
    if (!draw.results.length) return null
    const result = draw.results[0].name
    if (table.name.startsWith('Personality trait')) traits.push(result)
    else labeled.push(`${table.name.replace(/\s*\(.*\)$/, '')}: ${result}`)
  }
  return [traits.join(', '), ...labeled].filter(Boolean).join('. ') + '.'
}


/**
 * Add traits to the actors of the selected tokens. Each token rolls its own
 * rich/poor set unless wealth is given.
 * @param {{wealth?: 'rich'|'poor'}} [options]
 */
export async function applyTraits ({ wealth } = {}) {
  const field = NOTES_FIELD[game.system.id]
  if (!field) {
    ui.notifications.warn(`Traits are not supported for system: ${game.system.id}`)
    return
  }
  const tokens = canvas.tokens.controlled
  if (!tokens.length) {
    ui.notifications.warn('No tokens were selected')
    return
  }
  const updates = []
  for (const token of tokens) {
    const traits = await drawTraits({ wealth })
    if (!traits) continue
    const value = withTraits(field, token.actor, traits)
    updates.push(token.actor.update({ [field.path]: value }))
  }
  await Promise.all(updates)
  if (updates.length) {
    ui.notifications.info(`Updated ${updates.length} actor traits.`)
  }
}
