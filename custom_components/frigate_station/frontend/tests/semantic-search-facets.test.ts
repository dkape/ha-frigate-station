import { afterEach, describe, expect, it, vi } from "vitest";
import { FrigateStationClient } from "../src/api/ws-client.js";
import { FsEventExplorer, sanitizeSummaryText } from "../src/components/fs-event-explorer.js";
import type { CameraMetadata, FrigateEvent, HomeAssistant } from "../src/types.js";

const CAMERAS: CameraMetadata[] = [
  {
    name: "cam_front",
    enabled: true,
    detect_enabled: true,
    record_enabled: true,
    snapshots_enabled: true,
    audio_enabled: true,
    zones: ["einfahrt"],
    objects_track: ["person", "car"],
    ptz: { pan_tilt: false, zoom: false, autotracking: false, presets: [] },
    camera_fps: 15,
    detection_fps: 5,
  },
];

const SAMPLE_EVENTS: FrigateEvent[] = [
  {
    id: "ev-face-alice",
    camera: "cam_front",
    label: "person",
    sub_label: "Alice",
    score: 0.94,
    top_score: 0.96,
    start_time: 1700000100,
    end_time: 1700000120,
    has_clip: true,
    has_snapshot: true,
    retain_indefinitely: false,
    zones: ["einfahrt"],
    description: "Alice geht zur Haustür.",
    event_type: "object",
    attributes: [],
  },
  {
    id: "ev-lpr-car-a",
    camera: "cam_front",
    label: "car",
    sub_label: "Car-A",
    score: 0.91,
    top_score: 0.93,
    start_time: 1700000200,
    end_time: 1700000230,
    has_clip: true,
    has_snapshot: true,
    retain_indefinitely: false,
    zones: ["einfahrt"],
    description: "Weißes Fahrzeug fährt in die Einfahrt.",
    event_type: "object",
    attributes: ["Autos"],
  },
  {
    id: "ev-audio-loud",
    camera: "cam_front",
    label: "bark",
    sub_label: null,
    score: 0.88,
    top_score: 0.89,
    start_time: 1700000300,
    end_time: 1700000305,
    has_clip: false,
    has_snapshot: false,
    retain_indefinitely: false,
    zones: [],
    description: null,
    event_type: "audio",
    audio_dbfs: -18.4,
    attributes: [],
  },
  {
    id: "ev-audio-quiet",
    camera: "cam_front",
    label: "speech",
    sub_label: null,
    score: 0.72,
    top_score: 0.75,
    start_time: 1700000400,
    end_time: 1700000410,
    has_clip: false,
    has_snapshot: false,
    retain_indefinitely: false,
    zones: [],
    description: null,
    event_type: "audio",
    audio_dbfs: -38.0,
    attributes: [],
  },
];

async function mountExplorer(
  opts: {
    events?: FrigateEvent[];
    semanticSearchEnabled?: boolean;
    client?: FrigateStationClient | null;
  } = {},
): Promise<FsEventExplorer> {
  const el = document.createElement("fs-event-explorer") as FsEventExplorer;
  el.events = opts.events ?? SAMPLE_EVENTS;
  el.reviews = [];
  el.cameras = CAMERAS;
  el.labels = ["person", "car"];
  el.zones = ["einfahrt"];
  el.semanticSearchEnabled = opts.semanticSearchEnabled ?? true;
  el.client = opts.client ?? null;
  document.body.appendChild(el);
  await el.updateComplete;
  return el;
}

afterEach(() => {
  document.body.innerHTML = "";
});

describe("sanitizeSummaryText", () => {
  it("strips control characters and truncates oversized GenAI summaries", () => {
    const res = sanitizeSummaryText("Hallo\x00\x07\n  Welt   <script>alert(1)</script>", 16);
    expect(res.fullText).toBe("Hallo Welt <script>alert(1)</script>");
    expect(res.truncated).toBe(true);
    expect(res.text).toBe("Hallo Welt <scri…");
  });
});

