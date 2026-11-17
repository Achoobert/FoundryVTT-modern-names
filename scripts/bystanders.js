import { MODULE_ID, TABLE_IDS } from './table-ids.js'
import { drawFullName } from './namer.js'

export const BYSTANDERS_TYPE = `${MODULE_ID}.bystanders`

const timers = new Map()

function rangeField (label, { min, initial, integer = false }) {
  const fields = foundry.data.fields
  return new fields.SchemaField(
    {
      min: new fields.NumberField({ required: true, integer, min, initial: initial[0], label: `${label} (min)` }),
      max: new fields.NumberField({ required: true, integer, min, initial: initial[1], label: `${label} (max)` })
    },
    {
      validate: value => value.min <= value.max,
      validationError: `${label}: min must not be more than max`
    }
  )
}

class BystandersRegionBehaviorType extends foundry.data.regionBehaviors.RegionBehaviorType {
  static defineSchema () {
    const fields = foundry.data.fields
    return {
      actors: new fields.ArrayField(
        new fields.SchemaField({
          uuid: new fields.DocumentUUIDField({ type: 'Actor' }),
          weight: new fields.NumberField({ required: true, min: 0, initial: 1 })
        }),
        { initial: [{ uuid: null, weight: 1 }] }
      ),
      interval: rangeField('Spawn Interval (seconds)', { min: 0.5, initial: [2, 6] }),
      maxActive: rangeField('Max Walkers', { min: 1, initial: [4, 8], integer: true }),
      speed: rangeField('Speed (grid squares per second)', { min: 0.1, initial: [0.8, 1.5] }),
      randomizeNames: new fields.BooleanField({
        initial: true,
        label: 'Random Names',
        hint: 'Give each bystander a random modern name.'
      }),
      bothDirections: new fields.BooleanField({
        initial: true,
        label: 'Both Directions',
        hint: 'Spawn at either short edge. Off: always walk left to right, or top to bottom.'
      })
    }
  }

  /** Behaviors saved before actor lists and ranges existed. */
  static migrateData (source) {
    if (typeof source.actor === 'string' && !source.actors) {
      source.actors = [{ uuid: source.actor, weight: 1 }]
    }
    for (const key of ['interval', 'maxActive', 'speed']) {
      if (typeof source[key] === 'number') source[key] = { min: source[key], max: source[key] }
    }
    return super.migrateData(source)
  }
}

class BystandersConfig extends foundry.applications.sheets.RegionBehaviorConfig {
  static DEFAULT_OPTIONS = {
    form: { submitOnChange: true, closeOnSubmit: false },
    actions: {
      addActor: BystandersConfig.#onAddActor,
      removeActor: BystandersConfig.#onRemoveActor
    }
  }

  /** The actor list is drawn in `_onRender`; the generic form can't edit an array of rows. */
  _getFields () {
    const actorsField = this.document.system.schema.fields.actors
    return super._getFields().map(set => ({
      ...set,
      fields: set.fields?.filter(entry => entry.field !== actorsField)
    }))
  }

  async _onRender (context, options) {
    await super._onRender(context, options)
    const { uuid, weight } = this.document.system.schema.fields.actors.element.fields
    const rows = this.document._source.system.actors

    const fieldset = document.createElement('fieldset')
    const legend = document.createElement('legend')
    legend.textContent = 'Actors'
    const hint = document.createElement('p')
    hint.className = 'hint'
    hint.textContent =
      'Drop actors here. Weight is relative: civilian 99 + police 1 means 1% police. Turn on "Randomize Wildcard Images" in an actor\'s prototype token for variety.'
    fieldset.append(legend, hint)

    rows.forEach((row, i) => {
      const line = document.createElement('div')
      line.className = 'form-group'
      line.style.gap = '0.5rem'
      const uuidInput = uuid.toInput({ name: `system.actors.${i}.uuid`, value: row.uuid })
      uuidInput.style.flex = '3'
      const weightInput = weight.toInput({ name: `system.actors.${i}.weight`, value: row.weight })
      weightInput.style.flex = '1'
      weightInput.title = 'Weight'
      const remove = document.createElement('button')
      remove.type = 'button'
      remove.dataset.action = 'removeActor'
      remove.dataset.index = String(i)
      remove.className = 'icon fa-solid fa-trash'
      remove.style.flex = '0 0 2rem'
      remove.dataset.tooltip = 'Remove'
      line.append(uuidInput, weightInput, remove)
      fieldset.append(line)
    })

    const add = document.createElement('button')
    add.type = 'button'
    add.dataset.action = 'addActor'
    add.innerHTML = '<i class="fa-solid fa-plus"></i> Add Actor'
    fieldset.append(add)

    const fieldsets = this.element.querySelectorAll('.standard-form fieldset')
    fieldsets[fieldsets.length - 1].before(fieldset)
  }

