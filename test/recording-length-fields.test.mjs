// `node --test test/` — the Max length list on the audio and video widgets. Picking a length
// picks the quality, so each option says what it records and how big the file can get.
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { recordingLengthOptions, maxDurationAttribute } from '../recording-length-fields.js'

const options = (html) => [...html.matchAll(/<option value="([^"]*)"[^>]*>([^<]*)<\/option>/g)].map(m => [m[1], m[2]])

test('audio lengths: each option shows its bitrate, sound range and largest file', () => {
  assert.deepEqual(options(recordingLengthOptions('audio', '')), [
    ['', 'Default: 5 minutes, or 60 with background'],
    ['300', '5 minutes: 64 kbps (48 kHz), up to 2.4 MB'],
    ['900', '15 minutes: 32 kbps (48 kHz), up to 3.6 MB'],
    ['1800', '30 minutes: 24 kbps (24 kHz), up to 5.4 MB'],
    ['3600', '60 minutes: 16 kbps (16 kHz), up to 7.2 MB'],
  ])
})

test('video lengths: each option shows its resolution, bitrate and largest file', () => {
  assert.deepEqual(options(recordingLengthOptions('video', '')), [
    ['', 'Default: 5 minutes'],
    ['300', '5 minutes: 720p, 1.5 Mbps, up to ~57 MB'],
    ['900', '15 minutes: 720p, 1 Mbps, up to ~116 MB'],
    ['1800', '30 minutes: 480p, 600 kbps, up to ~142 MB'],
    ['3600', '60 minutes: 360p, 350 kbps, up to ~172 MB'],
  ])
})

test('the saved length is selected again when the widget opens', () => {
  assert.match(recordingLengthOptions('audio', '1800'), /<option value="1800" selected>/)
  assert.match(recordingLengthOptions('audio', 1800), /<option value="1800" selected>/)
  assert.doesNotMatch(recordingLengthOptions('audio', '1800'), /<option value="300" selected>/)
})

test('max-duration is written only for a chosen length', () => {
  assert.equal(maxDurationAttribute('900'), 'max-duration="900"')
  for (const none of ['', undefined, null, 'undefined']) assert.equal(maxDurationAttribute(none), '', String(none))
})

const source = (file) => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8')

test('the audio widget offers the max length list and the background checkbox', () => {
  const widget = source('widget/tangy-audio-recording-widget.js')
  assert.match(widget, /recordingLengthOptions\('audio'/)
  assert.match(widget, /maxDurationAttribute\(config\.maxDuration\)/)
  assert.match(widget, /<tangy-checkbox name="background"/)
  assert.match(widget, /config\.background \? 'background'/)
})

test('the video widget offers the max length list and no longer writes its own width and height', () => {
  const widget = source('widget/tangy-video-capture-widget.js')
  assert.match(widget, /recordingLengthOptions\('video'/)
  assert.match(widget, /maxDurationAttribute\(config\.maxDuration\)/)
  assert.doesNotMatch(widget, /video-width="\$\{config\.videoWidth\}"/)
})
