import { LitElement, css, html, type TemplateResult } from "lit";
import { FrigateStationClient } from "../api/ws-client.js";
import { obsidianThemeStyles } from "../styles/tokens.js";
import type {
  BaseLovelaceCardConfig,
  CameraMetadata,
  HomeAssistant,
} from "../types.js";

export interface EditorSelectOption {
  value: string;
  label: string;
}

/**
 * Shared base class for all Frigate Station Lovelace card visual editors.
 * Handles dynamic camera/label loading via WS, consistent WCAG AAA form controls
 * with >= 48px touch targets, and standard HA `config-changed` event dispatch.
 */
export abstract class FsCardEditorBase<
  TConfig extends BaseLovelaceCardConfig,
> extends LitElement {
  static override properties = {
    hass: { attribute: false },
    config: { state: true },
    cameras: { state: true },
    labels: { state: true },
  };

  declare hass: HomeAssistant | undefined;
  declare protected config: TConfig;
  declare protected cameras: CameraMetadata[];
  declare protected labels: string[];

  private optionsLoaded = false;

  constructor() {
    super();
    this.config = {} as TConfig;
    this.cameras = [];
    this.labels = [];
  }

  setConfig(config: TConfig): void {
    this.config = { ...config };
  }

  override updated(changed: Map<string, unknown>): void {
    if (changed.has("hass") && this.hass && !this.optionsLoaded) {
      void this.loadEditorOptions();
    }
  }

  private async loadEditorOptions(): Promise<void> {
    if (!this.hass) return;
    this.optionsLoaded = true;
    try {
      const cfg = await new FrigateStationClient(this.hass).getConfig();
      this.cameras = cfg.cameras ?? [];
      this.labels = cfg.labels ?? [];
    } catch {
      // Fallback: keep empty lists; manual/default values remain usable.
    }
  }

  protected updateConfig(patch: Partial<TConfig>): void {
    const nextConfig = { ...this.config, ...patch } as TConfig &
      Record<string, unknown>;
    for (const key of Object.keys(nextConfig)) {
      if (nextConfig[key] === undefined || nextConfig[key] === "") {
        delete nextConfig[key];
      }
    }
    this.config = nextConfig;
    this.dispatchEvent(
      new CustomEvent("config-changed", {
        detail: { config: nextConfig },
        bubbles: true,
        composed: true,
      }),
    );
  }

  protected renderTextField(
    key: keyof TConfig & string,
    label: string,
    value: string | undefined,
    placeholder = "",
  ): TemplateResult {
    return html`
      <label class="field-row">
        <span class="field-label">${label}</span>
        <input
          type="text"
          class="field-input"
          name=${key}
          .value=${value ?? ""}
          placeholder=${placeholder}
          @input=${(e: Event) => {
            const target = e.target as HTMLInputElement;
            this.updateConfig({ [key]: target.value } as Partial<TConfig>);
          }}
        />
      </label>
    `;
  }

  protected renderNumberField(
    key: keyof TConfig & string,
    label: string,
    value: number | undefined,
    min: number,
    max: number,
    fallback: number,
  ): TemplateResult {
    return html`
      <label class="field-row">
        <span class="field-label">${label}</span>
        <input
          type="number"
          class="field-input"
          name=${key}
          min=${String(min)}
          max=${String(max)}
          .value=${String(value ?? fallback)}
          @change=${(e: Event) => {
            const target = e.target as HTMLInputElement;
            const parsed = Number(target.value);
            const clamped = Number.isFinite(parsed)
              ? Math.min(max, Math.max(min, Math.round(parsed)))
              : fallback;
            this.updateConfig({ [key]: clamped } as Partial<TConfig>);
          }}
        />
      </label>
    `;
  }

  protected renderSelectField(
    key: keyof TConfig & string,
    label: string,
    value: string | undefined,
    options: EditorSelectOption[],
  ): TemplateResult {
    const current = value ?? "";
    return html`
      <label class="field-row">
        <span class="field-label">${label}</span>
        <select
          class="field-select"
          name=${key}
          .value=${current}
          @change=${(e: Event) => {
            const target = e.target as HTMLSelectElement;
            this.updateConfig({ [key]: target.value } as Partial<TConfig>);
          }}
        >
          ${options.map(
            (opt) => html`
              <option value=${opt.value} ?selected=${opt.value === current}>
                ${opt.label}
              </option>
            `,
          )}
        </select>
      </label>
    `;
  }

  protected renderSwitchField(
    key: keyof TConfig & string,
    label: string,
    checked: boolean,
  ): TemplateResult {
    return html`
      <label class="switch-row">
        <span class="field-label">${label}</span>
        <input
          type="checkbox"
          class="switch-input"
          name=${key}
          .checked=${checked}
          @change=${(e: Event) => {
            const target = e.target as HTMLInputElement;
            this.updateConfig({ [key]: target.checked } as Partial<TConfig>);
          }}
        />
      </label>
    `;
  }

  static override styles = [
    obsidianThemeStyles,
    css`
      :host {
        display: block;
        background: var(--fs-bg-canvas);
        color: var(--fs-text-primary);
        padding: 12px;
        border-radius: var(--fs-radius-md);
      }

      .editor-form {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 4px 0;
      }

      .field-row {
        display: flex;
        flex-direction: column;
        gap: 6px;
      }

      .field-label {
        font-size: 0.84rem;
        font-weight: 600;
        color: var(--fs-text-secondary);
      }

      .field-input,
      .field-select {
        min-block-size: 48px;
        padding: 8px 12px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-glass-border);
        background: var(--fs-bg-elevated);
        color: var(--fs-text-primary);
        font-size: 0.9rem;
      }

      .field-input:focus-visible,
      .field-select:focus-visible,
      .switch-input:focus-visible {
        outline: var(--fs-focus-ring);
        outline-offset: 2px;
      }

      .switch-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        min-block-size: 48px;
        padding: 6px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-elevated);
        cursor: pointer;
      }

      .switch-input {
        inline-size: 24px;
        block-size: 24px;
        accent-color: #34d399;
        cursor: pointer;
      }
    `,
  ];
}