  static async #onAddActor () {
    const actors = [...this.document._source.system.actors, { uuid: null, weight: 1 }]
    await this.document.update({ 'system.actors': actors })
  }

  static async #onRemoveActor (event, target) {
    const index = Number(target.dataset.index)
    const actors = this.document._source.system.actors.filter((_, i) => i !== index)
    await this.document.update({ 'system.actors': actors })
  }
}

export function registerBystanders () {
  CONFIG.RegionBehavior.dataModels[BYSTANDERS_TYPE] = BystandersRegionBehaviorType
  CONFIG.RegionBehavior.typeIcons[BYSTANDERS_TYPE] = 'fa-solid fa-person-walking'
  foundry.applications.apps.DocumentSheetConfig.registerSheet(
    foundry.documents.RegionBehavior,
    MODULE_ID,
    BystandersConfig,
    { types: [BYSTANDERS_TYPE], makeDefault: true, label: 'Sidewalk Bystanders' }
  )
}

/**
 * Random number inside a {min, max} range.
 * @param {{min: number, max: number}} range
 * @param {boolean} [integer] round to a whole number, both ends included
 * @param {() => number} [random]
 */
export function rollRange ({ min, max }, integer = false, random = Math.random) {
  const lo = Math.min(min, max)
  const hi = Math.max(min, max)
  if (integer) return lo + Math.floor(random() * (hi - lo + 1))
  return lo + random() * (hi - lo)
}

/**
 * Weighted pick from actor rows. Rows with no actor or weight 0 are skipped.
 * @param {{uuid: string|null, weight: number}[]} rows
 * @param {() => number} [random]
 * @returns {string|null} the picked actor UUID
 */
export function pickWeighted (rows, random = Math.random) {
  const usable = rows.filter(row => row.uuid && row.weight > 0)
  const total = usable.reduce((sum, row) => sum + row.weight, 0)
  let roll = random() * total
  for (const row of usable) {
    roll -= row.weight
    if (roll < 0) return row.uuid
  }
  return usable.at(-1)?.uuid ?? null
}

/**
 * Pick a walking lane along the long axis of a region.
 * Points are token top-left positions, so a token of the given size stays inside the bounds.
 * @param {{x: number, y: number, width: number, height: number}} bounds
 * @param {number} tokenWidth  in pixels
 * @param {number} tokenHeight in pixels
 * @param {boolean} fromStart  true: start at the left/top edge
 * @param {() => number} [random]
 * @returns {{start: {x: number, y: number}, end: {x: number, y: number}}}
 */
export function laneFor (bounds, tokenWidth, tokenHeight, fromStart, random = Math.random) {
  const horizontal = bounds.width >= bounds.height
  if (horizontal) {
    const y = bounds.y + random() * Math.max(0, bounds.height - tokenHeight)
    const left = { x: bounds.x, y }
    const right = { x: bounds.x + Math.max(0, bounds.width - tokenWidth), y }
    return fromStart ? { start: left, end: right } : { start: right, end: left }
  }
  const x = bounds.x + random() * Math.max(0, bounds.width - tokenWidth)
  const top = { x, y: bounds.y }
  const bottom = { x, y: bounds.y + Math.max(0, bounds.height - tokenHeight) }
  return fromStart ? { start: top, end: bottom } : { start: bottom, end: top }
}

