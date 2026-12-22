import {html, PolymerElement} from '@polymer/polymer/polymer-element.js'
import {Fab} from '@material/mwc-fab'
import './tangy-form-editor-add-input.js'
import './widget/tangy-text-widget.js'
import './widget/tangy-keyboard-input-widget.js'
import './widget/tangy-number-widget.js'
import './widget/tangy-eftouch-widget.js'
import './widget/tangy-input-groups-widget.js'
import './widget/tangy-checkbox-widget.js'
import './widget/tangy-checkboxes-widget.js'
import './widget/tangy-rank-widget.js'
import './widget/tangy-timed-widget.js'
import './widget/tangy-radio-buttons-widget.js'
import './widget/tangy-radio-blocks-widget.js'
import './widget/tangy-prompt-box-widget.js'
import './widget/tangy-select-widget.js'
import './widget/tangy-gps-widget.js'
import './widget/tangy-gate-widget.js'
import './widget/tangy-location-widget.js'
import './widget/tangy-date-widget.js'
import './widget/tangy-time-widget.js'
import './widget/tangy-image-widget.js'
import './widget/tangy-box-widget.js'
import './widget/tangy-template-widget.js'
import './widget/tangy-email-widget.js'
import './widget/tangy-qr-widget.js'
import './widget/tangy-consent-widget.js'
import './widget/tangy-untimed-grid-widget.js'
import './widget/tangy-acasi-widget.js'
import './widget/tangy-partial-date-widget.js'
import './widget/tangy-ethio-date-widget.js'
import './widget/tangy-signature-widget.js'
import './widget/tangy-toggle-widget.js'
import './widget/tangy-photo-capture-widget'
import './widget/tangy-video-capture-widget'
import './widget/tangy-audio-playback-widget.js'
import './widget/tangy-audio-recording-widget.js'
import './widget/tangy-audio-recording-nlp-widget.js'

/**
 * `tangy-form-item-editor`
 * ...
 *
 * @customElement
 * @polymer
 * @demo demo/index.html
 */

class TangyFormCondensedEditor extends PolymerElement {
  static get template() {
    return html``;
  }

  set markup(value) {
    this.wrap(value);
  }

  get markup() {
    return this.unwrap();
  }

  static get properties() {
    return {
      print: {
        type: Boolean,
        value: false,
        reflectToAttribute: true,
      },
      hideShowIf: {
        type: Boolean,
        value: false,
        reflectToAttribute: true,
      },
      hideSkipIf: {
        type: Boolean,
        value: false,
        reflectToAttribute: true,
      },
      filesEndpoint: {
        type: String,
        value: "",
      },
      locationListsMetadata: {
        type: Object,
        value: ''
      }
    };
  }

  connectedCallback() {
    super.connectedCallback();
    this.shadowRoot.addEventListener("add-input", (event) =>
      this.addInput(event.target)
    );
    this.shadowRoot.addEventListener("copy-input", (event) =>
      this.copyInput(event.target)
    );
    this.shadowRoot.addEventListener("edit-input", (event) => this.editInput());
    this.shadowRoot.addEventListener("submit-input", (event) =>
      this.submitInput(event.target)
    );
    this.wrap(this.querySelector("template").innerHTML);
  }

