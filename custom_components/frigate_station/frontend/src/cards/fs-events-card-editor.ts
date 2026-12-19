import { html } from "lit";
import { FsCardEditorBase, type EditorSelectOption } from "./fs-card-editor-base.js";
import type { FrigateEventsCardConfig } from "../types.js";

/**
 * HA Lovelace Visual Editor for <frigate-station-events-card>.
 */
export class FrigateStationEventsCardEditor extends FsCardEditorBase<FrigateEventsCardConfig> {
  private buildCameraOptions(): EditorSelectOption[] {
    const names = new Set<string>(this.cameras.map((c) => c.name));
    if (this.config.camera) {
      names.add(this.config.camera);
    }
    return [
      { value: "", label: "Alle Kameras" },
      ...[...names].map((name) => ({ value: name, label: name })),
    ];
  }

  private buildLabelOptions(): EditorSelectOption[] {
    const labelSet = new Set<string>(this.labels);
    if (this.config.label) {
      labelSet.add(this.config.label);
    }
    return [
      { value: "", label: "Alle Labels" },
      ...[...labelSet].map((lbl) => ({ value: lbl, label: lbl })),
    ];
  }

  override render() {
    return html`
      <div class="editor-form">
        ${this.renderTextField(
          "title",
          "Kartentitel",
          this.config.title,
          "Letzte Frigate-Ereignisse",
        )}
        ${this.renderSelectField(
          "camera",
          "Kamera-Filter",
          this.config.camera ?? "",
          this.buildCameraOptions(),
        )}
        ${this.renderSelectField(
          "label",
          "Objekt-Label",
          this.config.label ?? "",
          this.buildLabelOptions(),
        )}
        ${this.renderNumberField(
          "limit",
          "Maximale Ereignisse",
          this.config.limit,
          1,
          50,
          6,
        )}
        ${this.renderSwitchField(
          "only_with_clip",
          "Nur Ereignisse mit Video-Clip",
          this.config.only_with_clip === true,
        )}
      </div>
    `;
  }
}

if (!customElements.get("frigate-station-events-card-editor")) {
  customElements.define(
    "frigate-station-events-card-editor",
    FrigateStationEventsCardEditor,
  );
}
