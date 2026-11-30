// Location-list metadata (name, path, levels) comes from a location-list editor, not the form author,
// so the editor must write it as text, never as markup (run-5 #12). Runs on tangy-form's karma like
// option-layout-widgets.spec.js; see that file's header.
import { assert } from 'chai'
import 'tangy-form/tangy-form.js'
import 'tangy-form/input/tangy-input.js'
import 'tangy-form/input/tangy-select.js'
import 'tangy-form/input/tangy-checkbox.js'
import 'tangy-form/input/tangy-checkboxes.js'
import 'tangy-form/input/tangy-location.js'
import '../tangy-form-editor.js'
import '../tangy-form-item-editor.js'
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

const ATTR_BREAKOUT = [{ name: "a' data-lm-pwn='1", path: 'list-a.json', locationsLevels: ['county'] }]
const ITEM = {
  id: 'item1', title: 'Item 1', template: '<tangy-input name="q1"></tangy-input>',
  onOpen: null, onChange: null, category: null, summary: false, rightToLeft: false, hideBackButton: false
}

suite('location-list metadata is text, not markup', () => {
  teardown(() => { stamped.forEach((host) => host.remove()); stamped = [] })

  test('the form editor passes a list name with a quote to the item editor intact', async () => {
    const editor = mount(`<tangy-form-editor><template><tangy-form id="f1" title="F1">
      <tangy-form-item id="item1" title="Item 1"><template><tangy-input name="q1"></tangy-input></template></tangy-form-item>
    </tangy-form></template></tangy-form-editor>`)
    editor.locationListsMetadata = ATTR_BREAKOUT
    // The form editor writes the attribute synchronously; checked and removed before the page yields,
    // because the opened item editor never settles in headless Chrome (page stops answering karma).
    editor.store.dispatch({ type: 'ITEM_OPEN', payload: 'item1' })
    const planted = document.querySelector('[data-lm-pwn]')
    const itemEditor = editor.querySelector('tangy-form-item-editor')
    const written = itemEditor && itemEditor.getAttribute('location-lists-metadata')
    editor.remove()
    assert.isNull(planted, 'the list name became an attribute')
    assert.deepEqual(JSON.parse(written), ATTR_BREAKOUT)
  })

  test('the item editor passes a list name with a quote to the condensed editor intact', async () => {
    const itemEditor = mount('<tangy-form-item-editor></tangy-form-item-editor>')
    itemEditor.categories = false
    itemEditor.locationListsMetadata = ATTR_BREAKOUT
    itemEditor.item = { ...ITEM }
    await frames()
    const condensed = itemEditor.shadowRoot.querySelector('tangy-form-condensed-editor')
    assert.isNull(itemEditor.shadowRoot.querySelector('[data-lm-pwn]'), 'the list name became an attribute')
    assert.deepEqual(JSON.parse(condensed.getAttribute('location-lists-metadata')), ATTR_BREAKOUT)
  })

  const widgetWith = async (lists, locationSrc) => {
    const el = mount(`<tangy-location-widget><tangy-location name="loc1" location-src="${locationSrc}"></tangy-location></tangy-location-widget>`)
    el.setAttribute('location-lists-metadata', JSON.stringify(lists))
    el.shadowRoot.querySelector('#edit-button').click()
    await frames()
    return el.shadowRoot.querySelector('tangy-form-item')
  }

  test('the location widget shows a list name, path and level as text', async () => {
    const lists = [{ name: '<b id=w-pwn>', path: 'x"><b id=p-pwn>.json', locationsLevels: ['<b id=l-pwn>'] }]
    const formItem = await widgetWith(lists, './assets/x&quot;&gt;&lt;b id=p-pwn&gt;.json')
    for (const id of ['w-pwn', 'p-pwn', 'l-pwn']) assert.isNull(formItem.querySelector(`#${id}`), `${id} became an element`)
    const option = formItem.querySelector('tangy-select[name=location-src] option')
    assert.equal(option.textContent, '<b id=w-pwn>')
    assert.equal(option.getAttribute('value'), './assets/x"><b id=p-pwn>.json')
    assert.equal(formItem.querySelector('tangy-checkboxes[name=showLevels] option').textContent, '<b id=l-pwn>')
  })

  test('the location widget writes a list path and levels into the form as attribute values', () => {
    const el = mount('<tangy-location-widget><tangy-location name="loc1"></tangy-location></tangy-location-widget>')
    const path = './assets/x y onclick=alert(1) "><b id=d-pwn>.json'
    const levels = `county,"><b id=s-pwn>`
    const template = document.createElement('template')
    template.innerHTML = el.downcast({ ...el._config, name: 'loc1', locationSrc: path, showLevels: levels })
    const written = template.content.querySelector('tangy-location')
    assert.isNull(template.content.querySelector('#d-pwn, #s-pwn'), 'a list path or level became an element')
    assert.isFalse(written.hasAttribute('onclick'), 'a list path became an attribute')
    assert.equal(written.getAttribute('location-src'), path)
    assert.equal(written.getAttribute('show-levels'), levels)
  })

  test('a plain list name still shows in the location widget', async () => {
    const formItem = await widgetWith([{ name: 'County list', path: 'county.json', locationsLevels: ['county'] }], './assets/county.json')
    const option = formItem.querySelector('tangy-select[name=location-src] option')
    assert.equal(option.textContent, 'County list')
    assert.equal(option.getAttribute('value'), './assets/county.json')
  })
})
