import { LitElement, css, html, nothing, svg } from "lit";
import type { ZoneDefinition } from "../types.js";

function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

/**
 * Compute polygon centroid in SVG [0..1000] space using the shoelace formula,
 * clamped to [80..920] X and [50..950] Y so zone badges stay inside the frame.
 */
export function computePolygonCentroid(
  points: ReadonlyArray<[number, number]>,
): [number, number] {
  if (points.length === 0) {
    return [500, 500];
  }
  const scaled = points.map(([x, y]) => [x * 1000, y * 1000] as const);
  if (scaled.length < 3) {
    const avgX = scaled.reduce((acc, [x]) => acc + x, 0) / scaled.length;
    const avgY = scaled.reduce((acc, [, y]) => acc + y, 0) / scaled.length;
    return [Math.round(clamp(avgX, 80, 920)), Math.round(clamp(avgY, 50, 950))];
  }

  let area2 = 0;
  let cxSum = 0;
  let cySum = 0;
  for (let i = 0; i < scaled.length; i += 1) {
    const [x0, y0] = scaled[i];
    const [x1, y1] = scaled[(i + 1) % scaled.length];
    const cross = x0 * y1 - x1 * y0;
    area2 += cross;
    cxSum += (x0 + x1) * cross;
    cySum += (y0 + y1) * cross;
  }

  let cx: number;
  let cy: number;
  if (Math.abs(area2) < 1e-6) {
    cx = scaled.reduce((acc, [x]) => acc + x, 0) / scaled.length;
    cy = scaled.reduce((acc, [, y]) => acc + y, 0) / scaled.length;
  } else {
    cx = cxSum / (3 * area2);
    cy = cySum / (3 * area2);
  }

  return [Math.round(clamp(cx, 80, 920)), Math.round(clamp(cy, 50, 950))];
}

/**
 * Interactive declarative SVG zone polygon overlay with WCAG AAA centroid badges,
 * keyboard accessibility, live event highlighting, and reduced-motion compliance.
 */
export class FsZoneOverlay extends LitElement {
  static override properties = {
    camera: { type: String },
    zones: { type: Array },
    activeZone: { type: String },
    highlightedZones: { type: Array },
    visible: { type: Boolean },
  };

  declare camera: string;
  declare zones: ZoneDefinition[];
  declare activeZone: string | null;
  declare highlightedZones: string[];
  declare visible: boolean;

  constructor() {
    super();
    this.camera = "";
    this.zones = [];
    this.activeZone = null;
    this.highlightedZones = [];
    this.visible = false;
  }

  static override styles = css`
    :host {
      position: absolute;
      inset: 0;
      pointer-events: none;
      z-index: 2;
      display: block;
    }

    svg {
      display: block;
      inline-size: 100%;
      block-size: 100%;
    }

    .zone-group {
      pointer-events: auto;
      cursor: pointer;
      outline: none;
    }

    .zone-group:focus-visible .zone-stroke {
      stroke: #38bdf8;
      stroke-width: 7;
    }

    .zone-label-bg {
      fill: rgba(5, 8, 15, 0.94);
    }

    .zone-label-text {
      fill: #ffffff;
      font-family: system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
      font-size: 24px;
      font-weight: 700;
      letter-spacing: 0.02em;
    }

    @media (prefers-reduced-motion: no-preference) {
      @keyframes fsZonePulse {
        0%,
        100% {
          opacity: 1;
        }
        50% {
          opacity: 0.55;
        }
      }

      .zone-group--live .zone-stroke {
        animation: fsZonePulse 1.4s ease-in-out infinite;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .zone-group--live .zone-halo {
        stroke: #fbbf24;
        stroke-width: 10;
      }
    }

    @media (forced-colors: active) {
      .zone-stroke {
        stroke: Highlight;
        forced-color-adjust: none;
      }

      .zone-label-bg {
        fill: Canvas;
        stroke: ButtonText;
        forced-color-adjust: none;
      }

      .zone-label-text {
        fill: ButtonText;
      }
    }
  `;

