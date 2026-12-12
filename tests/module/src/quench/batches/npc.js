import {
  MODULE_ID,
  PACK_MACROS,
  PACK_ROLL_TABLES,
  TRAITS_MACROS,
  WEALTH_TABLES,
  getTableDoc
} from '../helpers.js'

const NOTES_PATH = {
  CoC7: 'system.biography.personalDescription.value',
  mosh: 'system.description',
  deltagreen: 'system.notes',
  blades68: 'system.notes'
}
const SUPPORTED_SYSTEMS = Object.keys(NOTES_PATH)
const FOLDER_NAME = 'Random Basic NPC'
const RANDOM_NPC_MACRO = 'rNdNpcMacro4Hw9T'

async function tableNames (name) {
  const table = await getTableDoc(PACK_ROLL_TABLES, WEALTH_TABLES[name])
  return new Set(table.results.map(r => r.name))
}

function traitValue (notes, label) {
  return notes.match(new RegExp(`${label}: ([^.<]+)\\.`))?.[1]
}

async function cleanup (actor) {
  if (!actor) return
  const tokens = canvas?.scene?.tokens.filter(t => t.actorId === actor.id) ?? []
  if (tokens.length) {
    await canvas.scene.deleteEmbeddedDocuments('Token', tokens.map(t => t.id))
  }
  await actor.sheet?.close()
  await actor.delete()
}

export default function register (quench) {
  quench.registerBatch(
    'modern-names.npc',
    (context) => {
      const { describe, it, assert, before } = context

      describe('Random basic NPC', function () {
        let api

        before(function () {
          api = game.modules.get(MODULE_ID).api
          if (!SUPPORTED_SYSTEMS.includes(game.system.id)) this.skip()
        })

        it('exposes createBasicNpc and createRandomNpc', function () {
          assert.isFunction(api.createBasicNpc)
          assert.isFunction(api.createRandomNpc)
        })

        it('Random NPC macro is in the compendium', async function () {
          const macro = await game.packs.get(PACK_MACROS).getDocument(RANDOM_NPC_MACRO)
          assert.ok(macro)
          assert.include(macro.command, 'createRandomNpc')
          const res = await fetch(macro.img)
          assert.isTrue(res.ok, `${macro.img} should load (got ${res.status})`)
        })

        it('creates a linked, named actor with traits in the NPC folder', async function () {
          const actor = await api.createRandomNpc({ render: false })
          try {
            assert.ok(actor, 'actor created')
            assert.notEqual(actor.name, 'Basic NPC')
            assert.match(actor.name, /\S+ \S+/)
            assert.isTrue(actor.prototypeToken.actorLink)
            assert.equal(actor.prototypeToken.name, actor.name)
            assert.equal(actor.folder?.name, FOLDER_NAME)
            assert.equal(actor.folder?.type, 'Actor')
            const notes = foundry.utils.getProperty(actor, NOTES_PATH[game.system.id]) ?? ''
            assert.match(notes, /Look: .+/, 'traits written to description')
            if (canvas?.scene) {
              const token = canvas.scene.tokens.find(t => t.actorId === actor.id)
              assert.ok(token, 'token placed on scene')
              assert.isTrue(token.actorLink)
            }
          } finally {
            await cleanup(actor)
          }
        })

        for (const [wealth, label] of [['rich', 'Rich'], ['poor', 'Poor']]) {
          it(`wealth: ${wealth} draws look and style from the ${label} tables`, async function () {
            const actor = await api.createRandomNpc({ wealth, render: false, placeOnScene: false })
            try {
              const notes = foundry.utils.getProperty(actor, NOTES_PATH[game.system.id]) ?? ''
              const look = traitValue(notes, 'Look')
              const style = traitValue(notes, 'Style')
              assert.isTrue((await tableNames(`Look (${label})`)).has(look), `Look "${look}" from Look (${label})`)
              assert.isTrue((await tableNames(`Style (${label})`)).has(style), `Style "${style}" from Style (${label})`)
            } finally {
              await cleanup(actor)
            }
          })

          it(`Random Traits (${label}) macro is in the compendium`, async function () {
            const macro = await game.packs.get(PACK_MACROS).getDocument(TRAITS_MACROS[wealth])
            assert.ok(macro)
            assert.equal(macro.name, `Random Traits (${label})`)
            assert.include(macro.command, `applyTraits({ wealth: "${wealth}" })`)
            const res = await fetch(macro.img)
            assert.isTrue(res.ok, `${macro.img} should load (got ${res.status})`)
          })
        }

        it('reuses the NPC folder', async function () {
          const a = await api.createBasicNpc({ culture: 'american', gender: 'female', render: false, placeOnScene: false })
          const b = await api.createBasicNpc({ culture: 'japanese', gender: 'male', render: false, placeOnScene: false })
          try {
            assert.equal(a.folder.id, b.folder.id)
            assert.lengthOf(game.folders.filter(f => f.type === 'Actor' && f.name === FOLDER_NAME), 1)
          } finally {
            await cleanup(a)
            await cleanup(b)
          }
        })

        it('actor namer with nothing selected creates an NPC', async function () {
          canvas?.tokens?.releaseAll()
          const before = new Set(game.actors.map(a => a.id))
          await api.applyRandomName('american', 'male', 'actor')
          const created = game.actors.filter(a => !before.has(a.id))
          try {
            assert.lengthOf(created, 1)
            assert.equal(created[0].folder?.name, FOLDER_NAME)
          } finally {
            for (const actor of created) await cleanup(actor)
          }
        })
      })
    },
    { displayName: 'Random NPC' }
  )
}
