import { html } from "lit";
import { FsCardEditorBase, type EditorSelectOption } from "./fs-card-editor-base.js";
import type { FrigateCameraCardConfig } from "../types.js";

/**
 * HA Lovelace Visual Editor for <frigate-station-camera-card>.
 */
export class FrigateStationCameraCardEditor extends FsCardEditorBase<FrigateCameraCardConfig> {
  private buildCameraOptions(): EditorSelectOption[] {
    const names = new Set<string>(this.cameras.map((c) => c.name));
    if (this.config.camera) {
      names.add(this.config.camera);
    }
    if (names.size === 0) {
      return [{ value: "", label: "Kamera wählen…" }];
    }
    return [...names].map((name) => ({ value: name, label: name }));
  }

  override render() {
    return html`
      <div class="editor-form">
        ${this.renderSelectField(
          "camera",
          "Kamera",
          this.config.camera,
          this.buildCameraOptions(),
        )}
        ${this.renderTextField(
          "title",
          "Kartentitel (optional)",
          this.config.title,
          "Frigate Station: Kamera",
        )}
        ${this.renderNumberField(
          "limit",
          "Anzahl Aufnahmen / Events",
          this.config.limit,
          1,
          50,
          8,
        )}
        ${this.renderSwitchField(
          "show_ptz",
          "PTZ-Steuerung anzeigen",
          this.config.show_ptz !== false,
        )}
        ${this.renderSwitchField(
          "show_zones",
          "Zonen-Overlay anzeigen",
          this.config.show_zones !== false,
        )}
        ${this.renderSwitchField(
          "show_quick_toggles",
          "Quick-Toggles anzeigen",
          this.config.show_quick_toggles !== false,
        )}
        ${this.renderSwitchField(
          "compact_mobile",
          "Mobile Bottom-Sheet (Hochformat)",
          this.config.compact_mobile !== false,
        )}
      </div>
    `;
  }
}

if (!customElements.get("frigate-station-camera-card-editor")) {
  customElements.define(
    "frigate-station-camera-card-editor",
    FrigateStationCameraCardEditor,
  );
}
