import { assert } from 'chai'
import 'tangy-form/tangy-form.js'
import 'tangy-form/input/tangy-input.js'
import 'tangy-form/input/tangy-checkbox.js'
import 'tangy-form/input/tangy-rank.js'
import '../tangy-widgets.js'
import '../widget/tangy-rank-widget.js'

const frames = (n = 2) => new Promise((resolve) => {
  const step = () => (--n <= 0 ? resolve() : requestAnimationFrame(step))
  requestAnimationFrame(step)
})

let stamped = []
const mount = (attrs = '') => {
  const host = document.createElement('div')
  host.innerHTML = `<tangy-rank-widget><tangy-rank name="q1" label="Rank"${attrs}><option value="a">Apple</option><option value="b">Bean</option></tangy-rank></tangy-rank-widget>`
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
const field = (formItem, name) => formItem.querySelector(`tangy-input[name="${name}"]`)

suite('tangy-rank-widget', () => {
  teardown(() => { stamped.forEach((host) => host.remove()); stamped = [] })

  test('the edit card shows the at-least and at-most the form already has', async () => {
    const formItem = await openEdit(mount(' at-least="2" at-most="3"'))
    assert.equal(field(formItem, 'atLeast').value, '2')
    assert.equal(field(formItem, 'atMost').value, '3')
  })

  test('setting at-least and at-most writes them into the form', async () => {
    const el = mount()
    const formItem = await openEdit(el)
    field(formItem, 'atLeast').value = '2'
    field(formItem, 'atMost').value = '3'
    await submit(formItem)
    const input = el.querySelector('tangy-rank')
    assert.equal(input.getAttribute('at-least'), '2')
    assert.equal(input.getAttribute('at-most'), '3')
    assert.deepEqual([...input.querySelectorAll('option')].map(o => o.value), ['a', 'b'])
    assert.notMatch(input.outerHTML, /="(undefined|null)"/)
  })

  test('empty limits write no attributes', async () => {
    const el = mount(' at-least="2"')
    const formItem = await openEdit(el)
    field(formItem, 'atLeast').value = ''
    await submit(formItem)
    const input = el.querySelector('tangy-rank')
    assert.isFalse(input.hasAttribute('at-least'))
    assert.isFalse(input.hasAttribute('at-most'))
  })
})