  // Iterate through declared Editor Widgets and wrap them around their corresponding claimed elements.
  wrap(markup) {
    const template = document.createElement("template");
    template.innerHTML = markup;
    const unfolded = unfoldGroups(template.content);

    // Wrap all nodes (1 level deep) with their corresponding widget elements.
    template.content.childNodes.forEach((childNode) => {
      if (childNode.nodeName !== "#text") {
        let foundWidget = window.tangyFormEditorWidgets.widgets.find(
          (widgetInfo) => childNode.matches(widgetInfo.claimElement)
        );
        if (foundWidget) {
          const widgetEl = document.createElement(foundWidget.widgetName);
          widgetEl.setAttribute("widget", "");
          if (unfolded.includes(childNode)) widgetEl.setAttribute("group-start", "");
          widgetEl.setAttribute(
            "mode",
            this.print ? "MODE_PRINT" : "MODE_INFO"
          );
          widgetEl.setAttribute("files-endpoint", this.filesEndpoint);
          if (foundWidget.widgetName == 'tangy-location-widget') {
            widgetEl.setAttribute("location-lists-metadata", `${JSON.stringify(this.locationListsMetadata)}`);
          }
          if (this.hideSkipIf) widgetEl.setAttribute("hide-skip-if", "");
          if (this.hideShowIf) widgetEl.setAttribute("hide-show-if", "");
          wrap(childNode, widgetEl);
        }
      }
    });

    // Wrap all unclaimed nodes with tangy-box.
    template.content.childNodes.forEach((node) => {
      if (
        (node.hasAttribute && !node.hasAttribute("widget")) ||
        (node.nodeName === "#text" &&
          !!node.wholeText.replace(/ /g, "").replace(/\s+/g, ""))
      ) {
        const tangyEl = document.createElement("tangy-box");
        wrap(node, tangyEl);
        const widgetEl = document.createElement("tangy-box-widget");
        wrap(tangyEl, widgetEl);
      }
    });
    this.shadowRoot.innerHTML = `
      <style>
        #add-button {
          margin-top: 10px;
        }
        .tangy-action-buttons{
          color: var(--accent-text-color);
          background-color: var(--accent-color);
          font-size: 12px;
          font-weight: 500;
          height: 2rem;
        }

        tangy-form-editor-add-input {
          width: 100%;
        }
        [in-group] {
          display: block;
          margin-inline-start: 24px;
          padding-inline-start: 8px;
          border-inline-start: 3px solid var(--accent-color, #CC5500);
        }

        /* Grid
        –––––––––––––––––––––––––––––––––––––––––––––––––– */
        .grid-container {
          position: relative;
          width: 100%;
          max-width: 960px;
          margin: 0 auto;
          padding: 0 20px;
          box-sizing: border-box; }
        .column,
        .columns {
          width: 100%;
          float: left;
          box-sizing: border-box; }

        /* For devices larger than 400px */
        @media (min-width: 400px) {
          .grid-container {
            width: 85%;
            padding: 0; }
        }

        /* For devices larger than 550px */
        @media (min-width: 550px) {
          .grid-container {
            width: 80%; }
          .column,
          .columns {
            margin-left: 4%; }
          .column:first-child,
          .columns:first-child {
            margin-left: 0; }

          .one.column,
          .one.columns                    { width: 4.66666666667%; }
          .two.columns                    { width: 13.3333333333%; }
          .three.columns                  { width: 22%;            }
          .four.columns                   { width: 30.6666666667%; }
          .five.columns                   { width: 39.3333333333%; }
          .six.columns                    { width: 48%;            }
          .seven.columns                  { width: 56.6666666667%; }
          .eight.columns                  { width: 65.3333333333%; }
          .nine.columns                   { width: 74.0%;          }
          .ten.columns                    { width: 82.6666666667%; }
          .eleven.columns                 { width: 91.3333333333%; }
          .twelve.columns                 { width: 100%; margin-left: 0; }

          .one-third.column               { width: 30.6666666667%; }
          .two-thirds.column              { width: 65.3333333333%; }

          .one-half.column                { width: 48%; }

          /* Offsets */
          .offset-by-one.column,
          .offset-by-one.columns          { margin-left: 8.66666666667%; }
          .offset-by-two.column,
          .offset-by-two.columns          { margin-left: 17.3333333333%; }
          .offset-by-three.column,
          .offset-by-three.columns        { margin-left: 26%;            }
          .offset-by-four.column,
          .offset-by-four.columns         { margin-left: 34.6666666667%; }
          .offset-by-five.column,
          .offset-by-five.columns         { margin-left: 43.3333333333%; }
          .offset-by-six.column,
          .offset-by-six.columns          { margin-left: 52%;            }
          .offset-by-seven.column,
          .offset-by-seven.columns        { margin-left: 60.6666666667%; }
          .offset-by-eight.column,
          .offset-by-eight.columns        { margin-left: 69.3333333333%; }
          .offset-by-nine.column,
          .offset-by-nine.columns         { margin-left: 78.0%;          }
          .offset-by-ten.column,
          .offset-by-ten.columns          { margin-left: 86.6666666667%; }
          .offset-by-eleven.column,
          .offset-by-eleven.columns       { margin-left: 95.3333333333%; }

          .offset-by-one-third.column,
          .offset-by-one-third.columns    { margin-left: 34.6666666667%; }
          .offset-by-two-thirds.column,
          .offset-by-two-thirds.columns   { margin-left: 69.3333333333%; }

          .offset-by-one-half.column,
          .offset-by-one-half.columns     { margin-left: 52%; }

        }
      </style>
      <paper-button id="add-button" class="tangy-action-buttons">
        <iron-icon icon="add"></iron-icon>
        Insert Here
      </paper-button>
      <sortable-list style="width: 100%">${template.innerHTML}</sortable-list>
    `;
    this.shadowRoot
      .querySelector("#add-button")
      .addEventListener("click", (event) => this.addInput());
    this.shadowRoot
      .querySelector("sortable-list")
      .addEventListener("sort-finish", (event) => this.onSortFinish(event));
    this.markGroups();
  }

