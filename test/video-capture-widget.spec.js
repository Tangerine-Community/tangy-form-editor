// The Video Capture edit card, driven through the real widget in a browser.
// The codec is too technical for form builders, so the card no longer shows it; a form that
// already sets one keeps it when the item is saved.
//
// LOCAL ONLY, same harness as option-layout-widgets.spec.js (tangy-form's karma, this repo as basePath).
import { assert } from 'chai'
import 'tangy-form/tangy-form.js'
import 'tangy-form/input/tangy-input.js'
import 'tangy-form/input/tangy-select.js'
import 'tangy-form/input/tangy-toggle.js'
import 'tangy-form/input/tangy-checkbox.js'
import '../tangy-widgets.js'
import '../widget/tangy-video-capture-widget.js'

const frames = (n = 2) => new Promise((resolve) => {
  const step = () => (--n <= 0 ? resolve() : requestAnimationFrame(step))
  requestAnimationFrame(step)
})

let stamped = []
const mount = (html) => {
  const host = document.createElement('div')
  host.innerHTML = html
  document.body.appendChild(host)
  stamped.push(host)
  return host.firstElementChild
}
const openEdit = async (el) => {
  el.shadowRoot.querySelector('#edit-button').click()
  await frames()
  return el.shadowRoot.querySelector('tangy-form-item')
}
const submit = async (formItem) => {
  const widget = formItem.getRootNode().host
  const saved = new Promise((resolve) => widget.addEventListener('submit-input', resolve, { once: true }))
  formItem.clickedComplete()
  const invalid = [...formItem.querySelectorAll('[invalid]')].map((el) => el.getAttribute('name'))
  await Promise.race([saved, frames(20).then(() => assert.fail(`edit card did not submit; invalid: ${invalid}`))])
}

suite('tangy-video-capture-widget settings', () => {
  // The preview inside the widget opens the camera; these tests only need the edit card.
  suiteSetup(() => { navigator.mediaDevices.getUserMedia = () => new Promise(() => {}) })
  teardown(() => { stamped.forEach((host) => host.remove()); stamped = [] })

  const widget = (attrs = '') =>
    mount(`<tangy-video-capture-widget><tangy-video-capture name="v1"${attrs}></tangy-video-capture></tangy-video-capture-widget>`)

  test('new questions start at five seconds and cannot exceed the maximum', async () => {
    const el = widget()
    el.markup = ''
    const item = await openEdit(el)
    const field = item.querySelector('[name=minDuration]')
    assert.equal(field.value, '5')
    field.value = '301'
    item.clickedComplete()
    await frames()
    assert.isTrue(field.invalid)
  })

  test('the minimum follows the selected limit, including equality and zero', async () => {
    const el = widget(' min-duration="5" max-duration="900"')
    const item = await openEdit(el)
    const field = item.querySelector('[name=minDuration]')
    field.value = '901'
    item.clickedComplete()
    await frames()
    assert.isTrue(field.invalid)
    assert.equal(el.querySelector('tangy-video-capture').getAttribute('min-duration'), '5')
    field.value = '900'
    item.validate()
    assert.isFalse(field.invalid)
    item.querySelector('[name=maxDuration]').value = '300'
    item.validate()
    assert.isTrue(field.invalid)
    field.value = '-1'
    item.validate()
    assert.isTrue(field.invalid)
    field.value = '0'
    await submit(item)
    assert.equal(el.querySelector('tangy-video-capture').getAttribute('min-duration'), '0')
  })

  test('saving an existing video without a minimum leaves it unset', async () => {
    const el = widget()
    await submit(await openEdit(el))
    assert.isFalse(el.querySelector('tangy-video-capture').hasAttribute('min-duration'))
  })

  test('the minimum can be edited and cleared independently of the maximum', async () => {
    const el = widget(' min-duration="2" max-duration="900"')
    const item = await openEdit(el)
    const field = item.querySelector('[name=minDuration]')
    assert.equal(field.value, '2')
    field.value = '7'
    await submit(item)
    const video = el.querySelector('tangy-video-capture')
    assert.equal(video.getAttribute('min-duration'), '7')
    assert.equal(video.getAttribute('max-duration'), '900')
    const again = await openEdit(el)
    again.querySelector('[name=minDuration]').value = ''
    await submit(again)
    assert.isFalse(el.querySelector('tangy-video-capture').hasAttribute('min-duration'))
  })

  test('the edit card does not show a codec field', async () => {
    const formItem = await openEdit(widget())
    assert.equal(formItem.querySelectorAll('[name=codec]').length, 0, 'codec field shown')
  })

  test('saving keeps the codec a form already has', async () => {
    const el = widget(' codec="video/webm;codecs=vp8,opus"')
    await submit(await openEdit(el))
    assert.equal(el.querySelector('tangy-video-capture').getAttribute('codec'), 'video/webm;codecs=vp8,opus')
  })
})

suite('tangy-video-capture-widget camera', () => {
  suiteSetup(() => { navigator.mediaDevices.getUserMedia = () => new Promise(() => {}) })
  teardown(() => { stamped.forEach((host) => host.remove()); stamped = [] })

  const widget = (attrs = '') =>
    mount(`<tangy-video-capture-widget><tangy-video-capture name="v1"${attrs}></tangy-video-capture></tangy-video-capture-widget>`)

  test('the edit card has no No Video Constraints field', async () => {
    const formItem = await openEdit(widget())
    assert.equal(formItem.querySelectorAll('[name=no-video-constraints]').length, 0)
  })

  test('the camera switch names the person holding the tablet and is off by default', async () => {
    const formItem = await openEdit(widget())
    const toggle = formItem.querySelector('[name=front-camera]')
    assert.include(toggle.textContent, 'Use front-facing camera to film the person holding the tablet')
    assert.notOk(toggle.value)
  })

  test('switching the front camera off and saving removes it from the form', async () => {
    const el = widget(' front-camera')
    const formItem = await openEdit(el)
    formItem.querySelector('[name=front-camera]').value = ''
    await submit(formItem)
    assert.isFalse(el.querySelector('tangy-video-capture').hasAttribute('front-camera'))
  })

  test('the print view names the camera switch and has no No Video Constraints row', () => {
    const html = document.createElement('tangy-video-capture-widget').renderPrint({ frontCamera: false })
    assert.notInclude(html, 'No Video Constraints')
    assert.include(html, 'Front-facing camera (films the person holding the tablet):')
  })

  test('the edit card has no APK-only warning, video now works on the PWA too', async () => {
    const el = widget()
    await openEdit(el)
    assert.notInclude(el.shadowRoot.innerHTML, 'only works on APK')
  })

  test('saving drops no-video-constraints from an older form', async () => {
    const el = widget(' no-video-constraints')
    await submit(await openEdit(el))
    assert.isFalse(el.querySelector('tangy-video-capture').hasAttribute('no-video-constraints'))
  })
})
