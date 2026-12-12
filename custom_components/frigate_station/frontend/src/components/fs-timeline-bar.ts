import { LitElement, css, html, nothing } from "lit";
import { obsidianThemeStyles } from "../styles/tokens.js";
import type {
  FrigateEvent,
  PlaybackRateOption,
  RecordingSegment,
  ZoomWindowMinutes,
} from "../types.js";
import { formatTime } from "../utils/format.js";
import {
  ZOOM_WINDOWS_SEC,
  clampTimestamp,
  computeTimeTicks,
  timestampToX,
  xToTimestamp,
} from "../utils/timeline-math.js";
import {
  handleToolbarFocusin,
  handleToolbarKeydown,
} from "../utils/toolbar-nav.js";

const ZOOM_OPTIONS: readonly { minutes: ZoomWindowMinutes; label: string }[] = [
  { minutes: 15, label: "15m" },
  { minutes: 60, label: "1h" },
  { minutes: 360, label: "6h" },
  { minutes: 1440, label: "24h" },
];

const RATE_OPTIONS: readonly PlaybackRateOption[] = [0.5, 1, 2, 4];
const MIN_EXPORT_DURATION_SECONDS = 1;
const MAX_EXPORT_DURATION_SECONDS = 3600;
const EXPORT_HANDLE_HIT_PX = 10;

/**
 * Dual-Layer Canvas 24/7 timeline bar with multi-camera swimlanes, rAF-coalesced
 * playhead scrubbing (< 16 ms frame budget), 180 ms seek debounce, speed/pause/coupling
 * controls, and direct Return-to-Live reset.
 */
export class FsTimelineBar extends LitElement {
  static override properties = {
    segments: { type: Array },
    segmentsByCamera: { type: Object },
    cameras: { type: Array },
    events: { type: Array },
    currentTimestamp: { type: Number },
    windowStart: { type: Number },
    windowEnd: { type: Number },
    isLive: { type: Boolean },
    paused: { type: Boolean },
    playbackRate: { type: Number },
    coupled: { type: Boolean },
    zoomMinutes: { type: Number },
    cameraName: { type: String },
    exportsBlocked: { type: Boolean },
    diskPolicyMessage: { type: String },
    exportSelectionActive: { type: Boolean },
    exportStartTs: { type: Number },
    exportEndTs: { type: Number },
    exportLimitHint: { type: String, state: true },
  };

  declare segments: RecordingSegment[];
  declare segmentsByCamera: Record<string, RecordingSegment[]>;
  declare cameras: string[];
  declare events: FrigateEvent[];
  declare currentTimestamp: number;
  declare windowStart: number | null;
  declare windowEnd: number | null;
  declare isLive: boolean;
  declare paused: boolean;
  declare playbackRate: PlaybackRateOption;
  declare coupled: boolean;
  declare zoomMinutes: ZoomWindowMinutes;
  declare cameraName: string;
  declare exportsBlocked: boolean;
  declare diskPolicyMessage: string;
  declare exportSelectionActive: boolean;
  declare exportStartTs: number | null;
  declare exportEndTs: number | null;
  declare private exportLimitHint: string | null;

  private dragging = false;
  private dragMode: "playhead" | "export-start" | "export-end" = "playhead";
  private previewTimestamp: number | null = null;
  private hoverX: number | null = null;
  private viewportWidth = 600;
  private viewportHeight = 68;
  private dpr = 1;
  private staticCanvas: HTMLCanvasElement | null = null;
  private staticDirty = true;
  private rafId: number | null = null;
  private seekDebounceTimer: ReturnType<typeof setTimeout> | null = null;
  private resizeObserver: ResizeObserver | null = null;

  constructor() {
    super();
    this.segments = [];
    this.segmentsByCamera = {};
    this.cameras = [];
    this.events = [];
    this.currentTimestamp = Math.floor(Date.now() / 1000);
    this.windowStart = null;
    this.windowEnd = null;
    this.isLive = true;
    this.paused = false;
    this.playbackRate = 1;
    this.coupled = true;
    this.zoomMinutes = 60;
    this.cameraName = "";
    this.exportsBlocked = false;
    this.diskPolicyMessage = "";
    this.exportSelectionActive = false;
    this.exportStartTs = null;
    this.exportEndTs = null;
    this.exportLimitHint = null;
  }

