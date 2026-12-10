// The Location edit card's metadata template: saving and reopening keeps it as typed, and the
// field shows how to write a placeholder.
//
// LOCAL ONLY, same harness as video-capture-widget.spec.js (tangy-form's karma, this repo as basePath).
import { assert } from 'chai'
import 'tangy-form/tangy-form.js'
import 'tangy-form/input/tangy-input.js'
import 'tangy-form/input/tangy-checkbox.js'
import 'tangy-form/input/tangy-location.js'
import '../tangy-widgets.js'
import '../widget/tangy-location-widget.js'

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
const TEMPLATE = 'Code: ${id} Lat: ${latitude}'
const widget = (inner) => mount('<tangy-location-widget><tangy-location name="loc" location-src="./none.json">' +
  inner + '</tangy-location></tangy-location-widget>')

suite('tangy-location-widget metadata template', () => {
  teardown(() => { stamped.forEach((host) => host.remove()); stamped = [] })

  test('saving and reopening keeps the template as typed, without added lines or spaces', async () => {
    const el = widget(TEMPLATE)
    await frames()
    let config = el.upcast({}, el.querySelector('tangy-location'))
    for (let save = 0; save < 3; save++) {
      const host = document.createElement('div')
      host.innerHTML = el.downcast(config)
      config = el.upcast({}, host.querySelector('tangy-location'))
    }
    assert.equal(config.metaDataTemplate, TEMPLATE)
  })

  test('a template saved with lines and spaces around it reopens trimmed', async () => {
    const el = widget('\n        ' + TEMPLATE + '\n      ')
    await frames()
    assert.equal(el.upcast({}, el.querySelector('tangy-location')).metaDataTemplate, TEMPLATE)
  })

  test('a template with quotes and markup reopens whole in the Metadata Labels field', async () => {
    const quoted = 'Say "hi" & \'bye\' <b>${label}</b>'
    const el = widget('')
    await frames()
    el._config = { ...el._config, metaDataTemplate: quoted }
    el.shadowRoot.querySelector('#edit-button').click()
    await frames()
    const input = el.shadowRoot.querySelector('tangy-form-item tangy-input[name=meta-data-template]')
    assert.equal(input.getAttribute('value'), quoted)
  })

  test('the Metadata Labels field shows a ${label} (${id}) example', async () => {
    const el = widget('')
    await frames()
    el.shadowRoot.querySelector('#edit-button').click()
    await frames()
    const input = el.shadowRoot.querySelector('tangy-form-item tangy-input[name=meta-data-template]')
    assert.include(input.getAttribute('inner-label'), '${label} (${id})')
  })
})
