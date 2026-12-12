import { LitElement, css, html, nothing } from "lit";
import { FrigateStationClient, isSafeMediaUrl } from "../api/ws-client.js";
import { obsidianThemeStyles } from "../styles/tokens.js";
import type {
  CameraMetadata,
  DiskPolicyStatus,
  EventFilterState,
  FrigateEvent,
  FrigateReview,
  SemanticSearchType,
} from "../types.js";
import "./fs-export-vault.js";
import {
  formatDateTime,
  formatDuration,
  formatScorePercent,
} from "../utils/format.js";

const CURATED_AUDIO_LABELS = ["bark", "speech", "yell", "fire_alarm"] as const;
const AUDIO_LABEL_SET = new Set<string>(CURATED_AUDIO_LABELS);
const DBFS_THRESHOLDS: ReadonlyArray<{ label: string; value: number | null }> = [
  { label: "Alle", value: null },
  { label: ">= -40 dB", value: -40 },
  { label: ">= -25 dB", value: -25 },
  { label: ">= -15 dB", value: -15 },
];

export interface SanitizedSummary {
  text: string;
  fullText: string;
  truncated: boolean;
}

/**
 * Strip ASCII control characters and normalize whitespace for safe Lit text interpolation.
 */
export function sanitizeSummaryText(
  raw: string | null | undefined,
  maxLen = 240,
): SanitizedSummary {
  if (!raw) {
    return { text: "", fullText: "", truncated: false };
  }
  let cleaned = "";
  for (let i = 0; i < raw.length; i += 1) {
    const code = raw.charCodeAt(i);
    if (code >= 32 && code !== 127) {
      cleaned += raw[i];
    } else if (code === 9 || code === 10 || code === 13) {
      cleaned += " ";
    }
  }
  const fullText = cleaned.replace(/\s+/g, " ").trim();
  if (fullText.length <= maxLen) {
    return { text: fullText, fullText, truncated: false };
  }
  return {
    text: `${fullText.slice(0, maxLen).trimEnd()}…`,
    fullText,
    truncated: true,
  };
}

function createDefaultFilter(): EventFilterState {
  return {
    tab: "all",
    camera: "all",
    label: "all",
    zone: "all",
    subLabel: "all",
    onlyUnreviewed: false,
    onlyWithClip: false,
    searchText: "",
    searchMode: "local",
    semanticSearchType: "thumbnail",
    audioLabels: [],
    minAudioDbfs: null,
    classifications: [],
    faces: [],
    plates: [],
  };
}

/**
 * Overhauled Event & Review Explorer with multi-facet AI filters (Face, LPR, Zone, Label),
 * bulk review actions, and inline <dialog> clip playback (zero Media Browser).
 */
export class FsEventExplorer extends LitElement {
  static override properties = {
    events: { type: Array },
    reviews: { type: Array },
    cameras: { type: Array },
    labels: { type: Array },
    zones: { type: Array },
    isAdmin: { type: Boolean },
    client: { type: Object },
    semanticSearchEnabled: { type: Boolean },
    diskPolicy: { type: Object },
    retentionDays: { type: Number },
    exportVaultRefreshKey: { type: Number },
    initialTab: { type: String },
    filter: { type: Object, state: true },
    activeClipEvent: { type: Object, state: true },
    semanticResults: { type: Array, state: true },
    semanticLoading: { type: Boolean, state: true },
    semanticError: { type: String, state: true },
    expandedDescriptions: { type: Object, state: true },
    filtersExpanded: { type: Boolean, state: true },
  };

  declare events: FrigateEvent[];
  declare reviews: FrigateReview[];
  declare cameras: CameraMetadata[];
  declare labels: string[];
  declare zones: string[];
  declare isAdmin: boolean;
  declare client: FrigateStationClient | null;
  declare semanticSearchEnabled: boolean;
  declare diskPolicy: DiskPolicyStatus | null;
  declare retentionDays: number;
  declare exportVaultRefreshKey: number;
  declare initialTab: EventFilterState["tab"] | null;
  declare private filter: EventFilterState;
  declare private activeClipEvent: FrigateEvent | null;
  declare private semanticResults: FrigateEvent[] | null;
  declare private semanticLoading: boolean;
  declare private semanticError: string | null;
  declare private expandedDescriptions: Record<string, boolean>;
  declare private filtersExpanded: boolean;

  private semanticDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private semanticRequestSeq = 0;

  constructor() {
    super();
    this.events = [];
    this.reviews = [];
    this.cameras = [];
    this.labels = [];
    this.zones = [];
    this.isAdmin = false;
    this.client = null;
    this.semanticSearchEnabled = false;
    this.diskPolicy = null;
    this.retentionDays = 30;
    this.exportVaultRefreshKey = 0;
    this.initialTab = null;
    this.filter = createDefaultFilter();
    this.activeClipEvent = null;
    this.semanticResults = null;
    this.semanticLoading = false;
    this.semanticError = null;
    this.expandedDescriptions = {};
    this.filtersExpanded = false;
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    if (this.semanticDebounceTimer !== null) {
      clearTimeout(this.semanticDebounceTimer);
      this.semanticDebounceTimer = null;
    }
  }

