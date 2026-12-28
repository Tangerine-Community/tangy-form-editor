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

suite('tangy-video-capture-widget codec', () => {
  // The preview inside the widget opens the camera; these tests only need the edit card.
  suiteSetup(() => { navigator.mediaDevices.getUserMedia = () => new Promise(() => {}) })
  teardown(() => { stamped.forEach((host) => host.remove()); stamped = [] })

  const widget = (attrs = '') =>
    mount(`<tangy-video-capture-widget><tangy-video-capture name="v1"${attrs}></tangy-video-capture></tangy-video-capture-widget>`)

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

suite('tangy-video-capture-widget minimum duration', () => {
  suiteSetup(() => { navigator.mediaDevices.getUserMedia = () => new Promise(() => {}) })
  teardown(() => { stamped.forEach((host) => host.remove()); stamped = [] })

  const widget = (attrs = '') =>
    mount(`<tangy-video-capture-widget><tangy-video-capture name="v1"${attrs}></tangy-video-capture></tangy-video-capture-widget>`)
  const saved = (el) => el.querySelector('tangy-video-capture').getAttribute('min-duration')

  test('a new question starts at 5 seconds and writes min-duration', () => {
    const el = document.createElement('tangy-video-capture-widget')
    assert.equal(el.defaultConfig.minDuration, 5)
    assert.include(el.downcast(el.defaultConfig), 'min-duration="5"')
  })

  test('an existing question without min-duration opens empty and is saved without a minimum', async () => {
    const el = widget()
    const formItem = await openEdit(el)
    assert.equal(formItem.querySelector('[name=minDuration]').value, '')
    await submit(formItem)
    assert.equal(Number(saved(el)), 0)
  })

  test('the number typed is saved, and shown again when the question is opened', async () => {
    const el = widget(' min-duration="7"')
    const formItem = await openEdit(el)
    assert.equal(formItem.querySelector('[name=minDuration]').value, '7')
    formItem.querySelector('[name=minDuration]').value = '12'
    await submit(formItem)
    assert.equal(saved(el), '12')
  })

  const refused = async (attrs, min) => {
    const el = widget(attrs)
    const formItem = await openEdit(el)
    formItem.querySelector('[name=minDuration]').value = min
    let submitted = false
    el.addEventListener('submit-input', () => { submitted = true })
    formItem.clickedComplete()
    await frames(20)
    assert.isFalse(submitted)
    assert.isTrue(formItem.querySelector('[name=minDuration]').invalid)
  }

  test('more than the max length is refused; the default max length is 300 seconds', async () => {
    await refused('', '301')
    await refused(' max-duration="900"', '901')
  })

  test('a negative number is refused', () => refused('', '-1'))

  test('exactly the max length is accepted', async () => {
    const el = widget(' max-duration="900"')
    const formItem = await openEdit(el)
    formItem.querySelector('[name=minDuration]').value = '900'
    await submit(formItem)
    assert.equal(saved(el), '900')
  })

  test('the print view shows the minimum', () => {
    const el = document.createElement('tangy-video-capture-widget')
    assert.include(el.renderPrint({ minDuration: 5 }), '<td>5s</td>')
    assert.include(el.renderPrint({ minDuration: '' }), '<td>None</td>')
  })
})