  static override styles = [
    obsidianThemeStyles,
    css`
      :host {
        display: block;
      }

      .timeline-shell {
        display: flex;
        flex-direction: column;
        gap: 10px;
        padding: 12px;
        border-radius: var(--fs-radius-md);
        border: 1px solid var(--fs-border-subtle);
        background: var(--fs-bg-surface);
      }

      .transport-row {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
      }

      .transport-group {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 6px;
      }

      .time-readout {
        font-variant-numeric: tabular-nums;
        font-size: 0.9rem;
        font-weight: 700;
        padding: 6px 12px;
        border-radius: var(--fs-radius-sm);
        background: var(--fs-bg-elevated);
        border: 1px solid var(--fs-border-subtle);
        color: var(--fs-text-primary);
      }

      .rate-select {
        min-block-size: var(--fs-touch-min);
        padding-inline: 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-glass-border);
        background: var(--fs-glass-hud);
        color: var(--fs-text-primary);
        font-size: 0.8rem;
        font-weight: 700;
        cursor: pointer;
      }

      .rate-select:focus-visible {
        outline: var(--fs-focus-ring);
        outline-offset: 2px;
      }

      .canvas-wrap {
        position: relative;
        inline-size: 100%;
        border-radius: var(--fs-radius-sm);
        border: 1px solid var(--fs-border-subtle);
        background: #070b12;
        overflow: clip;
        touch-action: none;
        cursor: ew-resize;
      }

      .canvas-wrap:focus-visible {
        outline: var(--fs-focus-ring);
        outline-offset: 2px;
      }

      canvas {
        display: block;
        inline-size: 100%;
        block-size: 100%;
      }

      .legend {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 14px;
        font-size: 0.78rem;
        color: var(--fs-text-secondary);
      }

      .legend-item {
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }

      .swatch {
        inline-size: 10px;
        block-size: 10px;
        border-radius: 3px;
      }

      .export-bar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 8px 10px;
        border-radius: var(--fs-radius-sm);
        border: 1px solid rgba(34, 211, 238, 0.35);
        background: rgba(34, 211, 238, 0.08);
        font-size: 0.82rem;
      }

      .export-meta {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 10px;
        font-variant-numeric: tabular-nums;
      }

      .export-hint {
        color: var(--fs-warning, #fbbf24);
        font-size: 0.78rem;
      }

      .export-blocked-note {
        color: var(--fs-danger, #f87171);
        font-size: 0.78rem;
      }
    `,
  ];

  private get effectiveLanes(): string[] {
    if (this.cameras.length > 0) {
      return this.cameras;
    }
    const keys = Object.keys(this.segmentsByCamera);
    if (keys.length > 0) {
      return keys;
    }
    return [this.cameraName || "Kamera"];
  }

  private get computedCanvasHeight(): number {
    const laneCount = Math.max(1, this.effectiveLanes.length);
    if (laneCount <= 1) return 68;
    return Math.max(68, 24 + laneCount * 24);
  }

  private get windowBounds(): { start: number; end: number } {
    if (
      this.windowStart !== null &&
      this.windowEnd !== null &&
      this.windowEnd > this.windowStart
    ) {
      return { start: this.windowStart, end: this.windowEnd };
    }
    const now = Math.max(this.currentTimestamp, Math.floor(Date.now() / 1000));
    const span = ZOOM_WINDOWS_SEC[this.zoomMinutes] ?? 3600;
    return { start: now - span, end: now };
  }

  private get displayTimestamp(): number {
    return this.previewTimestamp ?? this.currentTimestamp;
  }

  override firstUpdated(): void {
    const wrap = this.renderRoot.querySelector(".canvas-wrap") as HTMLElement | null;
    if (!wrap) return;

    const measure = (width: number) => {
      const safeWidth = Math.max(300, Math.round(width || 600));
      const safeHeight = this.computedCanvasHeight;
      const dpr =
        typeof window !== "undefined"
          ? Math.min(window.devicePixelRatio || 1, 2)
          : 1;
      if (
        safeWidth !== this.viewportWidth ||
        safeHeight !== this.viewportHeight ||
        dpr !== this.dpr
      ) {
        this.viewportWidth = safeWidth;
        this.viewportHeight = safeHeight;
        this.dpr = dpr;
        this.staticDirty = true;
        this.scheduleDraw();
      }
    };

    const initialRect = wrap.getBoundingClientRect?.();
    if (initialRect && initialRect.width > 0) {
      measure(initialRect.width);
    }

    if (typeof ResizeObserver !== "undefined") {
      this.resizeObserver = new ResizeObserver((entries) => {
        const entry = entries[0];
        if (entry) {
          measure(entry.contentRect.width);
        }
      });
      this.resizeObserver.observe(wrap);
    }
  }