  // Iterate through widgets and unwrap them by calling TangyWidget.downcast() to convert them to HTML.
  // Cards between a group's start and end bands go back inside the group.
  unwrap() {
    const out = [];
    let group = null;
    let inner = [];
    const closeGroup = () => {
      const at = group.lastIndexOf("</tangy-input-groups>");
      out.push(group.slice(0, at) + inner.join("") + group.slice(at));
      group = null;
      inner = [];
    };
    [...this.shadowRoot.querySelectorAll("[widget]")].forEach((el) => {
      if (el.matches("tangy-input-groups-end-widget")) {
        if (group !== null) closeGroup();
        return;
      }
      const html = el.downcast(el._config);
      if (el.hasAttribute("group-start")) {
        if (group !== null) closeGroup();
        group = html;
      } else if (group !== null) {
        inner.push(html);
      } else {
        out.push(html);
      }
    });
    if (group !== null) closeGroup();
    return out.join("");
  }

  /** Marks the cards between a group's start and end bands with `in-group="<group name>"`. */
  markGroups() {
    let group = null;
    const cards = [...this.shadowRoot.querySelectorAll("sortable-list > [widget]")];
    cards.forEach((el) => {
      if (el.hasAttribute("group-start")) group = (el.children[0] && el.children[0].getAttribute("name")) || "";
      else if (el.matches("tangy-input-groups-end-widget")) group = null;
      if (group !== null && !el.hasAttribute("group-start")) el.setAttribute("in-group", group);
      else el.removeAttribute("in-group");
    });
    if (bandsInOrder(cards)) this._lastOrder = cards;
  }

  addInput(insertAfterEl) {
    if (this.shadowRoot.querySelector("tangy-form-editor-add-input")) {
      return this.shadowRoot
        .querySelector("tangy-form-editor-add-input")
        .remove();
    }
    const addInputEl = document.createElement("tangy-form-editor-add-input");
    addInputEl.setAttribute("files-endpoint", this.filesEndpoint);
    addInputEl.setAttribute("location-lists-metadata", `${JSON.stringify(this.locationListsMetadata)}`);
    if (this.hasAttribute('hide-skip-if')) addInputEl.setAttribute('hide-skip-if', '')
    if (this.hasAttribute('hide-show-if')) addInputEl.setAttribute('hide-show-if', '')
    if (insertAfterEl) {
      insertAfterEl.after(addInputEl);
    } else {
      // making the first element
      this.shadowRoot.querySelector("sortable-list").prepend(addInputEl);
    }
    setTimeout(
      (_) =>
        this.shadowRoot
          .querySelector("tangy-form-editor-add-input")
          .scrollIntoView({ behavior: "smooth", block: "start" }),
      50
    );
    this.shadowRoot.querySelector("sortable-list").disabled = true;
  }

  editInput() {
    this.shadowRoot.querySelector("sortable-list").disabled = true;
  }

  copyInput(el) {
    const name = "widget_" + UUID();
    const copies = groupCards(el).map((card) => {
      const copy = card.cloneNode();
      copy.innerHTML = card.innerHTML;
      return copy;
    });
    const clone = copies[0];
    clone.children[0].setAttribute("name", name);
    const last = copies[copies.length - 1];
    if (last !== clone) last.children[0].setAttribute("name", name);
    groupCards(el).pop().after(...copies);
    this.markGroups();
    clone._onEditClick();
    setTimeout(
      (_) =>
        clone.scrollIntoView({
          behavior: "smooth",
          block: "start",
          inline: "nearest",
        }),
      50
    );
    this.shadowRoot.querySelector("sortable-list").disabled = true;
  }

  submitInput(el) {
    if (el && el.matches && el.matches("tangy-input-groups-widget") && !el.hasAttribute("group-start") && !(el._config && el._config.template)) {
      el.setAttribute("group-start", "");
      const end = document.createElement("tangy-input-groups-end-widget");
      end.setAttribute("widget", "");
      const marker = document.createElement("tangy-input-groups-end");
      marker.setAttribute("name", (el._config && el._config.name) || "");
      end.appendChild(marker);
      el.after(end);
    }
    this.markGroups();
    this.dispatchEvent(
      new CustomEvent("tangy-form-condensed-editor-changed", { bubbles: true })
    );
    this.shadowRoot.querySelector("sortable-list").disabled = false;
  }

