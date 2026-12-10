import "@polymer/paper-card/paper-card.js";
import "@polymer/paper-button/paper-button.js";
import "tangy-form/tangy-form.js";
import "tangy-form/input/tangy-rank.js";
import "tangy-form/input/tangy-input.js";
import { TangyBaseWidget } from "../tangy-base-widget.js";
import { cleanText, escapeHtml, textAttribute } from "../attribute-text.js";

const escapeLabel = (label) => label.replace(/&/g, "&amp;").replace(/</g, "&lt;")
  .replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#039;");

const optionFields = (option = { value: "", label: "" }) => `
  <tangy-input name="value" allowed-pattern="[a-zA-Z0-9\\-_]" inner-label="Value" hint-text="Enter the variable value of this option" type="text" value="${escapeHtml(cleanText(option.value))}"></tangy-input>
  <tangy-input name="label" inner-label="Label" hint-text="Enter the display label of this option" type="text" value="${escapeLabel(cleanText(option.label))}"></tangy-input>`;

class TangyRankWidget extends TangyBaseWidget {
  get claimElement() {
    return "tangy-rank";
  }

  get defaultConfig() {
    return {
      ...this.defaultConfigCoreAttributes(),
      ...this.defaultConfigQuestionAttributes(),
      ...this.defaultConfigConditionalAttributes(),
      ...this.defaultConfigValidationAttributes(),
      ...this.defaultConfigAdvancedAttributes(),
      ...this.defaultConfigUnimplementedAttributes(),
      atLeast: "",
      atMost: "",
      options: [],
    };
  }

  upcast(config, element) {
    return {
      ...this.upcastCoreAttributes(config, element),
      ...this.upcastQuestionAttributes(config, element),
      ...this.upcastConditionalAttributes(config, element),
      ...this.upcastValidationAttributes(config, element),
      ...this.upcastAdvancedAttributes(config, element),
      ...this.upcastUnimplementedAttributes(config, element),
      atLeast: element.getAttribute("at-least") || "",
      atMost: element.getAttribute("at-most") || "",
      options: [...element.querySelectorAll("option")].map((option) => ({
        value: option.getAttribute("value"),
        label: option.innerHTML,
      })),
    };
  }

  downcast(config) {
    return `
      <tangy-rank
        ${this.downcastCoreAttributes(config)}
        ${this.downcastQuestionAttributes(config)}
        ${this.downcastConditionalAttributes(config)}
        ${this.downcastValidationAttributes(config)}
        ${this.downcastAdvancedAttributes(config)}
        ${this.downcastUnimplementedAttributes(config)}
        ${textAttribute("at-least", config.atLeast)}
        ${textAttribute("at-most", config.atMost)}
      >
        ${config.options.map((option) => `
          <option value="${escapeHtml(cleanText(option.value))}">${option.label}</option>`).join("")}
      </tangy-rank>
    `;
  }

  renderPrint(config) {
    const options = config.options.map((option) => `<li>${escapeHtml(cleanText(option.value))}: ${option.label}</li>`).join("");
    return `
    <table>
      <tr><td><strong>Prompt:</strong></td><td>${config.label}</td></tr>
      <tr><td><strong>Variable Name:</strong></td><td>${config.name}</td></tr>
      <tr><td><strong>Hint:</strong></td><td>${config.hintText}</td></tr>
      <tr><td><strong>Required:</strong></td><td>${config.required}</td></tr>
      <tr><td><strong>At least:</strong></td><td>${cleanText(config.atLeast)}</td></tr>
      <tr><td><strong>At most:</strong></td><td>${cleanText(config.atMost)}</td></tr>
      <tr><td><strong>Options:</strong></td><td><ul>${options}</ul></td></tr>
    </table>
    <hr/>
    `;
  }

  renderInfo(config) {
    const icon = (this.shadowRoot.querySelector("#icon").innerHTML =
      `<span class="header-text"><mwc-icon>format_list_numbered</mwc-icon><span>`);
    const name = (this.shadowRoot.querySelector("#name").innerHTML =
      `<span class="header-text">${config.name}</span>`);
    return `${icon} ${name} ${config.options.length > 0 ? this.downcast(config) : ""}`;
  }

  renderEdit(config) {
    const action = config.name ? "Edit" : "Add";
    return `
      <h2>${action} Ranking</h2>
      <tangy-form id="tangy-rank">
        <tangy-form-item>
          <template>
            <paper-tabs selected="0">
                <paper-tab>Question</paper-tab>
                <paper-tab>Conditional Display</paper-tab>
                <paper-tab>Validation</paper-tab>
                <paper-tab>Advanced</paper-tab>
            </paper-tabs>
            <iron-pages selected="">
              <div>
                ${this.renderEditCoreAttributes(config)}
                ${this.renderEditQuestionAttributes(config)}
                <tangy-list name="options">
                  <template type="tangy-list/new-item">${optionFields()}</template>
                  ${config.options.length > 0 ? `
                  <template type="tangy-list/initial-items">
                    ${config.options.map((option) => `<tangy-list-item>${optionFields(option)}</tangy-list-item>`).join("")}
                  </template>` : ""}
                </tangy-list>
              </div>
              <div>
                ${this.renderEditConditionalAttributes(config)}
              </div>
              <div>
                <h3>Ranking limits</h3>
                <p>Leave both empty when every option must be ranked.</p>
                <tangy-input name="atLeast" type="number" inner-label="At least" hint-text="Optional. Required ranks at least this many options." value="${cleanText(config.atLeast)}"></tangy-input>
                <tangy-input name="atMost" type="number" inner-label="At most" hint-text="Optional. No more than this many options can be ranked." value="${cleanText(config.atMost)}"></tangy-input>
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
    return {
      ...this.onSubmitCoreAttributes(config, formEl),
      ...this.onSubmitQuestionAttributes(config, formEl),
      ...this.onSubmitConditionalAttributes(config, formEl),
      ...this.onSubmitValidationAttributes(config, formEl),
      ...this.onSubmitAdvancedAttributes(config, formEl),
      ...this.onSubmitUnimplementedAttributes(config, formEl),
      atLeast: formEl.values.atLeast,
      atMost: formEl.values.atMost,
      options: formEl.values.options.map((item) =>
        item.reduce((acc, input) => ({ ...acc, [input.name]: input.value }), {})
      ),
    };
  }
}

window.customElements.define("tangy-rank-widget", TangyRankWidget);
window.tangyFormEditorWidgets.define("tangy-rank-widget", "tangy-rank", TangyRankWidget);
