import { LitElement, css, html, nothing } from "lit";
import { obsidianThemeStyles } from "../styles/tokens.js";
import type { CameraMetadata, CameraToggleFeature } from "../types.js";
import {
  handleToolbarFocusin,
  handleToolbarKeydown,
} from "../utils/toolbar-nav.js";

interface FeatureDescriptor {
  label: string;
  icon: string;
  read: (cam: CameraMetadata) => boolean;
}

const FEATURE_META: Record<CameraToggleFeature, FeatureDescriptor> = {
  detect: {
    label: "Detect",
    icon: "◉",
    read: (cam) => cam.detect_enabled,
  },
  record: {
    label: "Record",
    icon: "⏺",
    read: (cam) => cam.record_enabled,
  },
  snapshots: {
    label: "Snapshots",
    icon: "📷",
    read: (cam) => cam.snapshots_enabled,
  },
  audio: {
    label: "Audio",
    icon: "🔊",
    read: (cam) => cam.audio_enabled,
  },
  alerts: {
    label: "Alerts",
    icon: "🔔",
    read: (cam) => Boolean(cam.review_alerts_enabled ?? true),
  },
};

export const ALL_QUICK_TOGGLE_FEATURES: readonly CameraToggleFeature[] = [
  "detect",
  "record",
  "snapshots",
  "audio",
  "alerts",
];

const MQTT_CAMERA_STATE_FEATURE_MAP: Record<string, CameraToggleFeature> = {
  detect: "detect",
  recordings: "record",
  record: "record",
  snapshots: "snapshots",
  audio: "audio",
  review_alerts: "alerts",
  alerts: "alerts",
};

/** Map MQTT camera_state feature names (e.g. "recordings", "review_alerts") to CameraToggleFeature. */
export function mapMqttCameraStateFeature(
  rawFeature: string,
): CameraToggleFeature | null {
  return MQTT_CAMERA_STATE_FEATURE_MAP[rawFeature] ?? null;
}

const FEATURE_FIELD_MAP: Record<CameraToggleFeature, keyof CameraMetadata> = {
  detect: "detect_enabled",
  record: "record_enabled",
  snapshots: "snapshots_enabled",
  audio: "audio_enabled",
  alerts: "review_alerts_enabled",
};

/** Return a shallow copy of CameraMetadata with the toggled feature applied. */
export function applyCameraFeatureToggle(
  camera: CameraMetadata,
  feature: CameraToggleFeature,
  enabled: boolean,
): CameraMetadata {
  const field = FEATURE_FIELD_MAP[feature];
  return { ...camera, [field]: enabled };
}

/**
 * WCAG AAA live quick-toggle bar (Detect, Record, Snapshots, etc.)
 * with optimistic UI, error rollback, and admin RBAC enforcement.
 */
export class FsQuickToggles extends LitElement {
  static override properties = {
    camera: { type: Object },
    isAdmin: { type: Boolean },
    features: { type: Array },
    onToggle: { attribute: false },
    pending: { type: Object, state: true },
    optimistic: { type: Object, state: true },
    errorMessage: { type: String, state: true },
  };

  declare camera: CameraMetadata | null;
  declare isAdmin: boolean;
  declare features: CameraToggleFeature[];
  declare onToggle:
    | ((feature: CameraToggleFeature, enabled: boolean) => Promise<void>)
    | undefined;
  declare private pending: Partial<Record<CameraToggleFeature, boolean>>;
  declare private optimistic: Partial<Record<CameraToggleFeature, boolean>>;
  declare private errorMessage: string | null;

  constructor() {
    super();
    this.camera = null;
    this.isAdmin = false;
    this.features = [...ALL_QUICK_TOGGLE_FEATURES];
    this.onToggle = undefined;
    this.pending = {};
    this.optimistic = {};
    this.errorMessage = null;
  }