  onSortFinish() {
    const list = this.shadowRoot.querySelector("sortable-list");
    if (!bandsInOrder([...list.querySelectorAll(":scope > [widget]")]) && this._lastOrder) {
      this._lastOrder.filter((el) => el.parentNode === list).forEach((el) => list.appendChild(el));
    }
    this.markGroups();
    this.dispatchEvent(
      new CustomEvent("tangy-form-condensed-editor-changed", { bubbles: true })
    );
  }
}

/**
 * Moves the questions of each top-level group out after it and adds an end marker, when every
 * child is a question a widget can show; other groups stay whole.
 * @param {DocumentFragment} root parsed form item markup
 * @returns {Element[]} the groups that were unfolded
 */
function unfoldGroups(root) {
  const selector = (w) => (w.widgetClass && w.widgetClass.prototype.claimElement) || w.claimElement;
  const claimable = (node) => window.tangyFormEditorWidgets.widgets.some((w) => node.matches(selector(w)));
  return [...root.children].filter((group) => {
    if (!group.matches("tangy-input-groups")) return false;
    const nodes = [...group.childNodes];
    const plain = nodes.every((node) => node.nodeType === Node.TEXT_NODE
      ? !node.textContent.trim()
      : node.nodeType === Node.ELEMENT_NODE && !node.matches("tangy-input-groups") && claimable(node));
    if (!plain) return false;
    const end = document.createElement("tangy-input-groups-end");
    end.setAttribute("name", group.getAttribute("name") || "");
    group.after(...nodes.filter((node) => node.nodeType === Node.ELEMENT_NODE), end);
    group.textContent = "";
    return true;
  });
}

/**
 * Tells whether every group start band is followed by its end band before any other band.
 * @param {Element[]} cards the editor cards in list order
 * @returns {boolean}
 */
function bandsInOrder(cards) {
  let open = false;
  for (const el of cards) {
    const isEnd = el.matches("tangy-input-groups-end-widget");
    if (el.hasAttribute("group-start") ? open : isEnd && !open) return false;
    if (el.hasAttribute("group-start")) open = true;
    else if (isEnd) open = false;
  }
  return !open;
}

/**
 * The cards a copy takes: a start band with its questions and end band, or the card alone.
 * @param {Element} el the card to copy
 * @returns {Element[]}
 */
function groupCards(el) {
  const cards = [el];
  if (!el.hasAttribute("group-start")) return cards;
  for (let next = el.nextElementSibling; next; next = next.nextElementSibling) {
    cards.push(next);
    if (next.matches("tangy-input-groups-end-widget")) break;
  }
  return cards;
}

function wrap(el, wrapper) {
  el.parentNode.insertBefore(wrapper, el);
  wrapper.appendChild(el);
}

// TODO: Create a utilities class for this function? It is a duplicate from tangy-form-editor-reducer
function UUID(separator) {
  if (typeof separator === "undefined") {
    separator = "";
  }
  var self = {};
  var lut = [];
  for (var i = 0; i < 256; i++) {
    lut[i] = (i < 16 ? "0" : "") + i.toString(16);
  }
  /**
   * Generates a UUID
   * @returns {string}
   */
  self.generate = function (separator) {
    var d0 = (Math.random() * 0xffffffff) | 0;
    var d1 = (Math.random() * 0xffffffff) | 0;
    var d2 = (Math.random() * 0xffffffff) | 0;
    var d3 = (Math.random() * 0xffffffff) | 0;
    return (
      lut[d0 & 0xff] +
      lut[(d0 >> 8) & 0xff] +
      lut[(d0 >> 16) & 0xff] +
      lut[(d0 >> 24) & 0xff] +
      separator +
      lut[d1 & 0xff] +
      lut[(d1 >> 8) & 0xff] +
      separator +
      lut[((d1 >> 16) & 0x0f) | 0x40] +
      lut[(d1 >> 24) & 0xff] +
      separator +
      lut[(d2 & 0x3f) | 0x80] +
      lut[(d2 >> 8) & 0xff] +
      separator +
      lut[(d2 >> 16) & 0xff] +
      lut[(d2 >> 24) & 0xff] +
      lut[d3 & 0xff] +
      lut[(d3 >> 8) & 0xff] +
      lut[(d3 >> 16) & 0xff] +
      lut[(d3 >> 24) & 0xff]
    );
  };
  return self.generate(separator);
}

window.customElements.define(
  "tangy-form-condensed-editor",
  TangyFormCondensedEditor
);
