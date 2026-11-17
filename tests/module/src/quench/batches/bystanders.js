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
          const { laneFor } = game.modules.get('modern-names').api
          const bounds = { x: 100, y: 200, width: 1000, height: 200 }
          const { start, end } = laneFor(bounds, 100, 100, true, () => 0.5)
          assert.deepEqual(start, { x: 100, y: 250 })
          assert.deepEqual(end, { x: 1000, y: 250 })
          const back = laneFor(bounds, 100, 100, false, () => 0.5)
          assert.deepEqual(back.start, end)
          assert.deepEqual(back.end, start)
        })

        it('walks the long axis of a tall region', function () {
          const { laneFor } = game.modules.get('modern-names').api
          const bounds = { x: 0, y: 0, width: 200, height: 1000 }
          const { start, end } = laneFor(bounds, 100, 100, true, () => 1)
          assert.deepEqual(start, { x: 100, y: 0 })
          assert.deepEqual(end, { x: 100, y: 900 })
        })
      })
    },
    { displayName: 'Sidewalk Bystanders' }
  )
}
