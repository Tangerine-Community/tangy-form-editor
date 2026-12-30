// An image question that never got a picture must not stop the section from opening.
import { assert } from 'chai'
import 'tangy-form/tangy-form.js'
import 'tangy-form/input/tangy-input.js'
import '../tangy-widgets.js'
import '../widget/tangy-box-widget.js'
import '../widget/tangy-image-widget.js'
import '../tangy-form-condensed-editor.js'

suite('an image question with no picture', () => {
  test('the section opens, with the questions after it', () => {
    const el = document.createElement('div')
    document.body.appendChild(el)
    el.innerHTML = `<tangy-form-condensed-editor><template><div class="tangy-image" name="i1"></div><tangy-box name="b1"><p>After</p></tangy-box></template></tangy-form-condensed-editor>`
    const root = el.firstElementChild.shadowRoot
    assert.ok(root.querySelector('tangy-image-widget'))
    assert.ok(root.querySelector('tangy-box-widget'))
    assert.ok(root.querySelector('#add-button'))
    assert.include(root.querySelector('tangy-image-widget').shadowRoot.querySelector('#container').innerHTML, 'tangy-image')
    el.remove()
  })
})