  private emitZoneToggle(zoneName: string, currentlySelected: boolean): void {
    this.dispatchEvent(
      new CustomEvent("fs-zone-select", {
        detail: {
          camera: this.camera,
          zone: zoneName,
          selected: !currentlySelected,
        },
        bubbles: true,
        composed: true,
      }),
    );
  }

  private handleZoneKeydown(
    e: KeyboardEvent,
    zoneName: string,
    currentlySelected: boolean,
  ): void {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      this.emitZoneToggle(zoneName, currentlySelected);
    }
  }

  override render() {
    if (!this.visible || !Array.isArray(this.zones) || this.zones.length === 0) {
      return nothing;
    }

    const renderableZones = this.zones.filter((z) => z.points.length >= 3);
    if (renderableZones.length === 0) {
      return nothing;
    }

    const highlightSet = new Set(this.highlightedZones ?? []);

    return html`
      <svg
        viewBox="0 0 1000 1000"
        preserveAspectRatio="none"
        role="group"
        aria-label=${this.camera ? `Zonen ${this.camera}` : "Kamerazonen"}
      >
        ${renderableZones.map((zone) => {
          const [r, g, b] = zone.color;
          const isSelected = this.activeZone === zone.name;
          const isHighlighted = highlightSet.has(zone.name);
          const coords = zone.points.map(([x, y]) => [
            Math.round(x * 1000),
            Math.round(y * 1000),
          ]);
          const pts = coords.map(([x, y]) => `${x},${y}`).join(" ");
          const haloPath = `${coords
            .map(([x, y], idx) => `${idx === 0 ? "M" : "L"}${x},${y}`)
            .join(" ")} Z`;
          const [cx, cy] = computePolygonCentroid(zone.points);
          const badgeWidth = Math.max(110, zone.name.length * 16 + 28);
          const badgeHeight = 38;
          const objectsLabel =
            zone.objects.length > 0 ? ` (${zone.objects.join(", ")})` : "";
          const groupCls = [
            "zone-group",
            isSelected ? "zone-group--selected" : "",
            isHighlighted ? "zone-group--live" : "",
          ]
            .filter(Boolean)
            .join(" ");

          return svg`
            <g
              class=${groupCls}
              role="button"
              tabindex="0"
              data-zone=${zone.name}
              aria-pressed=${isSelected ? "true" : "false"}
              aria-label=${`Zone ${zone.name}${objectsLabel}`}
              @click=${() => this.emitZoneToggle(zone.name, isSelected)}
              @keydown=${(e: KeyboardEvent) => this.handleZoneKeydown(e, zone.name, isSelected)}
            >
              <path
                class="zone-halo"
                d=${haloPath}
                fill="none"
                stroke="#05080f"
                stroke-width="8"
                vector-effect="non-scaling-stroke"
              ></path>
              <polygon
                class="zone-stroke"
                data-zone=${zone.name}
                points=${pts}
                fill=${`rgba(${r}, ${g}, ${b}, ${isSelected ? 0.36 : isHighlighted ? 0.28 : 0.18})`}
                stroke=${`rgb(${r}, ${g}, ${b})`}
                stroke-width=${isSelected || isHighlighted ? "6" : "4"}
                vector-effect="non-scaling-stroke"
              ></polygon>
              <rect
                class="zone-label-bg"
                x=${cx - badgeWidth / 2}
                y=${cy - badgeHeight / 2}
                width=${badgeWidth}
                height=${badgeHeight}
                rx="8"
                stroke=${`rgb(${r}, ${g}, ${b})`}
                stroke-width="2"
              ></rect>
              <text
                class="zone-label-text"
                x=${cx}
                y=${cy}
                text-anchor="middle"
                dominant-baseline="central"
              >
                ${zone.name}
              </text>
            </g>
          `;
        })}
      </svg>
    `;
  }
}

if (!customElements.get("fs-zone-overlay")) {
  customElements.define("fs-zone-overlay", FsZoneOverlay);
}
