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

  test('labels with quotes, an ampersand and markup come back the same after a save', async () => {
    const host = document.createElement('div')
    host.innerHTML = `<tangy-rank-widget><tangy-rank name="q1" label="Rank"><option value="a">Fish &amp; chips "big" it's</option><option value="b">a &lt; b <b>bold</b></option></tangy-rank></tangy-rank-widget>`
    document.body.appendChild(host)
    stamped.push(host)
    const el = host.firstElementChild
    await submit(await openEdit(el))
    const options = [...el.querySelector('tangy-rank').querySelectorAll('option')]
    assert.deepEqual(options.map((o) => o.textContent), [`Fish & chips "big" it's`, 'a < b bold'])
    assert.equal(options[1].querySelector('b').textContent, 'bold')
  })

  test('an option value with a quote cannot break out of its attribute', async () => {
    const el = mount()
    el.markup = `<tangy-rank name="q1"><option value='x"y'>X</option></tangy-rank>`
    const template = document.createElement('template')
    template.innerHTML = el.downcast(el._config)
    const options = template.content.querySelectorAll('option')
    assert.equal(options.length, 1)
    assert.equal(options[0].getAttribute('value'), 'x"y')
    assert.equal(options[0].textContent, 'X')
  })

  test('an option value with markup shows as text in the edit card and the print view', async () => {
    const el = mount()
    el.markup = `<tangy-rank name="q1"><option value='x"><img src=x onerror=1>'>X</option></tangy-rank>`
    const formItem = await openEdit(el)
    assert.notOk(formItem.querySelector('img'), 'edit card')
    const print = document.createElement('div')
    print.innerHTML = el.renderPrint(el._config)
    assert.notOk(print.querySelector('img'), 'print view')
    assert.include(print.textContent, 'x"><img src=x onerror=1>')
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