  static override styles = [
    obsidianThemeStyles,
    css`
      :host {
        display: block;
      }

      .toggle-bar {
        display: flex;
        flex-wrap: nowrap;
        overflow-x: auto;
        scrollbar-width: none;
        align-items: center;
        gap: 4px;
        padding: 4px 8px;
        background: rgba(10, 14, 22, 0.88);
        border-block-start: 1px solid rgba(255, 255, 255, 0.06);
      }

      .toggle-bar::-webkit-scrollbar {
        display: none;
      }

      .qt-btn {
        display: inline-flex;
        align-items: center;
        justify-content: center;
        gap: 5px;
        min-inline-size: auto;
        min-block-size: 26px;
        padding: 3px 8px;
        border-radius: var(--fs-radius-pill);
        border: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(255, 255, 255, 0.05);
        color: #cbd5e1;
        font-size: 0.72rem;
        font-weight: 600;
        line-height: 1.2;
        cursor: pointer;
        user-select: none;
        white-space: nowrap;
        flex-shrink: 0;
      }

      .qt-dot {
        inline-size: 6px;
        block-size: 6px;
        border-radius: 50%;
        background: #64748b;
        flex-shrink: 0;
      }

      .qt-btn[aria-pressed="true"] {
        background: rgba(16, 185, 129, 0.16);
        border: 1px solid rgba(52, 211, 153, 0.36);
        color: #ecfdf5;
      }

      .qt-btn[aria-pressed="true"] .qt-dot {
        background: #34d399;
      }

      .qt-btn[aria-disabled="true"] {
        opacity: 1;
        background: rgba(15, 23, 42, 0.72);
        border: 1px dashed rgba(100, 116, 139, 0.6);
        color: #94a3b8;
        cursor: not-allowed;
      }

      .qt-btn:focus-visible {
        outline: var(--fs-focus-ring);
        outline-offset: 2px;
      }

      .qt-state {
        font-size: 0.7rem;
        letter-spacing: 0.03em;
      }

      .qt-error {
        padding: 4px 10px;
        background: rgba(69, 10, 10, 0.95);
        color: #fff1f2;
        font-size: 0.76rem;
        font-weight: 600;
        border-block-start: 1px solid #f87171;
      }
    `,
  ];

  private getEffectiveState(feature: CameraToggleFeature): boolean {
    if (!this.camera) return false;
    if (feature in this.optimistic && this.optimistic[feature] !== undefined) {
      return Boolean(this.optimistic[feature]);
    }
    return FEATURE_META[feature].read(this.camera);
  }

  private async handleToggleClick(feature: CameraToggleFeature): Promise<void> {
    if (!this.camera || this.pending[feature]) {
      return;
    }
    if (!this.isAdmin) {
      this.errorMessage = "Nur Administratoren können Kamera-Toggles ändern.";
      return;
    }

    const camName = this.camera.name;
    const prevValue = this.getEffectiveState(feature);
    const nextValue = !prevValue;

    this.errorMessage = null;
    this.optimistic = { ...this.optimistic, [feature]: nextValue };
    this.pending = { ...this.pending, [feature]: true };

    if (!this.onToggle) {
      const nextPending = { ...this.pending };
      delete nextPending[feature];
      this.pending = nextPending;
      this.dispatchEvent(
        new CustomEvent("fs-camera-toggle", {
          detail: { camera: camName, feature, enabled: nextValue },
          bubbles: true,
          composed: true,
        }),
      );
      return;
    }

    try {
      await this.onToggle(feature, nextValue);
      const nextOptimistic = { ...this.optimistic };
      delete nextOptimistic[feature];
      this.optimistic = nextOptimistic;
      this.dispatchEvent(
        new CustomEvent("fs-camera-toggle", {
          detail: { camera: camName, feature, enabled: nextValue },
          bubbles: true,
          composed: true,
        }),
      );
    } catch (err) {
      // Rollback optimistic value on failure
      const nextOptimistic = { ...this.optimistic };
      delete nextOptimistic[feature];
      this.optimistic = nextOptimistic;
      this.errorMessage =
        err instanceof Error
          ? err.message
          : `${FEATURE_META[feature].label}-Toggle fehlgeschlagen.`;
    } finally {
      const nextPending = { ...this.pending };
      delete nextPending[feature];
      this.pending = nextPending;
    }
  }

  override render() {
    if (!this.camera) {
      return nothing;
    }
    const cam = this.camera;

    return html`
      <div
        class="toggle-bar"
        role="toolbar"
        aria-label=${`Schnellschalter ${cam.name}`}
        @keydown=${handleToolbarKeydown}
        @focusin=${handleToolbarFocusin}
      >
        ${this.features.map((feature, idx) => {
          const meta = FEATURE_META[feature];
          const enabled = this.getEffectiveState(feature);
          const isPending = Boolean(this.pending[feature]);
          const stateText = isPending ? "…" : enabled ? "EIN" : "AUS";

          return html`
            <button
              type="button"
              class="qt-btn"
              data-feature=${feature}
              tabindex=${idx === 0 ? "0" : "-1"}
              aria-pressed=${enabled ? "true" : "false"}
              aria-disabled=${!this.isAdmin || isPending ? "true" : "false"}
              aria-label=${`${meta.label} ${stateText} — ${cam.name}`}
              title=${this.isAdmin
                ? `${meta.label} umschalten`
                : `${meta.label} (Admin erforderlich)`}
              @click=${() => {
                void this.handleToggleClick(feature);
              }}
            >
              <span class="qt-dot" aria-hidden="true"></span>
              <span>${meta.label}</span>
              ${isPending ? html`<span class="qt-state">…</span>` : nothing}
            </button>
          `;
        })}
      </div>
      ${this.errorMessage
        ? html`
            <div class="qt-error" role="alert" aria-live="assertive">
              ${this.errorMessage}
            </div>
          `
        : nothing}
    `;
  }
}

if (!customElements.get("fs-quick-toggles")) {
  customElements.define("fs-quick-toggles", FsQuickToggles);
}
