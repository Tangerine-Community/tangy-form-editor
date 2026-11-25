// `node --test test/` — the Photo size list on the Photo Capture widget.
// Presets come from tangy-photo-capture: small 640 px, medium 1280 px, high 1920 px (longest side).
// A form made before presets carries max-size-in-kb (really the longest side in px) and keeps it
// until a size is chosen.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { photoSizeOptions, photoSizeAttributes } from '../photo-size-fields.js'

const options = (html) => [...html.matchAll(/<option value="([^"]*)"([^>]*)>([^<]*)<\/option>/g)].map(m => [m[1], m[3], m[2].includes('selected')])

test('the list is Small, Medium, High with their pixel sizes', () => {
  assert.deepEqual(options(photoSizeOptions('small')), [
    ['small', 'Small (640 px)', true],
    ['medium', 'Medium (1280 px)', false],
    ['high', 'High (1920 px)', false],
  ])
})

test('the saved size is selected again', () => {
  assert.deepEqual(options(photoSizeOptions('high')).filter(o => o[2]).map(o => o[0]), ['high'])
})

test('a question with no size selects Small', () => {
  assert.deepEqual(options(photoSizeOptions('')).filter(o => o[2]).map(o => o[0]), ['small'])
})

test('an older question with max-size-in-kb offers to keep its current size, selected', () => {
  const list = options(photoSizeOptions('', '512'))
  assert.deepEqual(list[0], ['', 'Current: 512 px', true])
  assert.equal(list.filter(o => o[2]).length, 1)
})

test('a chosen size writes photo-size and drops the old max-size-in-kb', () => {
  assert.equal(photoSizeAttributes({ photoSize: 'high', maxSizeInKb: '512' }), 'photo-size="high"')
})

test('an older question with no size chosen keeps max-size-in-kb as it was', () => {
  assert.equal(photoSizeAttributes({ photoSize: '', maxSizeInKb: '512' }), 'max-size-in-kb="512"')
})

test('nothing set writes nothing (the element uses Small)', () => {
  for (const none of [{}, { photoSize: '', maxSizeInKb: '' }, { photoSize: 'undefined', maxSizeInKb: 'undefined' }]) {
    assert.equal(photoSizeAttributes(none), '', JSON.stringify(none))
  }
})