  static override styles = [
    obsidianThemeStyles,
    css`
      :host {
        display: block;
        min-inline-size: 0;
        max-inline-size: 100%;
        overflow-x: hidden;
      }

      .explorer {
        display: flex;
        flex-direction: column;
        gap: 8px;
        min-inline-size: 0;
        max-inline-size: 100%;
      }

      .bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        padding: 8px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
        min-inline-size: 0;
      }

      .bar--primary {
        gap: 6px;
      }

      .primary-controls {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        flex: 1 1 280px;
        min-inline-size: 0;
      }

      .secondary-filters {
        display: flex;
        flex-direction: column;
        gap: 8px;
        padding: 8px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
        min-inline-size: 0;
      }

      .secondary-filters--collapsed {
        display: none;
      }

      .tabs,
      .filters-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        min-inline-size: 0;
      }

      .tabs {
        overflow-x: auto;
        max-inline-size: 100%;
      }

      .search-input,
      .filter-select {
        min-block-size: 36px;
        padding: 6px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-elevated);
        color: var(--fs-text-primary);
        font-size: 0.84rem;
      }

      .search-input {
        min-inline-size: min(200px, 100%);
        flex: 1 1 180px;
      }

      .search-input:focus-visible,
      .filter-select:focus-visible {
        outline: var(--fs-focus-ring);
        outline-offset: 2px;
      }

      .chip-strip {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
        align-items: center;
      }

      .chip-label {
        font-size: 0.78rem;
        font-weight: 700;
        color: var(--fs-text-muted);
        margin-inline-end: 4px;
      }

      .cards-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(min(280px, 100%), 1fr));
        gap: 10px;
      }

      .event-card {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 8px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-hairline);
        background: var(--fs-bg-surface);
        min-inline-size: 0;
      }

      .event-card--alert {
        border-color: rgba(239, 68, 68, 0.55);
      }

      .card-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
        font-size: 0.8rem;
        color: var(--fs-text-secondary);
      }

      .thumb-wrap {
        position: relative;
        aspect-ratio: 16 / 9;
        inline-size: 100%;
        border-radius: var(--fs-radius-sm);
        overflow: clip;
        background: #060a11;
      }

      .thumb {
        display: block;
        inline-size: 100%;
        block-size: 100%;
        object-fit: cover;
      }

      .meta-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
        font-size: 0.86rem;
      }

      .zones-line {
        font-size: 0.8rem;
        color: var(--fs-text-secondary);
      }

      .genai-box {
        display: flex;
        flex-direction: column;
        gap: 6px;
        padding: 8px 10px;
        border-radius: var(--fs-radius-sm);
        background: var(--fs-bg-elevated);
        border: 1px solid var(--fs-border-subtle);
        font-size: 0.82rem;
        color: var(--fs-text-secondary);
        line-height: 1.4;
      }

      .genai-header {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }

      .fs-pill--genai {
        background: #1e1b4b;
        color: #e0e7ff;
        border: 1px solid #6366f1;
        font-weight: 700;
      }

      .fs-pill--audio {
        background: #0f2942;
        color: #bae6fd;
        border: 1px solid #0284c7;
      }

      .fs-pill--similarity {
        background: #064e3b;
        color: #d1fae5;
        border: 1px solid #10b981;
      }

      .hint-text {
        font-size: 0.78rem;
        color: var(--fs-text-muted);
      }

      .status-banner {
        padding: 10px 12px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-elevated);
        font-size: 0.85rem;
        color: var(--fs-text-secondary);
      }

      .status-banner--error {
        border-color: rgba(239, 68, 68, 0.65);
        color: #fecaca;
      }

      .facets-grid {
        display: flex;
        flex-direction: column;
        gap: 8px;
        inline-size: 100%;
      }

      .card-actions {
        margin-block-start: auto;
        display: flex;
        flex-wrap: wrap;
        gap: 8px;
      }

      .empty-state {
        padding: 32px;
        text-align: center;
        border-radius: var(--fs-radius-md);
        border: 1px dashed var(--fs-border-subtle);
        color: var(--fs-text-secondary);
      }

      dialog.clip-dialog {
        max-inline-size: min(920px, 94dvw);
        inline-size: 100%;
        padding: 0;
        border-radius: var(--fs-radius-lg);
        border: 1px solid var(--fs-glass-border);
        background: var(--fs-bg-surface);
        color: var(--fs-text-primary);
      }

      dialog.clip-dialog::backdrop {
        background: rgba(2, 6, 23, 0.82);
        -webkit-backdrop-filter: blur(6px);
        backdrop-filter: blur(6px);
      }

      .dialog-inner {
        display: flex;
        flex-direction: column;
        gap: 12px;
        padding: 16px;
      }

      .dialog-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .dialog-video {
        display: block;
        inline-size: 100%;
        aspect-ratio: 16 / 9;
        border-radius: var(--fs-radius-sm);
        background: #000;
      }
    `,
  ];