function isBystander (token, behaviorId) {
  const flag = token.getFlag(MODULE_ID, 'bystander')
  return behaviorId ? flag === behaviorId : Boolean(flag)
}

async function randomName () {
  const cultures = Object.keys(TABLE_IDS)
  const culture = cultures[Math.floor(Math.random() * cultures.length)]
  const gender = Math.random() < 0.5 ? 'male' : 'female'
  return drawFullName(culture, gender)
}

async function spawn (behavior) {
  const system = behavior.system
  const region = behavior.parent
  const scene = region.parent
  const uuid = pickWeighted(system.actors)
  const actor = uuid ? await fromUuid(uuid) : null
  if (!actor) return

  const gridSize = scene.grid.size
  const proto = actor.prototypeToken
  const tokenWidth = proto.width * gridSize
  const tokenHeight = proto.height * gridSize
  const fromStart = system.bothDirections ? Math.random() < 0.5 : true
  const { start, end } = laneFor(region.object?.bounds ?? region.bounds, tokenWidth, tokenHeight, fromStart)

  const tokenDoc = await actor.getTokenDocument({ x: start.x, y: start.y, hidden: false })
  const data = tokenDoc.toObject()
  if (system.randomizeNames) {
    const name = await randomName()
    if (name) data.name = name
  }
  foundry.utils.setProperty(data, `flags.${MODULE_ID}.bystander`, behavior.id)

  const [token] = await scene.createEmbeddedDocuments('Token', [data])
  if (!token) return

  const distance = Math.hypot(end.x - start.x, end.y - start.y)
  const duration = (distance / (rollRange(system.speed) * gridSize)) * 1000
  await token.move([{ x: end.x, y: end.y }], {
    autoRotate: true,
    constrainOptions: { ignoreWalls: true },
    animation: { duration }
  })
  await (token.object?.movementAnimationPromise ??
    new Promise(resolve => setTimeout(resolve, duration)))
  if (scene.tokens.has(token.id)) await token.delete()
}

function tick (behavior) {
  if (game.paused) return
  const scene = behavior.parent?.parent
  if (!scene) return
  const active = scene.tokens.filter(token => isBystander(token, behavior.id)).length
  if (active >= rollRange(behavior.system.maxActive, true)) return
  spawn(behavior).catch(err => console.error(`${MODULE_ID} | bystander spawn failed`, err))
}

/** Each wait is rolled fresh from the interval range, so spawns don't tick like a clock. */
function schedule (behavior) {
  const ms = rollRange(behavior.system.interval) * 1000
  timers.set(
    behavior.id,
    setTimeout(() => {
      tick(behavior)
      if (timers.has(behavior.id)) schedule(behavior)
    }, ms)
  )
}

function stopAll () {
  for (const id of timers.values()) clearTimeout(id)
  timers.clear()
}

function refresh () {
  stopAll()
  const scene = canvas.scene
  if (!scene || !game.users.activeGM?.isSelf) return
  for (const region of scene.regions) {
    for (const behavior of region.behaviors) {
      if (behavior.type !== BYSTANDERS_TYPE || behavior.disabled) continue
      schedule(behavior)
    }
  }
}

async function onCanvasReady () {
  const scene = canvas.scene
  if (scene && game.users.activeGM?.isSelf) {
    const leftovers = scene.tokens.filter(token => isBystander(token)).map(token => token.id)
    if (leftovers.length) await scene.deleteEmbeddedDocuments('Token', leftovers)
  }
  refresh()
}

function onBehaviorChange (behavior) {
  if (behavior.type === BYSTANDERS_TYPE) refresh()
}

export function startBystanderRunner () {
  Hooks.on('canvasReady', onCanvasReady)
  Hooks.on('canvasTearDown', stopAll)
  Hooks.on('createRegionBehavior', onBehaviorChange)
  Hooks.on('updateRegionBehavior', onBehaviorChange)
  Hooks.on('deleteRegionBehavior', onBehaviorChange)
  Hooks.on('deleteRegion', refresh)
  if (canvas.ready) onCanvasReady()
}
