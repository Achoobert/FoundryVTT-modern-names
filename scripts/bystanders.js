import { MODULE_ID, TABLE_IDS } from './table-ids.js'
import { drawFullName } from './namer.js'

export const BYSTANDERS_TYPE = `${MODULE_ID}.bystanders`

const timers = new Map()

class BystandersRegionBehaviorType extends foundry.data.regionBehaviors.RegionBehaviorType {
  static defineSchema () {
    const fields = foundry.data.fields
    return {
      actor: new fields.DocumentUUIDField({
        type: 'Actor',
        label: 'Actor',
        hint: 'Actor to spawn. Turn on "Randomize Wildcard Images" in its prototype token for variety.'
      }),
      interval: new fields.NumberField({
        required: true,
        min: 1,
        initial: 4,
        label: 'Spawn Interval (seconds)'
      }),
      maxActive: new fields.NumberField({
        required: true,
        integer: true,
        min: 1,
        initial: 6,
        label: 'Max Walkers',
        hint: 'Most bystanders walking in this region at once.'
      }),
      speed: new fields.NumberField({
        required: true,
        positive: true,
        initial: 1,
        label: 'Speed (grid squares per second)'
      }),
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
}

export function registerBystanders () {
  CONFIG.RegionBehavior.dataModels[BYSTANDERS_TYPE] = BystandersRegionBehaviorType
  CONFIG.RegionBehavior.typeIcons[BYSTANDERS_TYPE] = 'fa-solid fa-person-walking'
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
  const actor = system.actor ? await fromUuid(system.actor) : null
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
  const duration = (distance / (system.speed * gridSize)) * 1000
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
  if (active >= behavior.system.maxActive) return
  spawn(behavior).catch(err => console.error(`${MODULE_ID} | bystander spawn failed`, err))
}

function stopAll () {
  for (const id of timers.values()) clearInterval(id)
  timers.clear()
}

function refresh () {
  stopAll()
  const scene = canvas.scene
  if (!scene || !game.users.activeGM?.isSelf) return
  for (const region of scene.regions) {
    for (const behavior of region.behaviors) {
      if (behavior.type !== BYSTANDERS_TYPE || behavior.disabled) continue
      const ms = behavior.system.interval * 1000
      timers.set(behavior.id, setInterval(() => tick(behavior), ms))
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