  private get availableSubLabels(): string[] {
    const set = new Set<string>();
    for (const ev of this.events) {
      if (ev.sub_label) set.add(ev.sub_label);
    }
    return Array.from(set).sort();
  }

  private get unreviewedReviews(): FrigateReview[] {
    return this.reviews.filter((r) => !r.has_been_reviewed);
  }

  private isEventAlert(ev: FrigateEvent): boolean {
    if (ev.label === "person") return true;
    return this.reviews.some(
      (r) =>
        r.severity === "alert" &&
        r.camera === ev.camera &&
        Math.abs(r.start_time - ev.start_time) <= 15,
    );
  }

  private isEventUnreviewed(ev: FrigateEvent): boolean {
    return this.reviews.some(
      (r) =>
        !r.has_been_reviewed &&
        r.camera === ev.camera &&
        Math.abs(r.start_time - ev.start_time) <= 20,
    );
  }

  private get availableAudioLabels(): string[] {
    const set = new Set<string>(CURATED_AUDIO_LABELS);
    for (const ev of this.events) {
      if (ev.event_type === "audio" && ev.label) {
        set.add(ev.label);
      }
    }
    return Array.from(set);
  }

  private get availableClassifications(): string[] {
    const knownFaces = new Set(this.availableFaces);
    const knownPlates = new Set(this.availablePlates);
    const set = new Set<string>();
    for (const ev of this.events) {
      for (const attr of ev.attributes ?? []) {
        if (attr && !knownFaces.has(attr) && !knownPlates.has(attr)) {
          set.add(attr);
        }
      }
    }
    return Array.from(set);
  }

  private get availableFaces(): string[] {
    const set = new Set<string>();
    for (const ev of this.events) {
      if ((ev.label === "person" || ev.label === "face") && ev.sub_label) {
        set.add(ev.sub_label);
      }
    }
    return Array.from(set);
  }

  private get availablePlates(): string[] {
    const set = new Set<string>();
    for (const ev of this.events) {
      if ((ev.label === "car" || ev.label === "license_plate") && ev.sub_label) {
        set.add(ev.sub_label);
      }
    }
    return Array.from(set);
  }

