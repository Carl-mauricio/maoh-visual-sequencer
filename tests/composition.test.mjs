import test from 'node:test'
import assert from 'node:assert/strict'
import { angle, clock, defaults, layout, selectionError, timing } from '../src/composition.ts'

for (const seconds of [5, 10, 15, 20, 25, 30, 45, 60, 27.4286]) {
  test('complete turns at the frame boundary for ' + seconds + ' seconds', () => {
    for (const speed of [1, 10, 11.75, 45]) {
      const t = timing(seconds, { ...defaults, rpm: speed })
      assert.equal(t.frames, Math.ceil(seconds * 30))
      assert.equal(t.turns, Math.max(1, Math.round((speed * t.duration) / 60)))
      for (const direction of [true, false]) {
        const end = angle(t.duration, t.rpm, direction)
        const last = angle((t.frames - 1) / 30, t.rpm, direction)
        assert.ok(Math.abs(Math.cos(end) - 1) < 1e-10)
        assert.ok(Math.abs(end - last - angle(1 / 30, t.rpm, direction)) < 1e-10)
        assert.equal(Math.sign(end), direction ? 1 : -1)
        assert.notEqual(Math.cos(last), 1)
      }
    }
  })
}
test('loop override is reversible, speed is never silently capped', () => {
  assert.equal(timing(25, defaults).rpm, 9.6)
  assert.equal(timing(25, { ...defaults, loop: false }).rpm, 10)
  assert.equal(timing(1, defaults).rpm, 60)
  assert.equal(timing(30, defaults).rpm, 10)
})
test('scale preserves shape and positions the pivot in image coordinates', () => {
  const box = layout(1200, 600, { ...defaults, pivotX: 25, pivotY: 0 })
  for (const [key, value] of Object.entries({
    width: 972,
    height: 486,
    left: 54,
    top: 432,
    cx: 297,
    cy: 432,
  })) {
    assert.ok(Math.abs(box[key] - value) < 1e-9)
  }
  const moved = layout(1200, 600, { ...defaults, pivotX: 25, pivotY: 0, x: 60 })
  assert.equal(moved.cx, 405)
})
test('source bounds and milliseconds', () => {
  assert.equal(clock(119.9999), '02:00.000')
  assert.equal(clock(63.001), '01:03.001')
  assert.equal(selectionError({ start: 33.177, duration: 12.123 }, 45.3), '')
  assert.ok(selectionError({ start: 33.178, duration: 12.123 }, 45.3))
  assert.ok(selectionError({ start: -1, duration: 1 }, 2))
  assert.ok(selectionError({ start: 0, duration: 0 }, 2))
})

test('formats preserve image proportions, scale, placement and off-center pivot', () => {
  for (const [format, height] of [['1:1', 1080], ['4:5', 1350], ['9:16', 1920]]) {
    const box = layout(1200, 600, { ...defaults, format, y: 40, pivotX: 25, pivotY: 75 })
    assert.ok(Math.abs(box.width - 972) < 1e-9)
    assert.ok(Math.abs(box.height - 486) < 1e-9)
    assert.ok(Math.abs(box.cx - 297) < 1e-9)
    assert.ok(Math.abs(box.cy - (height * 0.4 + 121.5)) < 1e-9)
  }
})