describe("FsEventExplorer Semantic Search & AI Facets", () => {
  it("disables semantic mode when semanticSearchEnabled is false and shows hint", async () => {
    const el = await mountExplorer({ semanticSearchEnabled: false });
    const root = el.shadowRoot!;
    const semBtn = Array.from(root.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Semantisch",
    ) as HTMLButtonElement;
    expect(semBtn).toBeDefined();
    expect(semBtn.disabled).toBe(true);
    expect(root.textContent).toContain("Semantische Suche in Frigate deaktiviert");
  });

  it("executes semantic search via FrigateStationClient and renders similarity badge", async () => {
    const callWS = vi.fn(async (msg: Record<string, unknown>) => {
      if (msg.type === "frigate_station/search/semantic") {
        return {
          query: msg.query,
          search_type: msg.search_type,
          results: [
            {
              ...SAMPLE_EVENTS[1],
              id: "ev-sem-hit",
              search_distance: 0.13,
              search_source: "thumbnail",
            },
          ],
        };
      }
      return {};
    });
    const hass: HomeAssistant = { callWS: callWS as HomeAssistant["callWS"] };
    const client = new FrigateStationClient(hass);

    const el = await mountExplorer({ semanticSearchEnabled: true, client });
    const root = el.shadowRoot!;
    const semBtn = Array.from(root.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Semantisch",
    ) as HTMLButtonElement;
    semBtn.click();
    await el.updateComplete;

    const searchInput = root.querySelector("input.search-input") as HTMLInputElement;
    searchInput.value = "rotes Auto";
    searchInput.dispatchEvent(new Event("input"));
    await el.updateComplete;

    const submitBtn = Array.from(root.querySelectorAll("button")).find(
      (b) => b.textContent?.trim() === "Suchen",
    ) as HTMLButtonElement;
    submitBtn.click();
    await vi.waitFor(() => {
      expect(callWS).toHaveBeenCalledWith(
        expect.objectContaining({
          type: "frigate_station/search/semantic",
          query: "rotes Auto",
          search_type: "thumbnail",
        }),
      );
      expect(root.textContent).toContain("Ähnlichkeit 87 % · thumbnail");
    });
    expect(root.querySelectorAll("article.event-card")).toHaveLength(1);
  });

  it("renders GenAI summaries strictly XSS-safe without injecting HTML nodes", async () => {
    const xssPayload = '<script>alert("xss")</script><img src=x onerror=alert(1)>';
    const xssEvent: FrigateEvent = {
      ...SAMPLE_EVENTS[0],
      id: "ev-xss",
      description: `Verdächtige Aktivität\x00 ${xssPayload}`,
    };
    const el = await mountExplorer({ events: [xssEvent] });
    const root = el.shadowRoot!;

    expect(root.querySelectorAll("script")).toHaveLength(0);
    // Only the event thumbnail <img> (with safe/no src) may exist, never an injected onerror <img>
    const imgs = Array.from(root.querySelectorAll("img"));
    expect(imgs.every((img) => !img.hasAttribute("onerror"))).toBe(true);

    const genaiBadge = root.querySelector('[aria-label="KI-Zusammenfassung"]');
    expect(genaiBadge?.textContent?.trim()).toBe("GenAI");
    const genaiBox = root.querySelector(".genai-box");
    expect(genaiBox?.textContent).toContain(xssPayload);
  });

  it("filters by Audio, dB-Pegel, Classification, Face, LPR and resets all filters", async () => {
    const el = await mountExplorer();
    const root = el.shadowRoot!;

    const clickChip = async (label: string) => {
      const btn = Array.from(root.querySelectorAll("button")).find(
        (b) => b.textContent?.trim() === label,
      ) as HTMLButtonElement;
      expect(btn).toBeDefined();
      btn.click();
      await el.updateComplete;
    };

    // Face: Alice
    await clickChip("Alice");
    expect(root.querySelectorAll("article.event-card")).toHaveLength(1);
    expect(root.textContent).toContain("Alice (person)");

    // Reset
    await clickChip("Filter zurücksetzen");
    expect(root.querySelectorAll("article.event-card")).toHaveLength(4);

    // LPR: Car-A + Classification: Autos
    await clickChip("Car-A");
    await clickChip("Autos");
    expect(root.querySelectorAll("article.event-card")).toHaveLength(1);
    expect(root.textContent).toContain("Car-A (car)");

    await clickChip("Filter zurücksetzen");

    // Audio >= -25 dB filters out -38.0 dB speech and non-audio events
    await clickChip(">= -25 dB");
    expect(root.querySelectorAll("article.event-card")).toHaveLength(1);
    expect(root.textContent).toContain("bark · -18.4 dBFS");
  });
});