  private get filteredEvents(): FrigateEvent[] {
    const sourceEvents =
      this.filter.searchMode === "semantic" && this.semanticResults !== null
        ? this.semanticResults
        : this.events;
    const q =
      this.filter.searchMode === "local"
        ? this.filter.searchText.trim().toLowerCase()
        : "";
    const audioFilter = this.filter.audioLabels.map((v) => v.toLowerCase());
    const classFilter = this.filter.classifications.map((v) => v.toLowerCase());
    const faceFilter = this.filter.faces.map((v) => v.toLowerCase());
    const plateFilter = this.filter.plates.map((v) => v.toLowerCase());

    return sourceEvents.filter((ev) => {
      const isAlert = this.isEventAlert(ev);
      if (this.filter.tab === "alerts" && !isAlert) return false;
      if (this.filter.tab === "detections" && isAlert) return false;
      if (this.filter.camera !== "all" && ev.camera !== this.filter.camera) return false;
      if (this.filter.label !== "all" && ev.label !== this.filter.label) return false;
      if (this.filter.zone !== "all" && !ev.zones.includes(this.filter.zone)) return false;
      if (this.filter.subLabel !== "all" && ev.sub_label !== this.filter.subLabel) {
        return false;
      }
      if (this.filter.onlyWithClip && !ev.has_clip) return false;
      if (this.filter.onlyUnreviewed && !this.isEventUnreviewed(ev)) return false;

      if (audioFilter.length > 0) {
        const isAudio =
          ev.event_type === "audio" || AUDIO_LABEL_SET.has(ev.label.toLowerCase());
        if (!isAudio || !audioFilter.includes(ev.label.toLowerCase())) {
          return false;
        }
      }

      if (this.filter.minAudioDbfs !== null) {
        if (
          typeof ev.audio_dbfs !== "number" ||
          !Number.isFinite(ev.audio_dbfs) ||
          ev.audio_dbfs < this.filter.minAudioDbfs
        ) {
          return false;
        }
      }

      const evTokens = [
        ev.label,
        ev.sub_label ?? "",
        ...(ev.attributes ?? []),
      ]
        .filter(Boolean)
        .map((t) => t.toLowerCase());

      if (
        classFilter.length > 0 &&
        !classFilter.some((c) => evTokens.includes(c))
      ) {
        return false;
      }

      const recognitionTokens = [ev.sub_label ?? "", ...(ev.attributes ?? [])]
        .filter(Boolean)
        .map((t) => t.toLowerCase());

      if (
        faceFilter.length > 0 &&
        !faceFilter.some((f) => recognitionTokens.includes(f))
      ) {
        return false;
      }

      if (
        plateFilter.length > 0 &&
        !plateFilter.some((p) => recognitionTokens.includes(p))
      ) {
        return false;
      }

      if (q) {
        const haystack = [
          ev.camera,
          ev.label,
          ev.sub_label ?? "",
          ev.description ?? "",
          ...(ev.attributes ?? []),
          ...ev.zones,
        ]
          .join(" ")
          .toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }

  private updateFilter(patch: Partial<EventFilterState>): void {
    this.filter = { ...this.filter, ...patch };
  }

  private toggleFacetValue(
    key: "audioLabels" | "classifications" | "faces" | "plates",
    value: string,
  ): void {
    const current = this.filter[key];
    const next = current.includes(value)
      ? current.filter((item) => item !== value)
      : [...current, value];
    this.updateFilter({ [key]: next });
  }

  private resetAllFilters(): void {
    if (this.semanticDebounceTimer !== null) {
      clearTimeout(this.semanticDebounceTimer);
      this.semanticDebounceTimer = null;
    }
    this.semanticRequestSeq += 1;
    this.filter = createDefaultFilter();
    this.semanticResults = null;
    this.semanticLoading = false;
    this.semanticError = null;
  }

  private setSearchMode(mode: "local" | "semantic"): void {
    if (mode === "semantic" && !this.semanticSearchEnabled) return;
    if (mode === "local") {
      if (this.semanticDebounceTimer !== null) {
        clearTimeout(this.semanticDebounceTimer);
        this.semanticDebounceTimer = null;
      }
      this.semanticRequestSeq += 1;
      this.semanticResults = null;
      this.semanticLoading = false;
      this.semanticError = null;
      this.updateFilter({ searchMode: "local" });
      return;
    }
    this.updateFilter({ searchMode: "semantic" });
    if (this.filter.searchText.trim()) {
      void this.executeSemanticSearch();
    }
  }

  private scheduleSemanticSearch(): void {
    if (this.semanticDebounceTimer !== null) {
      clearTimeout(this.semanticDebounceTimer);
    }
    this.semanticDebounceTimer = setTimeout(() => {
      this.semanticDebounceTimer = null;
      void this.executeSemanticSearch();
    }, 300);
  }

  async executeSemanticSearch(): Promise<void> {
    if (this.filter.searchMode !== "semantic" || !this.semanticSearchEnabled) {
      return;
    }
    const query = this.filter.searchText.trim();
    if (!query) {
      this.semanticResults = null;
      this.semanticError = null;
      this.semanticLoading = false;
      return;
    }
    if (!this.client) {
      this.emit("fs-semantic-search", {
        query,
        searchType: this.filter.semanticSearchType,
      });
      return;
    }
    const seq = ++this.semanticRequestSeq;
    this.semanticLoading = true;
    this.semanticError = null;
    try {
      const response = await this.client.searchSemantic({
        query,
        search_type: this.filter.semanticSearchType,
        cameras: this.filter.camera !== "all" ? [this.filter.camera] : undefined,
        labels: this.filter.label !== "all" ? [this.filter.label] : undefined,
        zones: this.filter.zone !== "all" ? [this.filter.zone] : undefined,
        sub_labels:
          this.filter.subLabel !== "all" ? [this.filter.subLabel] : undefined,
      });
      if (seq !== this.semanticRequestSeq) return;
      this.semanticResults = response.results;
    } catch (err) {
      if (seq !== this.semanticRequestSeq) return;
      this.semanticError =
        err instanceof Error ? err.message : "Semantische Suche fehlgeschlagen";
    } finally {
      if (seq === this.semanticRequestSeq) {
        this.semanticLoading = false;
      }
    }
  }

  private async openClipDialog(ev: FrigateEvent): Promise<void> {
    this.activeClipEvent = ev;
    await this.updateComplete;
    const dialog = this.renderRoot.querySelector("dialog.clip-dialog") as
      | HTMLDialogElement
      | null;
    if (!dialog) return;
    if (typeof dialog.showModal === "function") {
      if (!dialog.open) dialog.showModal();
    } else {
      dialog.setAttribute("open", "");
    }
  }

  private closeClipDialog(): void {
    const dialog = this.renderRoot.querySelector("dialog.clip-dialog") as
      | HTMLDialogElement
      | null;
    if (dialog) {
      if (typeof dialog.close === "function" && dialog.open) {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
    this.activeClipEvent = null;
  }

  public openExportsTab(): void {
    this.updateFilter({ tab: "exports" });
  }

  override willUpdate(changed: Map<string, unknown>): void {
    if (changed.has("initialTab") && this.initialTab) {
      this.filter = { ...this.filter, tab: this.initialTab };
    }
  }

  private emit(name: string, detail: Record<string, unknown>): void {
    this.dispatchEvent(
      new CustomEvent(name, { detail, bubbles: true, composed: true }),
    );
  }

  private get activeSecondaryFilterCount(): number {
    let count = 0;
    if (this.filter.searchMode === "semantic") count += 1;
    if (this.filter.camera !== "all") count += 1;
    if (this.filter.zone !== "all") count += 1;
    if (this.filter.label !== "all") count += 1;
    if (this.filter.subLabel !== "all") count += 1;
    if (this.filter.onlyUnreviewed) count += 1;
    if (this.filter.onlyWithClip) count += 1;
    count += this.filter.audioLabels.length;
    if (this.filter.minAudioDbfs !== null) count += 1;
    count += this.filter.classifications.length;
    count += this.filter.faces.length;
    count += this.filter.plates.length;
    return count;
  }

  override render() {
    const filtered = this.filteredEvents;
    const unreviewedCount = this.unreviewedReviews.length;
    const alertCount = this.events.filter((e) => this.isEventAlert(e)).length;
    const detectionCount = this.events.length - alertCount;
    const activeFilterCount = this.activeSecondaryFilterCount;

    return html`
      <div class="explorer">
        <div class="bar bar--primary">
          <div class="tabs fs-segmented" role="tablist" aria-label="Ereignis-Kategorien">
            <button
              type="button"
              role="tab"
              class="fs-segmented__btn"
              aria-selected=${this.filter.tab === "alerts" ? "true" : "false"}
              @click=${() => this.updateFilter({ tab: "alerts" })}
            >
              Alerts (${alertCount})
            </button>
            <button
              type="button"
              role="tab"
              class="fs-segmented__btn"
              aria-selected=${this.filter.tab === "detections" ? "true" : "false"}
              @click=${() => this.updateFilter({ tab: "detections" })}
            >
              Detections (${detectionCount})
            </button>
            <button
              type="button"
              role="tab"
              class="fs-segmented__btn"
              aria-selected=${this.filter.tab === "all" ? "true" : "false"}
              @click=${() => this.updateFilter({ tab: "all" })}
            >
              Alle Events (${this.events.length})
            </button>
            <button
              type="button"
              role="tab"
              class="fs-segmented__btn"
              aria-selected=${this.filter.tab === "exports" ? "true" : "false"}
              @click=${() => this.updateFilter({ tab: "exports" })}
            >
              Export-Tresor
            </button>
          </div>

          ${this.filter.tab === "exports"
            ? nothing
            : html`<div class="primary-controls">
                <input
                  type="search"
                  class="search-input"
                  aria-label="Ereignisse durchsuchen"
                  placeholder=${this.filter.searchMode === "semantic"
                    ? "Semantische Suche (z. B. rotes Auto vor Einfahrt)..."
                    : "Suche nach Person, Kennzeichen, Zone..."}
                  .value=${this.filter.searchText}
                  @input=${(e: Event) => {
                    this.updateFilter({
                      searchText: (e.target as HTMLInputElement).value,
                    });
                    if (this.filter.searchMode === "semantic") {
                      this.scheduleSemanticSearch();
                    }
                  }}
                  @keydown=${(e: KeyboardEvent) => {
                    if (e.key === "Enter" && this.filter.searchMode === "semantic") {
                      e.preventDefault();
                      if (this.semanticDebounceTimer !== null) {
                        clearTimeout(this.semanticDebounceTimer);
                        this.semanticDebounceTimer = null;
                      }
                      void this.executeSemanticSearch();
                    }
                  }}
                />

                ${this.filter.searchMode === "semantic"
                  ? html`
                      <button
                        type="button"
                        class="fs-btn fs-btn--primary fs-btn--subtle"
                        ?disabled=${this.semanticLoading || !this.filter.searchText.trim()}
                        @click=${() => void this.executeSemanticSearch()}
                      >
                        ${this.semanticLoading ? "Suche…" : "Suchen"}
                      </button>
                    `
                  : nothing}

                <button
                  type="button"
                  class="fs-btn fs-btn--subtle"
                  aria-expanded=${this.filtersExpanded ? "true" : "false"}
                  aria-pressed=${this.filtersExpanded ? "true" : "false"}
                  @click=${() => {
                    this.filtersExpanded = !this.filtersExpanded;
                  }}
                >
                  Filter${activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}
                </button>

                ${unreviewedCount > 0
                  ? html`
                      <button
                        type="button"
                        class="fs-btn fs-btn--primary fs-btn--subtle"
                        @click=${() =>
                          this.emit("fs-mark-reviewed", {
                            reviewIds: this.unreviewedReviews.map((r) => r.id),
                          })}
                      >
                        ✓ Alle ${unreviewedCount} als geprüft markieren
                      </button>
                    `
                  : nothing}
              </div>`}
        </div>

        ${this.filter.tab === "exports"
          ? nothing
          : html`<div class="secondary-filters ${this.filtersExpanded ? "" : "secondary-filters--collapsed"}">
            <div class="filters-row">
              <div class="chip-strip" role="group" aria-label="Suchmodus">
                <button
                  type="button"
                  class="fs-chip"
                  aria-pressed=${this.filter.searchMode === "local" ? "true" : "false"}
                  @click=${() => this.setSearchMode("local")}
                >
                  Lokal
                </button>
                <button
                  type="button"
                  class="fs-chip"
                  ?disabled=${!this.semanticSearchEnabled}
                  aria-pressed=${this.filter.searchMode === "semantic" ? "true" : "false"}
                  @click=${() => this.setSearchMode("semantic")}
                >
                  Semantisch
                </button>
                ${!this.semanticSearchEnabled
                  ? html`<span class="hint-text">Semantische Suche in Frigate deaktiviert</span>`
                  : nothing}
              </div>

              ${this.filter.searchMode === "semantic"
                ? html`
                    <select
                      class="filter-select"
                      aria-label="Semantischer Suchtyp"
                      .value=${this.filter.semanticSearchType}
                      @change=${(e: Event) => {
                        const nextType = (e.target as HTMLSelectElement)
                          .value as SemanticSearchType;
                        this.updateFilter({ semanticSearchType: nextType });
                        if (this.filter.searchText.trim()) {
                          void this.executeSemanticSearch();
                        }
                      }}
                    >
                      <option value="thumbnail">CLIP (Bildähnlichkeit)</option>
                      <option value="description">GenAI (Beschreibung)</option>
                    </select>
                  `
                : nothing}
            </div>

            <div class="filters-row">
              <label class="chip-label" for="fs-cam-filter">Kamera</label>
              <select
                id="fs-cam-filter"
                class="filter-select"
                .value=${this.filter.camera}
                @change=${(e: Event) =>
                  this.updateFilter({
                    camera: (e.target as HTMLSelectElement).value,
                  })}
              >
                <option value="all">Alle Kameras</option>
                ${this.cameras.map(
                  (cam) => html`<option value=${cam.name}>${cam.name}</option>`,
                )}
              </select>

              <label class="chip-label" for="fs-zone-filter">Zone</label>
              <select
                id="fs-zone-filter"
                class="filter-select"
                .value=${this.filter.zone}
                @change=${(e: Event) =>
                  this.updateFilter({
                    zone: (e.target as HTMLSelectElement).value,
                  })}
              >
                <option value="all">Alle Zonen</option>
                ${this.zones.map(
                  (z) => html`<option value=${z}>${z}</option>`,
                )}
              </select>

              <button
                type="button"
                class="fs-chip"
                aria-pressed=${this.filter.onlyUnreviewed ? "true" : "false"}
                @click=${() =>
                  this.updateFilter({ onlyUnreviewed: !this.filter.onlyUnreviewed })}
              >
                Nur Ungeprüfte
              </button>

              <button
                type="button"
                class="fs-chip"
                aria-pressed=${this.filter.onlyWithClip ? "true" : "false"}
                @click=${() =>
                  this.updateFilter({ onlyWithClip: !this.filter.onlyWithClip })}
              >
                Nur mit Clip
              </button>
              <button
                type="button"
                class="fs-chip"
                @click=${() => this.resetAllFilters()}
              >
                Filter zurücksetzen
              </button>
            </div>

            <div class="facets-grid">
              <div class="chip-strip">
                <span class="chip-label">Objekt:</span>
                <button
                  type="button"
                  class="fs-chip"
                  aria-pressed=${this.filter.label === "all" ? "true" : "false"}
                  @click=${() => this.updateFilter({ label: "all" })}
                >
                  Alle
                </button>
                ${this.labels.map(
                  (lbl) => html`
                    <button
                      type="button"
                      class="fs-chip"
                      aria-pressed=${this.filter.label === lbl ? "true" : "false"}
                      @click=${() =>
                        this.updateFilter({
                          label: this.filter.label === lbl ? "all" : lbl,
                        })}
                    >
                      ${lbl}
                    </button>
                  `,
                )}

                ${this.availableSubLabels.length > 0
                  ? html`
                      <span class="chip-label">Sub-Label:</span>
                      ${this.availableSubLabels.map(
                        (sub) => html`
                          <button
                            type="button"
                            class="fs-chip"
                            aria-pressed=${this.filter.subLabel === sub ? "true" : "false"}
                            @click=${() =>
                              this.updateFilter({
                                subLabel: this.filter.subLabel === sub ? "all" : sub,
                              })}
                          >
                            ${sub}
                          </button>
                        `,
                      )}
                    `
                  : nothing}
              </div>

              <div class="chip-strip" role="group" aria-label="Audio-Facettenfilter">
                <span class="chip-label">Audio:</span>
                ${this.availableAudioLabels.map(
                  (audio) => html`
                    <button
                      type="button"
                      class="fs-chip"
                      aria-pressed=${this.filter.audioLabels.includes(audio) ? "true" : "false"}
                      @click=${() => this.toggleFacetValue("audioLabels", audio)}
                    >
                      ${audio}
                    </button>
                  `,
                )}
                <span class="chip-label">dB-Pegel:</span>
                ${DBFS_THRESHOLDS.map(
                  (th) => html`
                    <button
                      type="button"
                      class="fs-chip"
                      aria-pressed=${this.filter.minAudioDbfs === th.value ? "true" : "false"}
                      @click=${() => this.updateFilter({ minAudioDbfs: th.value })}
                    >
                      ${th.label}
                    </button>
                  `,
                )}
              </div>

              <div class="chip-strip" role="group" aria-label="KI-Facettenfilter">
                <span class="chip-label">Klassifikation:</span>
                ${this.availableClassifications.map(
                  (cls) => html`
                    <button
                      type="button"
                      class="fs-chip"
                      aria-pressed=${this.filter.classifications.includes(cls) ? "true" : "false"}
                      @click=${() => this.toggleFacetValue("classifications", cls)}
                    >
                      ${cls}
                    </button>
                  `,
                )}

                <span class="chip-label">Face:</span>
                ${this.availableFaces.map(
                  (face) => html`
                    <button
                      type="button"
                      class="fs-chip"
                      aria-pressed=${this.filter.faces.includes(face) ? "true" : "false"}
                      @click=${() => this.toggleFacetValue("faces", face)}
                    >
                      ${face}
                    </button>
                  `,
                )}

                <span class="chip-label">LPR:</span>
                ${this.availablePlates.map(
                  (plate) => html`
                    <button
                      type="button"
                      class="fs-chip"
                      aria-pressed=${this.filter.plates.includes(plate) ? "true" : "false"}
                      @click=${() => this.toggleFacetValue("plates", plate)}
                    >
                      ${plate}
                    </button>
                  `,
                )}
              </div>
            </div>
          </div>`}

        ${this.filter.tab === "exports"
          ? html`
              <fs-export-vault
                .client=${this.client}
                .isAdmin=${this.isAdmin}
                .diskPolicy=${this.diskPolicy}
                .retentionDays=${this.retentionDays}
                .refreshKey=${this.exportVaultRefreshKey}
              ></fs-export-vault>
            `
          : html`
              ${this.semanticLoading
                ? html`<div class="status-banner" role="status">Semantische Suche läuft…</div>`
                : nothing}
              ${this.semanticError
                ? html`<div class="status-banner status-banner--error" role="alert">${this.semanticError}</div>`
                : nothing}

              ${filtered.length === 0
                ? html`
                    <div class="empty-state">
                      Keine Ereignisse für die aktiven Filter gefunden.
                    </div>
                  `
                : html`
                    <div class="cards-grid">
                      ${filtered.map((ev) => this.renderEventCard(ev))}
                    </div>
                  `}
            `}

        <dialog
          class="clip-dialog"
          aria-label="Ereignis-Clip Wiedergabe"
          @click=${(e: MouseEvent) => {
            if (e.target === e.currentTarget) this.closeClipDialog();
          }}
          @close=${() => {
            this.activeClipEvent = null;
          }}
        >
          ${this.renderClipDialogContent()}
        </dialog>
      </div>
    `;
  }

  private renderEventCard(ev: FrigateEvent) {
    const isAlert = this.isEventAlert(ev);
    const thumbUrl =
      isSafeMediaUrl(ev.snapshot_url) ?? isSafeMediaUrl(ev.thumbnail_url);
    const confidence = formatScorePercent(ev.top_score || ev.score);
    const matchingReview = this.reviews.find(
      (r) =>
        !r.has_been_reviewed &&
        r.camera === ev.camera &&
        Math.abs(r.start_time - ev.start_time) <= 20,
    );

    const summary = sanitizeSummaryText(ev.description);
    const isExpanded = Boolean(this.expandedDescriptions[ev.id]);
    const similarityPct =
      typeof ev.search_distance === "number" && Number.isFinite(ev.search_distance)
        ? Math.round(Math.max(0, Math.min(1, 1 - ev.search_distance)) * 100)
        : null;

    return html`
      <article class="event-card ${isAlert ? "event-card--alert" : ""}">
        <div class="card-head">
          <span class="fs-pill ${isAlert ? "fs-pill--alert" : "fs-pill--detection"}">
            ${isAlert ? "ALERT" : "DETECT"} · ${ev.camera}
          </span>
          <span>${formatDateTime(ev.start_time)}</span>
        </div>

        <div class="thumb-wrap">
          ${thumbUrl
            ? html`
                <img
                  class="thumb"
                  src=${thumbUrl}
                  loading="lazy"
                  alt=${`${ev.label} auf ${ev.camera}`}
                />
              `
            : nothing}
        </div>

        <div class="meta-row">
          <span class="fs-pill">
            ${ev.sub_label ? `${ev.sub_label} (${ev.label})` : ev.label}
            ${confidence ? ` · ${confidence}` : ""}
          </span>
          ${ev.event_type === "audio" || ev.audio_dbfs != null
            ? html`
                <span class="fs-pill fs-pill--audio">
                  🔊 ${ev.label}${typeof ev.audio_dbfs === "number" ? ` · ${ev.audio_dbfs.toFixed(1)} dBFS` : ""}
                </span>
              `
            : nothing}
          ${(ev.attributes ?? []).map(
            (attr) => html`<span class="fs-pill">${attr}</span>`,
          )}
          ${similarityPct !== null
            ? html`
                <span class="fs-pill fs-pill--similarity">
                  Ähnlichkeit ${similarityPct} %${ev.search_source ? ` · ${ev.search_source}` : ""}
                </span>
              `
            : nothing}
          <span class="fs-pill">⏱ ${formatDuration(ev.start_time, ev.end_time)}</span>
          ${ev.retain_indefinitely
            ? html`<span class="fs-pill fs-pill--live">📌 Geschützt</span>`
            : nothing}
        </div>

        ${ev.zones.length > 0
          ? html`
              <div class="zones-line">
                Zonen: ${ev.zones.join(" → ")}
              </div>
            `
          : nothing}

        ${summary.fullText
          ? html`
              <div class="genai-box">
                <div class="genai-header">
                  <span class="fs-pill fs-pill--genai" aria-label="KI-Zusammenfassung">GenAI</span>
                  ${summary.truncated
                    ? html`
                        <button
                          type="button"
                          class="fs-btn fs-btn--compact"
                          @click=${() => {
                            this.expandedDescriptions = {
                              ...this.expandedDescriptions,
                              [ev.id]: !isExpanded,
                            };
                          }}
                        >
                          ${isExpanded ? "Weniger" : "Mehr anzeigen"}
                        </button>
                      `
                    : nothing}
                </div>
                <span>${isExpanded ? summary.fullText : summary.text}</span>
              </div>
            `
          : nothing}

        <div class="card-actions">
          <button
            type="button"
            class="fs-btn fs-btn--compact fs-btn--primary"
            @click=${() => this.openClipDialog(ev)}
          >
            ▶ ${ev.has_clip ? "Clip" : "Ansicht"}
          </button>

          <button
            type="button"
            class="fs-btn fs-btn--compact"
            @click=${() =>
              this.emit("fs-play-in-monitor", { event: ev })}
          >
            📺 Im Player
          </button>

          <button
            type="button"
            class="fs-btn fs-btn--compact"
            aria-pressed=${ev.retain_indefinitely ? "true" : "false"}
            @click=${() =>
              this.emit("fs-retain-event", {
                eventId: ev.id,
                retain: !ev.retain_indefinitely,
              })}
          >
            📌 ${ev.retain_indefinitely ? "Behalten" : "Merken"}
          </button>

          ${matchingReview
            ? html`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact"
                  @click=${() =>
                    this.emit("fs-mark-reviewed", {
                      reviewIds: [matchingReview.id],
                    })}
                >
                  ✓ Geprüft
                </button>
              `
            : nothing}

          ${this.isAdmin
            ? html`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact fs-btn--danger"
                  aria-label=${`Ereignis ${ev.id} löschen`}
                  @click=${() =>
                    this.emit("fs-delete-event", { eventId: ev.id })}
                >
                  🗑
                </button>
              `
            : nothing}
        </div>
      </article>
    `;
  }

  private renderClipDialogContent() {
    const ev = this.activeClipEvent;
    if (!ev) return nothing;
    const clipUrl = isSafeMediaUrl(ev.clip_url);
    const snapUrl =
      isSafeMediaUrl(ev.snapshot_url) ?? isSafeMediaUrl(ev.thumbnail_url);

    return html`
      <div class="dialog-inner">
        <div class="dialog-head">
          <div>
            <strong>${ev.camera}</strong> · ${ev.sub_label ?? ev.label} ·
            ${formatDateTime(ev.start_time)}
          </div>
          <button
            type="button"
            class="fs-btn fs-btn--compact"
            @click=${() => this.closeClipDialog()}
          >
            ✕ Schließen
          </button>
        </div>

        ${clipUrl
          ? html`
              <video
                class="dialog-video"
                controls
                autoplay
                playsinline
                poster=${snapUrl ?? ""}
                src=${clipUrl}
              ></video>
            `
          : snapUrl
            ? html`<img class="dialog-video" src=${snapUrl} alt=${ev.camera} />`
            : html`<div class="empty-state">Kein Clip verfügbar.</div>`}

        ${(() => {
          const dialogSummary = sanitizeSummaryText(ev.description, 480);
          return dialogSummary.fullText
            ? html`
                <div class="genai-box">
                  <div class="genai-header">
                    <span class="fs-pill fs-pill--genai" aria-label="KI-Zusammenfassung">GenAI</span>
                  </div>
                  <span>${dialogSummary.fullText}</span>
                </div>
              `
            : nothing;
        })()}
      </div>
    `;
  }
}

if (!customElements.get("fs-event-explorer")) {
  customElements.define("fs-event-explorer", FsEventExplorer);
}
