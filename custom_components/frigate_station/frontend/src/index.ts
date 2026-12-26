/** Entrypoint registering all Frigate Station Lit 3 panel & Lovelace card components. */

import "./components/fs-birdseye-view.js";
import "./components/fs-camera-tile.js";
import "./components/fs-quick-toggles.js";
import "./components/fs-zone-overlay.js";
import "./components/fs-timeline-bar.js";
import "./components/fs-event-explorer.js";
import "./components/fs-export-vault.js";
import "./components/fs-system-status.js";
import "./components/fs-monitor-panel.js";
import "./components/fs-bottom-sheet.js";
import "./cards/fs-camera-card.js";
import "./cards/fs-camera-card-editor.js";
import "./cards/fs-events-card.js";
import "./cards/fs-events-card-editor.js";
import "./cards/fs-status-card.js";
import "./cards/fs-status-card-editor.js";

export {
  FrigateStationClient,
  isSafeMediaUrl,
  isSafeWsProxyUrl,
  parseTokenExpiryMs,
} from "./api/ws-client.js";
export { AdaptivePlayerEngine } from "./player/adaptive-player-engine.js";
export { AdaptivePlayerController } from "./player/adaptive-player-controller.js";
export { TwoWayAudioSession } from "./player/two-way-audio.js";
export { FrigateStationPanel } from "./components/fs-monitor-panel.js";
export { FsBirdseyeView } from "./components/fs-birdseye-view.js";
export { FsCameraTile } from "./components/fs-camera-tile.js";
export { FsQuickToggles } from "./components/fs-quick-toggles.js";
export { FsZoneOverlay } from "./components/fs-zone-overlay.js";
export { FsTimelineBar } from "./components/fs-timeline-bar.js";
export { FsEventExplorer } from "./components/fs-event-explorer.js";
export { FsExportVault } from "./components/fs-export-vault.js";
export { FsSystemStatus } from "./components/fs-system-status.js";
export { FsBottomSheet } from "./components/fs-bottom-sheet.js";
export { FrigateStationCameraCard } from "./cards/fs-camera-card.js";
export { FrigateStationCameraCardEditor } from "./cards/fs-camera-card-editor.js";
export { FrigateStationEventsCard } from "./cards/fs-events-card.js";
export { FrigateStationEventsCardEditor } from "./cards/fs-events-card-editor.js";
export {
  FrigateStationStatusCard,
  deriveStatusSummary,
} from "./cards/fs-status-card.js";
export { FrigateStationStatusCardEditor } from "./cards/fs-status-card-editor.js";

interface CustomCardDescriptor {
  type: string;
  name: string;
  description: string;
  preview?: boolean;
}

declare global {
  interface Window {
    customCards?: CustomCardDescriptor[];
  }
}

if (typeof window !== "undefined") {
  window.customCards = window.customCards ?? [];
  const entries: CustomCardDescriptor[] = [
    {
      type: "frigate-station-camera-card",
      name: "Frigate Station Camera Card",
      description:
        "Kontrastreiche Kamera-Karte mit PTZ-Steuerung und direktem Aufnahme-Drawer.",
      preview: true,
    },
    {
      type: "frigate-station-events-card",
      name: "Frigate Station Events Card",
      description:
        "Kompakte Ereignisliste mit 1-Klick Inline-Clip-Player ohne Media-Browser.",
      preview: true,
    },
    {
      type: "frigate-station-status-card",
      name: "Frigate Station Status Card",
      description:
        "Frigate Speicher & Disk-Policy, Detektor-Latenz und Offline-Kamera-Status.",
      preview: true,
    },
  ];
  for (const card of entries) {
    if (!window.customCards.some((c) => c.type === card.type)) {
      window.customCards.push(card);
    }
  }
}
