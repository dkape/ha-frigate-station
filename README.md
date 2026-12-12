# Frigate Station (`frigate_station`) — Home Assistant Custom Integration

A modern Home Assistant custom integration for **Frigate NVR (0.18+)** inspired by *Synology Surveillance Station* (*Obsidian Glass* high-contrast HUD).

## Features

- **Monitor Center (`<frigate-station-panel>`):**
  - 3-zone workspace (camera rail, multi-camera grid `1x1` / `2x2` / `1+3`, live event drawer).
  - High-contrast camera tiles (`<fs-camera-tile>`) with a persistent, keyboard-accessible `role="toolbar"` dock (`>= 44 px` touch targets), inline clip playback, zone badges, and ONVIF PTZ controls.
  - Embedded 24/7 canvas timeline (`<fs-timeline-bar>`) with zoom levels (`15m` / `1h` / `6h` / `24h`), segment/event markers, scrubbing, and `Live` reset.
- **Event & Review Explorer (`<fs-event-explorer>`):**
  - Tabs (`Alerts`, `Detections`, `All Events`), multi-facet filters (camera, zone, object, face/LPR `sub_label`, unreviewed, clips, search), bulk review, and an XSS-safe inline `<dialog>` clip player (no HA Media Browser detour).
- **System & AI Diagnostics (`<fs-system-status>`):**
  - Proactive storage warnings (disk usage `>= 90%`), offline camera banners, and detector latency metrics.
- **Modular Lovelace Cards:**
  - `<fs-camera-card>` (with inline recordings drawer) and `<fs-events-card>`.

## Requirements

- **Home Assistant:** `2025.1.0` or newer
- **Frigate NVR:** `0.18+` reachable over HTTP/HTTPS (default placeholder: `http://frigate.local:5000`)
- **MQTT Integration:** Configured in Home Assistant for real-time event, review, motion, and audio updates

## Security & Architecture

- **Operation Modes:** `ui_bridge` (default, safe for parallel operation alongside the official Frigate integration) or `full`.
- **Disk Protection Policy:** Configurable minimum free disk threshold (`min_free_disk_percent`, default `5.0%`) to block new exports when storage is low, plus export retention (`export_retention_days`, default `30` days).
- **HMAC-SHA256 Media Proxy (`views.py`, `signing.py`):**
  - All snapshot, thumbnail, clip, export, and VOD URLs are signed per `user_id` and path with a 32-byte key (`exp <= 300 s`, constant-time `hmac.compare_digest`).
  - **HTTP `Range` Streaming (`206 Partial Content`, `Accept-Ranges: bytes`):** Chunked streaming without buffering full clips in RAM.
  - **VOD HLS Proxy (`/api/frigate_station/vod/{camera}/{start}/{end}/{asset}`):** Signed `master.m3u8` / `index*.m3u8` with automatic playlist URL rewriting and `Range` support for `.ts` / `.m4s`.
  - **go2rtc Live Streaming Proxy:** HA-authenticated WebRTC signaling (`POST /api/frigate_station/webrtc/{stream}`, `<= 64 KiB` SDP) and HMAC-signed bidirectional WebSocket relays for WebRTC and MSE.
- **Anti-SSRF & Anti-Path-Traversal (`api.py`):** Strict URL/identifier allowlisting (`SAFE_ID_RE`), export path validation (`/exports/`), and camera/stream allowlisting against loaded Frigate cameras.
- **RBAC & WebSocket API (`ws_api.py`):** Destructive actions such as `frigate_station/events/delete` require `connection.user.is_admin`.
- **Zero External CDNs / No `unsafeHTML`:** Self-contained ES module bundle under `frontend/dist/frigate-station-panel.js`.

## Operation Modes (`ui_bridge` vs. `full`)

`frigate_station` supports two strictly separated modes (`normalize_operation_mode()` fails closed to `ui_bridge` so invalid values never create entities unintentionally):

| Feature | `ui_bridge` (Default) | `full` |
| :--- | :--- | :--- |
| **Loaded Entity Platforms** | **0** (`loaded_platforms = ()`) | **9** (`camera`, `binary_sensor`, `sensor`, `switch`, `number`, `select`, `image`, `button`, `update`) |
| **Registered HA Entities** | **0** (guarantees **0 duplicates** alongside the official `frigate` integration) | Full Frigate 0.18 entity parity with `{entry_id}`-scoped `unique_id`s & `DeviceInfo` |
| **Monitor Center, Media/VOD/WebRTC Proxy & WS API** | Active | Active |
| **5 HA Services** (`export_clip`, `ptz_move`, `ptz_preset`, `mark_reviewed`, `cleanup_old_exports`) | Active | Active |

### Switching Modes via Home Assistant UI

Go to **Settings → Devices & Services → Frigate Station → Configure**:

1. **Install in `ui_bridge` (recommended first step):** Test the Monitor Center and services with zero entity duplicates.
2. **Switch to `full` (optional):** Disable the official `frigate` integration first if you want `frigate_station` to manage all entities, then switch to `full`.
3. **Revert to `ui_bridge`:** All `frigate_station`-owned entities are cleaned up automatically without touching third-party entities.

## HACS Installation (Custom Repository)

1. In Home Assistant, open **HACS → Integrations → Custom repositories**.
2. Add repository URL `https://github.com/dkape/ha-frigate-station` with category **Integration**.
3. Install **Frigate Station**, restart Home Assistant, and add the integration via **Settings → Devices & Services → Add Integration**.
4. Enter your Frigate URL (e.g. `http://frigate.local:5000`), MQTT topic prefix (default `frigate`), and desired operation mode (`ui_bridge` or `full`).

## Development & Tests

```bash
# Backend + E2E + Mode-Switching + Entity Parity (Python)
python3 -m py_compile custom_components/frigate_station/*.py
pytest -q tests

# Frontend TypeScript, Vitest, Production Bundle & Audit
npm --prefix custom_components/frigate_station/frontend run typecheck
npm --prefix custom_components/frigate_station/frontend test
npm --prefix custom_components/frigate_station/frontend run build
npm --prefix custom_components/frigate_station/frontend audit --audit-level=high
```

## Architecture & Design

See [docs/frigate_surveillance_ha_design.md](docs/frigate_surveillance_ha_design.md) for the UI/UX and architecture specification.
