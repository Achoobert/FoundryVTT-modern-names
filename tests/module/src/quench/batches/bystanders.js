/* global CONFIG, game */

const TYPE = 'modern-names.bystanders'

export default function register (quench) {
  quench.registerBatch(
    'modern-names.bystanders',
    (context) => {
      const { describe, it, assert } = context

      describe('modern-names sidewalk bystanders region behavior', function () {
        it('registers the region behavior type', function () {
          assert.isFunction(CONFIG.RegionBehavior.dataModels[TYPE])
          assert.isString(CONFIG.RegionBehavior.typeIcons[TYPE])
        })

        it('walks the long axis of a wide region', function () {
          const { laneFor } = game.modules.get('modern-names').api.bystanders
          const bounds = { x: 100, y: 200, width: 1000, height: 200 }
          const { start, end } = laneFor(bounds, 100, 100, true, () => 0.5)
          assert.deepEqual(start, { x: 100, y: 250 })
          assert.deepEqual(end, { x: 1000, y: 250 })
          const back = laneFor(bounds, 100, 100, false, () => 0.5)
          assert.deepEqual(back.start, end)
          assert.deepEqual(back.end, start)
        })

        it('walks the long axis of a tall region', function () {
          const { laneFor } = game.modules.get('modern-names').api.bystanders
          const bounds = { x: 0, y: 0, width: 200, height: 1000 }
          const { start, end } = laneFor(bounds, 100, 100, true, () => 1)
          assert.deepEqual(start, { x: 100, y: 0 })
          assert.deepEqual(end, { x: 100, y: 900 })
        })

        it('picks actors by relative weight and skips empty rows', function () {
          const { pickWeighted } = game.modules.get('modern-names').api.bystanders
          const rows = [
            { uuid: null, weight: 50 },
            { uuid: 'Actor.civilian', weight: 99 },
            { uuid: 'Actor.police', weight: 1 },
            { uuid: 'Actor.off', weight: 0 }
          ]
          assert.equal(pickWeighted(rows, () => 0), 'Actor.civilian')
          assert.equal(pickWeighted(rows, () => 0.985), 'Actor.civilian')
          assert.equal(pickWeighted(rows, () => 0.995), 'Actor.police')
          assert.isNull(pickWeighted([{ uuid: null, weight: 1 }], () => 0.5))
        })

        it('rolls numbers inside a min/max range', function () {
          const { rollRange } = game.modules.get('modern-names').api.bystanders
          assert.equal(rollRange({ min: 1, max: 3 }, false, () => 0.5), 2)
          assert.equal(rollRange({ min: 1, max: 3 }, true, () => 0), 1)
          assert.equal(rollRange({ min: 1, max: 3 }, true, () => 0.999), 3)
        })

        it('migrates single-value settings to ranges', function () {
          const model = CONFIG.RegionBehavior.dataModels[TYPE]
          const data = model.migrateData({ actor: 'Actor.abc', interval: 4, maxActive: 6, speed: 1 })
          assert.deepEqual(data.actors, [{ uuid: 'Actor.abc', weight: 1 }])
          assert.deepEqual(data.interval, { min: 4, max: 4 })
          assert.deepEqual(data.maxActive, { min: 6, max: 6 })
        })
      })
    },
    { displayName: 'Sidewalk Bystanders' }
  )
}
