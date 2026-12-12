import { html } from "lit";
import { FsCardEditorBase } from "./fs-card-editor-base.js";
import type { FrigateStatusCardConfig } from "../types.js";

/**
 * HA Lovelace Visual Editor for <frigate-station-status-card>.
 */
export class FrigateStationStatusCardEditor extends FsCardEditorBase<FrigateStatusCardConfig> {
  override render() {
    return html`
      <div class="editor-form">
        ${this.renderTextField(
          "title",
          "Kartentitel",
          this.config.title,
          "Frigate Station Status",
        )}
        ${this.renderNumberField(
          "refresh_interval",
          "Aktualisierungsintervall (Sekunden, 0 = aus)",
          this.config.refresh_interval,
          0,
          300,
          30,
        )}
        ${this.renderSwitchField(
          "show_detectors",
          "Coral TPU / Detektoren anzeigen",
          this.config.show_detectors !== false,
        )}
        ${this.renderSwitchField(
          "show_offline_cameras",
          "Offline-Kamera-Warnung anzeigen",
          this.config.show_offline_cameras !== false,
        )}
        ${this.renderSwitchField(
          "show_camera_table",
          "Kompakte Kamera-Tabelle anzeigen",
          this.config.show_camera_table === true,
        )}
      </div>
    `;
  }
}

if (!customElements.get("frigate-station-status-card-editor")) {
  customElements.define(
    "frigate-station-status-card-editor",
    FrigateStationStatusCardEditor,
  );
}
