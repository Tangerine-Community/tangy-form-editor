import "@polymer/paper-card/paper-card.js";
import "@polymer/paper-button/paper-button.js";
import "tangy-form/input/tangy-select.js";
import { TangyBaseWidget } from "../tangy-base-widget.js";
import { cleanText, escapeHtml, textAttribute } from "../attribute-text.js";

const BAND_STYLE = `
  <style>
    .group-band { display: flex; align-items: center; gap: 8px; padding: 8px 12px; border-left: 6px solid var(--accent-color, #CC5500); background: #FFF3E8; font-weight: 500; }
    .group-band .counts { color: #6D6E71; font-weight: 400; }
  </style>
`;

class TangyInputGroupsWidget extends TangyBaseWidget {
  get claimElement() {
    return "tangy-input-groups";
  }

  get defaultConfig() {
    return { ...super.defaultConfig, template: "", initialCount: "", maxCount: "" };
  }

  upcast(config, element) {
    return {
      template: this.hasAttribute("group-start") ? "" : (element._template || ""),
      initialCount: element.getAttribute("initial-count") || "",
      maxCount: element.getAttribute("max-count") || "",
      ...this.upcastCoreAttributes(config, element),
      ...this.upcastQuestionAttributes(config, element),
      ...this.upcastConditionalAttributes(config, element),
      ...this.upcastValidationAttributes(config, element),
      ...this.upcastAdvancedAttributes(config, element),
      ...this.upcastUnimplementedAttributes(config, element),
    };
  }

  downcast(config) {
    return `
      <tangy-input-groups
        ${this.downcastCoreAttributes(config)}
        ${this.downcastQuestionAttributes(config)}
        ${textAttribute("initial-count", config.initialCount)}
        ${textAttribute("max-count", config.maxCount)}
        ${this.downcastConditionalAttributes(config)}
        ${this.downcastValidationAttributes(config)}
        ${this.downcastAdvancedAttributes(config)}
        ${this.downcastUnimplementedAttributes(config)}
      >
        ${config.template || ''}
      </tangy-input-groups>
    `;
  }

  renderInfo(config) {
    const icon = (this.shadowRoot.querySelector(
      "#icon"
    ).innerHTML = `<span class="header-text"><mwc-icon>repeat</mwc-icon><span>`);
    const name = (this.shadowRoot.querySelector(
      "#name"
    ).innerHTML = `<span class="header-text">${config.name}</span>`);
    if (this.hasAttribute("group-start")) {
      const counts = [
        config.initialCount ? `starts with ${escapeHtml(cleanText(config.initialCount))}` : "",
        config.maxCount ? `at most ${escapeHtml(cleanText(config.maxCount))}` : "",
      ].filter(Boolean).join(", ");
      return `${BAND_STYLE}<div class="group-band">Start of repeatable group: ${escapeHtml(cleanText(config.label || config.name))}
        ${counts ? `<span class="counts">(${counts})</span>` : ""}</div>`;
    }
    return `${icon} ${name} ${this.downcast(config)}`;
  }

  renderEdit(config) {
    const action = config.name ? "Edit" : "Add";
    const showTemplate = !this.hasAttribute("group-start") && !!config.template;
    return `
      <h2>${action} Repeatable Group</h2>
      <tangy-form id="tangy-toggle">
        <tangy-form-item>
          <template>
            <paper-tabs selected="0">
                <paper-tab>Group</paper-tab>
                <paper-tab>Question</paper-tab>
                <paper-tab>Conditional Display</paper-tab>
                <paper-tab>Validation</paper-tab>
                <paper-tab>Advanced</paper-tab>
            </paper-tabs>
            <iron-pages selected="">
                <div>
                  <tangy-input
                    name="name"
                    label="Namespace"
                    valid-if="input.value.match(/^[a-zA-Z]{1,}[a-zA-Z0-9\_]{1,}$/)"
                    required
                    hint-text="This is like a variable name, but it's the variable name that all children inputs will be namespaced with."
                    inner-label=" "
                    ${config.name ? `value='${config.name}'` : ''}
                  ></tangy-input>
                  <tangy-input name="initialCount" type="number" inner-label="Initial count" hint-text="Optional. How many copies the group starts with. Default 1." value="${escapeHtml(cleanText(config.initialCount))}"></tangy-input>
                  <tangy-input name="maxCount" type="number" inner-label="Max count" hint-text="Optional. No more copies than this can be added." value="${escapeHtml(cleanText(config.maxCount))}"></tangy-input>
                  ${showTemplate ? `<tangy-input name="template" label="Template: Enter question markup below" inner-label=" " value='${config.template}'></tangy-input>` : ''}
                </div>
                <div>
                  ${this.renderEditQuestionAttributes(config)}
                </div>
                <div>
                  ${this.renderEditConditionalAttributes(config)}
                </div>
                <div>
                  ${this.renderEditValidationAttributes(config)}
                </div>
                <div>
                  ${this.renderEditAdvancedAttributes(config)}
                </div>
            </iron-pages>
          </template>
        </tangy-form-item>
      </tangy-form>
    `;
  }

  onSubmit(config, formEl) {
    const template = formEl.response.items[0].inputs.find((input) => input.name === "template");
    return {
      ...this.onSubmitQuestionAttributes(config, formEl),
      ...this.onSubmitConditionalAttributes(config, formEl),
      ...this.onSubmitValidationAttributes(config, formEl),
      ...this.onSubmitAdvancedAttributes(config, formEl),
      ...this.onSubmitUnimplementedAttributes(config, formEl),
      template: template ? template.value || '' : config.template || '',
      initialCount: formEl.values.initialCount,
      maxCount: formEl.values.maxCount,
      name: formEl.response.items[0].inputs.find((input) => input.name === "name").value || '',
    };
  }

}

/** Editor-only end band of a repeatable group; it writes nothing into the form. */
class TangyInputGroupsEndWidget extends TangyBaseWidget {
  get claimElement() {
    return "tangy-input-groups-end";
  }

  upcast(config, element) {
    return { ...config, name: element.getAttribute("name") || "" };
  }

  downcast(config) {
    return `<tangy-input-groups-end ${textAttribute("name", config.name)}></tangy-input-groups-end>`;
  }

  renderInfo(config) {
    ["#edit-button", "#copy-button", "#remove-button"].forEach((id) => {
      const button = this.shadowRoot.querySelector(id);
      if (button) button.hidden = true;
    });
    return `${BAND_STYLE}<div class="group-band">End of repeatable group: ${escapeHtml(cleanText(config.name))}</div>`;
  }
}

window.customElements.define("tangy-input-groups-widget", TangyInputGroupsWidget);
window.customElements.define("tangy-input-groups-end-widget", TangyInputGroupsEndWidget);
window.tangyFormEditorWidgets.define(
  "tangy-input-groups-widget",
  "tangy-input-groups",
  TangyInputGroupsWidget
);
window.tangyFormEditorWidgets.define(
  "tangy-input-groups-end-widget",
  "tangy-input-groups-end",
  TangyInputGroupsEndWidget
);