  override disconnectedCallback(): void {
    if (this.resizeObserver) {
      this.resizeObserver.disconnect();
      this.resizeObserver = null;
    }
    if (this.rafId !== null && typeof cancelAnimationFrame !== "undefined") {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    this.clearSeekDebounce();
    super.disconnectedCallback();
  }

  override willUpdate(changed: Map<string, unknown>): void {
    const nextHeight = this.computedCanvasHeight;
    if (nextHeight !== this.viewportHeight) {
      this.viewportHeight = nextHeight;
      this.staticDirty = true;
    }

    if (
      changed.has("segments") ||
      changed.has("segmentsByCamera") ||
      changed.has("cameras") ||
      changed.has("events") ||
      changed.has("windowStart") ||
      changed.has("windowEnd") ||
      changed.has("zoomMinutes") ||
      changed.has("cameraName")
    ) {
      this.staticDirty = true;
    }
  }

  override updated(): void {
    this.scheduleDraw();
  }

  /** Force synchronous frame draw (useful for deterministic benchmarks/tests). */
  renderFrameNow(): void {
    this.drawCompositeFrame();
  }

  private scheduleDraw(): void {
    if (typeof requestAnimationFrame === "undefined") {
      this.drawCompositeFrame();
      return;
    }
    if (this.rafId !== null) return;
    this.rafId = requestAnimationFrame(() => {
      this.rafId = null;
      this.drawCompositeFrame();
    });
  }

  private ensureStaticCanvas(): HTMLCanvasElement | null {
    if (typeof document === "undefined") return null;
    if (!this.staticCanvas) {
      this.staticCanvas = document.createElement("canvas");
    }
    const targetW = Math.round(this.viewportWidth * this.dpr);
    const targetH = Math.round(this.viewportHeight * this.dpr);
    if (this.staticCanvas.width !== targetW || this.staticCanvas.height !== targetH) {
      this.staticCanvas.width = targetW;
      this.staticCanvas.height = targetH;
      this.staticDirty = true;
    }
    return this.staticCanvas;
  }

  private redrawStaticLayer(): void {
    const offscreen = this.ensureStaticCanvas();
    if (!offscreen) return;
    const ctx = offscreen.getContext?.("2d");
    if (!ctx) return;

    const width = this.viewportWidth;
    const height = this.viewportHeight;
    ctx.save();
    ctx.setTransform?.(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    ctx.fillStyle = "#070b12";
    ctx.fillRect(0, 0, width, height);

    const { start, end } = this.windowBounds;
    const lanes = this.effectiveLanes;
    const multiLane = lanes.length > 1;
    const topOffset = 20;
    const laneHeight = multiLane ? 20 : 28;
    const laneGap = 4;

    // Time ticks along the top ruler
    ctx.fillStyle = "#94a3b8";
    ctx.font = "11px sans-serif";
    for (const tick of computeTimeTicks(start, end, this.zoomMinutes)) {
      const x = timestampToX(tick, start, end, width);
      ctx.fillRect(x, 0, 1, 8);
      if (x < width - 48) {
        ctx.fillText(formatTime(tick).slice(0, 5), x + 3, 12);
      }
    }

    lanes.forEach((laneCam, idx) => {
      const y = topOffset + idx * (laneHeight + laneGap);
      const laneSegments =
        this.segmentsByCamera[laneCam] ?? (idx === 0 ? this.segments : []);

      // Subtle swimlane background track
      ctx.fillStyle = "rgba(30, 41, 59, 0.45)";
      ctx.fillRect(0, y, width, laneHeight);

      // 24/7 recording segments
      ctx.fillStyle = "rgba(59, 130, 246, 0.55)";
      for (const seg of laneSegments) {
        if (seg.end_time < start || seg.start_time > end) continue;
        const x1 = timestampToX(Math.max(start, seg.start_time), start, end, width);
        const x2 = timestampToX(Math.min(end, seg.end_time), start, end, width);
        ctx.fillRect(x1, y + 2, Math.max(2, x2 - x1), laneHeight - 4);
      }

      // Events overlay for this camera (or all when single unnamed lane)
      for (const ev of this.events) {
        if (this.cameras.length > 0 && ev.camera !== laneCam) continue;
        const evEnd = ev.end_time ?? ev.start_time + 12;
        if (evEnd < start || ev.start_time > end) continue;
        const x1 = timestampToX(Math.max(start, ev.start_time), start, end, width);
        const x2 = timestampToX(Math.min(end, evEnd), start, end, width);
        const barW = Math.max(4, x2 - x1);
        ctx.fillStyle = ev.label === "person" ? "#ef4444" : "#f59e0b";
        ctx.fillRect(x1, y, barW, laneHeight);

        if (ev.sub_label) {
          ctx.fillStyle = ev.label === "car" ? "#22d3ee" : "#c084fc";
          ctx.fillRect(x1, y, barW, 3);
        }
      }

      if (multiLane) {
        ctx.fillStyle = "rgba(5, 8, 15, 0.78)";
        ctx.fillRect(4, y + 2, Math.min(116, laneCam.length * 7 + 12), 14);
        ctx.fillStyle = "#e2e8f0";
        ctx.font = "10px sans-serif";
        ctx.fillText(laneCam, 8, y + 12);
      }
    });

    ctx.restore();
    this.staticDirty = false;
  }

  private drawCompositeFrame(): void {
    const canvas = this.renderRoot.querySelector("canvas");
    if (!canvas) return;
    const ctx = canvas.getContext?.("2d");
    if (!ctx) return;

    const width = this.viewportWidth;
    const height = this.viewportHeight;
    const targetW = Math.round(width * this.dpr);
    const targetH = Math.round(height * this.dpr);
    if (canvas.width !== targetW) canvas.width = targetW;
    if (canvas.height !== targetH) canvas.height = targetH;

    if (this.staticDirty) {
      this.redrawStaticLayer();
    }

    ctx.save();
    ctx.setTransform?.(this.dpr, 0, 0, this.dpr, 0, 0);
    ctx.clearRect(0, 0, width, height);

    if (this.staticCanvas) {
      ctx.drawImage?.(this.staticCanvas, 0, 0, width, height);
    } else {
      ctx.fillStyle = "#070b12";
      ctx.fillRect(0, 0, width, height);
    }

    const { start, end } = this.windowBounds;

    // Hover crosshair + time tooltip
    if (this.hoverX !== null && this.hoverX >= 0 && this.hoverX <= width) {
      const hoverTs = xToTimestamp(this.hoverX, start, end, width);
      ctx.fillStyle = "rgba(226, 232, 240, 0.45)";
      ctx.fillRect(this.hoverX, 0, 1, height);
      const label = formatTime(hoverTs);
      const labelX = Math.min(width - 62, Math.max(4, this.hoverX + 6));
      ctx.fillStyle = "rgba(5, 8, 15, 0.9)";
      ctx.fillRect(labelX - 2, 2, 58, 15);
      ctx.fillStyle = "#ffffff";
      ctx.font = "10px sans-serif";
      ctx.fillText(label, labelX + 2, 13);
    }

    // Inline export range band + handles
    if (
      this.exportSelectionActive &&
      this.exportStartTs !== null &&
      this.exportEndTs !== null &&
      this.exportEndTs > this.exportStartTs
    ) {
      const startX = timestampToX(
        clampTimestamp(this.exportStartTs, start, end),
        start,
        end,
        width,
      );
      const endX = timestampToX(
        clampTimestamp(this.exportEndTs, start, end),
        start,
        end,
        width,
      );
      const bandX = Math.min(startX, endX);
      const bandW = Math.max(2, Math.abs(endX - startX));

      ctx.fillStyle = "rgba(34, 211, 238, 0.22)";
      ctx.fillRect(bandX, 0, bandW, height);

      // Start & end handles
      ctx.fillStyle = "#22d3ee";
      ctx.fillRect(bandX - 1.5, 0, 3, height);
      ctx.fillRect(bandX + bandW - 1.5, 0, 3, height);
      ctx.fillRect(bandX - 5, Math.max(0, height / 2 - 9), 10, 18);
      ctx.fillRect(bandX + bandW - 5, Math.max(0, height / 2 - 9), 10, 18);

      const durSec = Math.round(this.exportEndTs - this.exportStartTs);
      const durLabel = this.formatDuration(durSec);
      const badgeW = Math.max(46, durLabel.length * 7 + 12);
      const badgeX = Math.min(
        width - badgeW - 4,
        Math.max(4, bandX + bandW / 2 - badgeW / 2),
      );
      ctx.fillStyle = "rgba(5, 8, 15, 0.9)";
      ctx.fillRect(badgeX, height - 18, badgeW, 15);
      ctx.fillStyle = "#22d3ee";
      ctx.font = "10px sans-serif";
      ctx.fillText(durLabel, badgeX + 6, height - 7);
    }

    // Dynamic playhead
    const playheadX = timestampToX(
      clampTimestamp(this.displayTimestamp, start, end),
      start,
      end,
      width,
    );
    ctx.fillStyle = this.isLive ? "#34d399" : "#22d3ee";
    ctx.fillRect(playheadX - 1, 0, 3, height);
    ctx.beginPath?.();
    ctx.moveTo?.(playheadX - 5, 0);
    ctx.lineTo?.(playheadX + 6, 0);
    ctx.lineTo?.(playheadX + 0.5, 7);
    ctx.closePath?.();
    ctx.fill?.();

    ctx.restore();
  }

  private clearSeekDebounce(): void {
    if (this.seekDebounceTimer !== null) {
      clearTimeout(this.seekDebounceTimer);
      this.seekDebounceTimer = null;
    }
  }

  private emitSeek(timestamp: number, immediate: boolean): void {
    const { start, end } = this.windowBounds;
    const clamped = clampTimestamp(timestamp, start, end);
    this.dispatchEvent(
      new CustomEvent("fs-seek", {
        detail: { timestamp: clamped, immediate },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private emitScrubPreview(timestamp: number): void {
    const { start, end } = this.windowBounds;
    const clamped = clampTimestamp(timestamp, start, end);
    this.previewTimestamp = clamped;
    this.scheduleDraw();
    this.dispatchEvent(
      new CustomEvent("fs-scrub-preview", {
        detail: { timestamp: clamped },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private emitStep(deltaSeconds: number): void {
    this.clearSeekDebounce();
    this.previewTimestamp = null;
    this.emitSeek(this.currentTimestamp + deltaSeconds, true);
  }

  private pointerToTimestamp(event: PointerEvent): number {
    const wrap = event.currentTarget as HTMLElement;
    const rect = wrap.getBoundingClientRect?.();
    const width = Math.max(1, rect?.width || this.viewportWidth);
    const left = rect?.left ?? 0;
    const localX = event.clientX - left;
    this.hoverX = localX;
    const { start, end } = this.windowBounds;
    return xToTimestamp(localX, start, end, width);
  }

  private formatDuration(seconds: number): string {
    const safe = Math.max(0, Math.round(seconds));
    const hrs = Math.floor(safe / 3600);
    const mins = Math.floor((safe % 3600) / 60);
    const secs = safe % 60;
    if (hrs > 0) {
      return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
    }
    return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }

  private clampExportRange(
    rawStart: number,
    rawEnd: number,
    anchor: "start" | "end",
  ): { start: number; end: number; limited: boolean } {
    const bounds = this.windowBounds;
    const nowCap = Math.max(bounds.end, Math.floor(Date.now() / 1000));
    let start = Math.max(0, Math.min(rawStart, nowCap));
    let end = Math.max(0, Math.min(rawEnd, nowCap));
    let limited = false;

    if (end - start < MIN_EXPORT_DURATION_SECONDS) {
      if (anchor === "start") {
        start = Math.max(0, end - MIN_EXPORT_DURATION_SECONDS);
      } else {
        end = Math.min(nowCap, start + MIN_EXPORT_DURATION_SECONDS);
      }
    }

    if (end - start > MAX_EXPORT_DURATION_SECONDS) {
      limited = true;
      if (anchor === "start") {
        start = end - MAX_EXPORT_DURATION_SECONDS;
      } else {
        end = start + MAX_EXPORT_DURATION_SECONDS;
      }
    }

    return { start, end, limited };
  }

  public toggleExportSelection(): void {
    if (this.exportSelectionActive) {
      this.clearExportSelection();
      return;
    }
    const bounds = this.windowBounds;
    const anchor = clampTimestamp(this.displayTimestamp, bounds.start, bounds.end);
    const rawStart = Math.max(bounds.start, anchor - 30);
    const rawEnd = Math.min(bounds.end, Math.max(rawStart + 1, anchor + 30));
    const clamped = this.clampExportRange(rawStart, rawEnd, "end");
    this.exportSelectionActive = true;
    this.exportStartTs = clamped.start;
    this.exportEndTs = clamped.end;
    this.exportLimitHint = clamped.limited
      ? `Max. Exportdauer: ${MAX_EXPORT_DURATION_SECONDS} s`
      : null;
    this.scheduleDraw();
  }

  public clearExportSelection(): void {
    this.exportSelectionActive = false;
    this.exportStartTs = null;
    this.exportEndTs = null;
    this.exportLimitHint = null;
    this.dragMode = "playhead";
    this.scheduleDraw();
  }

  public setExportInPoint(ts?: number): void {
    const bounds = this.windowBounds;
    const point = clampTimestamp(ts ?? this.displayTimestamp, bounds.start, bounds.end);
    const currentEnd =
      this.exportEndTs !== null && this.exportEndTs > point
        ? this.exportEndTs
        : Math.min(bounds.end, point + 60);
    const clamped = this.clampExportRange(point, currentEnd, "end");
    this.exportSelectionActive = true;
    this.exportStartTs = clamped.start;
    this.exportEndTs = clamped.end;
    this.exportLimitHint = clamped.limited
      ? `Max. Exportdauer auf ${MAX_EXPORT_DURATION_SECONDS} s begrenzt`
      : null;
    this.scheduleDraw();
  }

  public setExportOutPoint(ts?: number): void {
    const bounds = this.windowBounds;
    const point = clampTimestamp(ts ?? this.displayTimestamp, bounds.start, bounds.end);
    const currentStart =
      this.exportStartTs !== null && this.exportStartTs < point
        ? this.exportStartTs
        : Math.max(bounds.start, point - 60);
    const clamped = this.clampExportRange(currentStart, point, "start");
    this.exportSelectionActive = true;
    this.exportStartTs = clamped.start;
    this.exportEndTs = clamped.end;
    this.exportLimitHint = clamped.limited
      ? `Max. Exportdauer auf ${MAX_EXPORT_DURATION_SECONDS} s begrenzt`
      : null;
    this.scheduleDraw();
  }

  private requestExport(): void {
    if (
      this.exportsBlocked ||
      !this.exportSelectionActive ||
      this.exportStartTs === null ||
      this.exportEndTs === null ||
      this.exportEndTs <= this.exportStartTs
    ) {
      return;
    }
    const camera = this.cameraName || this.cameras[0] || "";
    if (!camera) return;
    const clamped = this.clampExportRange(
      this.exportStartTs,
      this.exportEndTs,
      "end",
    );
    this.dispatchEvent(
      new CustomEvent("fs-export-range-request", {
        detail: {
          camera,
          startTs: clamped.start,
          endTs: clamped.end,
        },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private handlePointerDown(event: PointerEvent): void {
    this.dragging = true;
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    const wrap = event.currentTarget as HTMLElement;
    const rect = wrap.getBoundingClientRect?.();
    const width = Math.max(1, rect?.width || this.viewportWidth);
    const localX = event.clientX - (rect?.left ?? 0);
    const { start, end } = this.windowBounds;

    if (
      this.exportSelectionActive &&
      this.exportStartTs !== null &&
      this.exportEndTs !== null
    ) {
      const startX = timestampToX(
        clampTimestamp(this.exportStartTs, start, end),
        start,
        end,
        width,
      );
      const endX = timestampToX(
        clampTimestamp(this.exportEndTs, start, end),
        start,
        end,
        width,
      );
      if (Math.abs(localX - startX) <= EXPORT_HANDLE_HIT_PX) {
        this.dragMode = "export-start";
        return;
      }
      if (Math.abs(localX - endX) <= EXPORT_HANDLE_HIT_PX) {
        this.dragMode = "export-end";
        return;
      }
    }

    this.dragMode = "playhead";
    const ts = this.pointerToTimestamp(event);
    this.emitScrubPreview(ts);
    this.clearSeekDebounce();
    this.seekDebounceTimer = setTimeout(() => {
      this.seekDebounceTimer = null;
      if (this.previewTimestamp !== null) {
        this.emitSeek(this.previewTimestamp, false);
      }
    }, 180);
  }

  private handlePointerMove(event: PointerEvent): void {
    const ts = this.pointerToTimestamp(event);
    if (!this.dragging) {
      this.scheduleDraw();
      return;
    }
    if (this.dragMode === "export-start" && this.exportEndTs !== null) {
      const clamped = this.clampExportRange(ts, this.exportEndTs, "start");
      this.exportStartTs = clamped.start;
      this.exportEndTs = clamped.end;
      this.exportLimitHint = clamped.limited
        ? `Max. Exportdauer auf ${MAX_EXPORT_DURATION_SECONDS} s begrenzt`
        : null;
      this.scheduleDraw();
      return;
    }
    if (this.dragMode === "export-end" && this.exportStartTs !== null) {
      const clamped = this.clampExportRange(this.exportStartTs, ts, "end");
      this.exportStartTs = clamped.start;
      this.exportEndTs = clamped.end;
      this.exportLimitHint = clamped.limited
        ? `Max. Exportdauer auf ${MAX_EXPORT_DURATION_SECONDS} s begrenzt`
        : null;
      this.scheduleDraw();
      return;
    }
    this.emitScrubPreview(ts);
    if (this.seekDebounceTimer === null) {
      this.seekDebounceTimer = setTimeout(() => {
        this.seekDebounceTimer = null;
        if (this.previewTimestamp !== null) {
          this.emitSeek(this.previewTimestamp, false);
        }
      }, 180);
    }
  }

  private handlePointerUp(event: PointerEvent): void {
    if (!this.dragging) return;
    this.dragging = false;
    (event.currentTarget as HTMLElement).releasePointerCapture?.(event.pointerId);
    if (this.dragMode !== "playhead") {
      this.dragMode = "playhead";
      this.scheduleDraw();
      return;
    }
    this.clearSeekDebounce();
    const ts =
      this.previewTimestamp !== null
        ? this.previewTimestamp
        : this.pointerToTimestamp(event);
    this.previewTimestamp = null;
    this.emitSeek(ts, true);
  }

  private handleCanvasKeydown(event: KeyboardEvent): void {
    const step = event.shiftKey ? 30 : 10;
    if (event.key === "ArrowLeft") {
      event.preventDefault();
      event.stopPropagation();
      this.emitStep(-step);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      event.stopPropagation();
      this.emitStep(step);
    } else if (event.key === "Home") {
      event.preventDefault();
      event.stopPropagation();
      this.emitSeek(this.windowBounds.start, true);
    } else if (event.key === "End") {
      event.preventDefault();
      event.stopPropagation();
      this.emitSeek(this.windowBounds.end, true);
    } else if (event.key === "i" || event.key === "I") {
      event.preventDefault();
      event.stopPropagation();
      this.setExportInPoint();
    } else if (event.key === "o" || event.key === "O") {
      event.preventDefault();
      event.stopPropagation();
      this.setExportOutPoint();
    }
  }

  override render() {
    const bounds = this.windowBounds;
    const shownTs = this.displayTimestamp;
    const laneCount = this.effectiveLanes.length;

    return html`
      <section class="timeline-shell" aria-label="24/7 Zeitleiste">
        <div class="transport-row">
          <div
            class="transport-group"
            role="toolbar"
            aria-label="Timeline Transport"
            @keydown=${handleToolbarKeydown}
            @focusin=${handleToolbarFocusin}
          >
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="0"
              aria-pressed=${this.paused ? "true" : "false"}
              aria-keyshortcuts="Space"
              aria-label=${this.paused ? "Play — Wiedergabe fortsetzen" : "Pause — Wiedergabe pausieren"}
              @click=${() =>
                this.dispatchEvent(
                  new CustomEvent("fs-toggle-pause", {
                    detail: { paused: !this.paused },
                    bubbles: true,
                    composed: true,
                  }),
                )}
            >
              ${this.paused ? "▶ Play" : "⏸ Pause"}
            </button>
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="-1"
              @click=${() => this.emitStep(-30)}
            >
              ◀ -30s
            </button>
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="-1"
              @click=${() => this.emitStep(-10)}
            >
              -10s
            </button>
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="-1"
              @click=${() => this.emitStep(10)}
            >
              +10s
            </button>
            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="-1"
              @click=${() => this.emitStep(30)}
            >
              +30s ▶
            </button>

            <label class="sr-only" for="fs-rate-select">Wiedergabegeschwindigkeit</label>
            <select
              id="fs-rate-select"
              class="rate-select"
              aria-label="Wiedergabegeschwindigkeit"
              .value=${String(this.playbackRate)}
              @change=${(e: Event) => {
                const rate = Number(
                  (e.target as HTMLSelectElement).value,
                ) as PlaybackRateOption;
                this.dispatchEvent(
                  new CustomEvent("fs-rate-change", {
                    detail: { playbackRate: rate },
                    bubbles: true,
                    composed: true,
                  }),
                );
              }}
            >
              ${RATE_OPTIONS.map(
                (r) =>
                  html`<option value=${String(r)} ?selected=${this.playbackRate === r}>
                    ${r}×
                  </option>`,
              )}
            </select>

            <button
              type="button"
              class="fs-btn fs-btn--compact"
              tabindex="-1"
              aria-pressed=${this.coupled ? "true" : "false"}
              title="Multi-Kamera-Timeline synchron koppeln"
              @click=${() =>
                this.dispatchEvent(
                  new CustomEvent("fs-coupling-change", {
                    detail: { coupled: !this.coupled },
                    bubbles: true,
                    composed: true,
                  }),
                )}
            >
              ${this.coupled ? "🔗 Gekoppelt" : "Einzelkamera"}
            </button>

            <span class="time-readout" aria-live="polite">
              ${laneCount > 1
                ? `${laneCount} Kameras · `
                : this.cameraName
                  ? `${this.cameraName} · `
                  : ""}${formatTime(shownTs)}
            </span>
          </div>

          <div
            class="transport-group"
            role="toolbar"
            aria-label="Timeline Zoom"
            @keydown=${handleToolbarKeydown}
            @focusin=${handleToolbarFocusin}
          >
            ${ZOOM_OPTIONS.map(
              (opt, idx) => html`
                <button
                  type="button"
                  class="fs-btn fs-btn--compact"
                  tabindex=${idx === 0 ? "0" : "-1"}
                  aria-pressed=${this.zoomMinutes === opt.minutes ? "true" : "false"}
                  @click=${() =>
                    this.dispatchEvent(
                      new CustomEvent("fs-zoom-change", {
                        detail: { zoomMinutes: opt.minutes },
                        bubbles: true,
                        composed: true,
                      }),
                    )}
                >
                  ${opt.label}
                </button>
              `,
            )}
            <button
              type="button"
              class="fs-btn fs-btn--compact ${this.exportSelectionActive ? "fs-btn--primary" : ""}"
              tabindex="-1"
              aria-pressed=${this.exportSelectionActive ? "true" : "false"}
              aria-keyshortcuts="i o"
              @click=${() => this.toggleExportSelection()}
            >
              Export-Bereich
            </button>
            <button
              type="button"
              class="fs-btn fs-btn--compact ${this.isLive ? "" : "fs-btn--primary"}"
              tabindex="-1"
              aria-pressed=${this.isLive ? "true" : "false"}
              aria-keyshortcuts="l"
              @click=${() =>
                this.dispatchEvent(
                  new CustomEvent("fs-return-live", {
                    bubbles: true,
                    composed: true,
                  }),
                )}
            >
              ● Zur Live
            </button>
          </div>
        </div>

        <div
          class="canvas-wrap"
          style=${`block-size: ${this.computedCanvasHeight}px`}
          tabindex="0"
          role="slider"
          aria-label="Aufnahme-Zeitleiste"
          aria-keyshortcuts="ArrowLeft ArrowRight"
          aria-valuemin=${bounds.start}
          aria-valuemax=${bounds.end}
          aria-valuenow=${Math.round(shownTs)}
          @keydown=${this.handleCanvasKeydown}
          @pointerdown=${this.handlePointerDown}
          @pointermove=${this.handlePointerMove}
          @pointerup=${this.handlePointerUp}
          @pointerleave=${() => {
            this.hoverX = null;
            this.scheduleDraw();
          }}
          @pointercancel=${() => {
            this.dragging = false;
            this.previewTimestamp = null;
            this.clearSeekDebounce();
            this.scheduleDraw();
          }}
        >
          <canvas></canvas>
        </div>

        ${this.exportSelectionActive &&
        this.exportStartTs !== null &&
        this.exportEndTs !== null
          ? html`
              <div class="export-bar" role="region" aria-label="Export-Auswahl">
                <div class="export-meta">
                  <strong>Export-Auswahl:</strong>
                  <span>Start: ${formatTime(this.exportStartTs)}</span>
                  <span>Ende: ${formatTime(this.exportEndTs)}</span>
                  <span>
                    Dauer: ${this.formatDuration(this.exportEndTs - this.exportStartTs)}
                    (max. 60:00)
                  </span>
                  ${this.exportLimitHint
                    ? html`<span class="export-hint">${this.exportLimitHint}</span>`
                    : nothing}
                  ${this.exportsBlocked
                    ? html`<span class="export-blocked-note"
                        >${this.diskPolicyMessage ||
                        "Export blockiert: Weniger als 5 % freier Speicher."}</span
                      >`
                    : nothing}
                </div>
                <div class="transport-group">
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => this.setExportInPoint()}
                  >
                    In [I]
                  </button>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => this.setExportOutPoint()}
                  >
                    Out [O]
                  </button>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact fs-btn--primary"
                    ?disabled=${this.exportsBlocked ||
                    !(this.cameraName || this.cameras[0])}
                    @click=${() => this.requestExport()}
                  >
                    Clip exportieren
                  </button>
                  <button
                    type="button"
                    class="fs-btn fs-btn--compact"
                    @click=${() => this.clearExportSelection()}
                  >
                    Abbrechen
                  </button>
                </div>
              </div>
            `
          : nothing}

        <div class="legend">
          <span class="legend-item">
            <span class="swatch" style="background: var(--fs-motion)"></span>
            24/7 Aufnahme
          </span>
          <span class="legend-item">
            <span class="swatch" style="background: var(--fs-alert)"></span>
            Person / Alert
          </span>
          <span class="legend-item">
            <span class="swatch" style="background: var(--fs-detection)"></span>
            Detektion (Auto / Tier)
          </span>
          <span class="legend-item">
            <span
              class="swatch"
              style=${`background: ${this.isLive ? "var(--fs-accent-live)" : "var(--fs-export)"}`}
            ></span>
            ${this.isLive ? "Live-Playhead" : "VOD-Playhead"}
          </span>
        </div>
      </section>
    `;
  }
}

if (!customElements.get("fs-timeline-bar")) {
  customElements.define("fs-timeline-bar", FsTimelineBar);
}
