# FS-ARCH (TA 1/4): Architektur- & UI/UX-Design der Home-Assistant-Integration **Frigate Station** (`frigate_station`)

**Datum:** 2026-12-09  
**Auftrag:** Architektur- & UI/UX-Spezifikation  
**Ziel-Repository (Doku & Roadmap):** `docs/` (`docs/frigate_surveillance_ha_design.md`)  
**Empfohlenes Code-Repository (Folge-Karten):** `dkape/ha-frigate-station` (HACS-kompatible Custom Integration)  
**Status:** Referenz-Spezifikation

---

## 1. Executive Summary & Problemstellung

### 1.1 Ausgangslage & Schmerzpunkte (Referenz-Setup)
In einem typischen Setup mit **Home Assistant Core `2026.12.1`** (`http://homeassistant.local:8123`) zusammen mit **Frigate Server `0.18.2`** (verfügbares Update `0.18.3`) auf einem **Frigate Host** (`frigate`, 16 vCPU, 16 GiB RAM, 64 GiB Storage) verursacht die aktuelle Einbindung über die offizielle HACS-Integration (`frigate` `v5.16.0`, **158 HA-Entitäten**) plus `Advanced Camera Card` (`v8.2.0`) in der täglichen Nutzung vier strukturelle Defizite:

1. **Unauffällige, schwer bedienbare Kamerasteuerung:** Overlay-Icons und PTZ-/Stream-/Toggle-Steuerzeichen in Standard-Kamerakarten verschmelzen visuell mit hellem Tageslicht- oder kontrastarmem Nacht-IR-Bildmaterial. Touch-Ziele am Tablet/Smartphone sind klein, Zustände (z. B. `Detect`/`Record`/`Audio` an vs. aus) erst nach Klick erkennbar.
2. **Aufnahmen hinter dem HA Media Browser vergraben:** Um einen Vorfall nachzusehen oder einen Clip zu prüfen, müssen Nutzer den Kamera-Kontext verlassen, in die generische Home-Assistant-Medienansicht navigieren und dort manuell Kamera → Datum → Stunde durchklicken. Eine synchronisierte 24/7-Zeitleiste existiert im Dashboard nicht.
3. **Fragmentierte Frigate-0.18-Power-Features:** Moderne Frigate-Funktionen (Review Alerts vs. Detections, Face Recognition, LPR-Kennzeichenerkennung, Audio-Klassifikation & dB-Pegel, Custom Object Classification, Semantic Search, GenAI-Zusammenfassungen, Clip-Exporte) sind entweder über Dutzende Einzel-Sensoren verstreut oder in HA gar nicht direkt durchsuch- und steuerbar.
4. **Fehlende Multi-Kamera-Korrelation:** Ein Gang von der Straße über die Einfahrt bis zum Carport betrifft gleichzeitig `cam_front` und `cam_carport`. In der aktuellen Karten-Logik lassen sich diese Feeds nicht auf einer gemeinsamen, synchronen Timeline scrubben.

### 1.2 Produktvision: **Frigate Station (`frigate_station`)**
**Frigate Station** ist eine maßgeschneiderte, native Home-Assistant-Custom-Integration (HA `2026.12+`) mit integriertem **Sidebar-Panel („Monitor Center“)** und modularen **Lovelace Cards**. Sie verbindet:
- **100 % Funktionsumfang von Frigate 0.18+** (WebRTC/MSE/HLS Live-Streams, 2-Wege-Audio, 24/7-Aufnahmen, Review-System, Events, Face/LPR/Audio/Custom-Classification, Semantic Search, GenAI, ONVIF-PTZ, Birdseye, Exporte, System-Telemetrie),
- mit dem **Look & Feel von Synology Surveillance Station 9.x („Monitor Center“)** — modernisiert als **Obsidian-Glass-Surveillance-UI** mit kompromisslos kontrastreichen Bedienelementen (WCAG AAA ≥ 7:1 auf jedem Kamerahintergrund), **eingebetteter 60fps-Multi-Kamera-Timeline** und **Zero-Media-Browser-Workflow**.

### 1.3 Referenz-Analyse (Beispiel-Setup)
Alle Architektur- und UX-Entscheidungen dieses Designs sind auf die typischen Zielkomponenten abgestimmt:

| Komponente | Verifizierter Live-Zustand | Relevanz für `frigate_station` |
| :--- | :--- | :--- |
| **Home Assistant** | Core `2026.12.1`, `go2rtc`, `lovelace`, `camera`, `alarm_control_panel` | Native `go2rtc`-/`WebRTC`-Unterstützung, moderne HA-WebSocket- und Panel-APIs nutzbar |
| **Frigate NVR** | `0.18.2` (Update `0.18.3` verfügbar) in Frigate Host (`frigate`) | 16 vCPU, 16 GiB RAM (~20,5 % genutzt), **59,2 / 64,0 GiB Disk (92,6 %!)** → Disk-Warn-Banner im UI nötig |
| **Kamera 1** | `cam_front` (Vorgarten, PTZ Camera) — `recording` | Zonen: `strasse`, `einfahrt`, `hauseingang`; ONVIF-PTZ, Face, LPR, Audio (`bark`, `fire_alarm`, `speech`, `yell`) |
| **Kamera 2** | `cam_carport` (Carport) — `recording` | Zonen: `strasse`, `einfahrt`, `hauseingang`; Face, LPR, Audio (`bark`, `fire_alarm`, `speech`, `yell`, dB) |
| **Kamera 3** | `cam_garden` (Garten, Fixed Camera / `cam_back`) — aktuell `unavailable` | Audio (`bark`, `fire_alarm`, `grunt`, `oink`, `speech`, `yell`, dB); benötigt klares Offline-Diagnose-Overlay |
| **Kamera 4** | `cam_shed` (Garten/Schuppen) — aktuell `unavailable` | Audio (`bark`, `fire_alarm`, `grunt`, `oink`, `speech`, `yell`, dB); benötigt klares Offline-Diagnose-Overlay |
| **Aktive KI-Modelle** | Objekte (`person`, `car`), Gesichter (`Alice`, `Bob`, `Charlie`), LPR (`Car-A`, `Car-B`), Custom Classification (`Autos`, `Alice`), Audio-Events + dB | Müssen erstklassige Filter-Chips und Echtzeit-Badges im Event-Drawer erhalten |
| **Bestands-Konsumenten** | `custom_mqtt_consumer_a`, `custom_mqtt_consumer_b` | Abonnieren direkt MQTT `frigate/events` → **Koexistenz-Garantie:** MQTT-Topics & Frigate-Config bleiben unangetastet |

---

## 2. Zielarchitektur (System-, Backend- & Frontend-Architektur)

### 2.1 Systemarchitektur
Die Integration fungiert als **einziger, authentifizierter Gateway** zwischen Browser/HA Companion App und Frigate Host. Der Browser kommuniziert **niemals** direkt mit Port `5000`/`8971` von Frigate Host, sodass weder Frigate-Credentials noch ungeschützte LAN-Ports nach außen (Reverse Proxy / Cloud / Companion App) exponiert werden.

```mermaid
flowchart LR
    subgraph Client["Browser / HA Companion App / Tablet Kiosk"]
        MC["Monitor Center Panel\n(Lit 3 + Vite 6)"]
        LC["Lovelace Cards\n(Camera / Events / Status)"]
    end

    subgraph HA["Home Assistant Core 2026.12.1 (custom_components/frigate_station)"]
        PANEL["panel_custom & Static Assets\n(/frigate-station + JS Bundle)"]
        WS["HA WebSocket API\n(frigate_station/*)"]
        PROXY["Authenticated HTTP/VOD/WebRTC Proxy\n(HMAC-SHA256 Signed URLs)"]
        COORD["Coordinators & State Cache\n(Config, Stats, Reviews, Recordings)"]
        MQTTB["MQTT Bridge\n(frigate/events, reviews, tracked_object_update)"]
        ENTS["HA Entity Platforms\n(camera, sensor, binary_sensor, switch, ...)"]
    end

    subgraph FrigateHost["Frigate NVR 0.18.2 (Frigate Host)"]
        FAPI["Frigate REST API\n(Events, Reviews, Recordings, Exports, Search, PTZ)"]
        GO2RTC["go2rtc Engine\n(WebRTC, MSE, HLS, 2-Way-Audio)"]
        BROKER["MQTT Broker\n(frigate/#)"]
    end

    subgraph EXT["Externe MQTT-Konsumenten (unverändert)"]
        GATE["custom_mqtt_consumer_a"]
        PRES["custom_mqtt_consumer_b"]
    end

    MC <-->|"WS Commands + Live Push"| WS
    LC <-->|"WS Commands + Live Push"| WS
    MC <-->|"Signed Proxy URLs (HLS/MP4/WebRTC/Snapshots)"| PROXY
    LC <-->|"Signed Proxy URLs"| PROXY
    PANEL -->|"Lädt ES-Module"| MC
    PANEL -->|"Lädt ES-Module"| LC

    WS <--> COORD
    WS --> FAPI
    PROXY <-->|"Async Streaming / Signaling"| FAPI
    PROXY <-->|"WebRTC Offer/Answer & MSE"| GO2RTC
    COORD -->|"Polling (Stats/Health/Config)"| FAPI
    MQTTB <-->|"Subscribe frigate/#"| BROKER
    MQTTB -->|"Push Updates"| WS
    MQTTB -->|"State Updates"| ENTS
    COORD --> ENTS

    BROKER -->|"frigate/events (Koexistenz)"| GATE
    GATE --> PRES
```

### 2.2 Kern-Datenflüsse (Sequenzdiagramm)
Die drei kritischen Echtzeit-Pfade sind auf minimale Latenz (`< 300 ms` WebRTC-Start, `< 200 ms` Event-Push, `< 150 ms` Timeline-Scrubbing) ausgelegt:

```mermaid
sequenceDiagram
    autonumber
    participant UI as "Monitor Center (Browser)"
    participant HA as "HA Backend (frigate_station)"
    participant MQTT as "MQTT Broker"
    participant FR as "Frigate 0.18 + go2rtc (Frigate Host)"

    Note over UI,FR: Pfad A: Low-Latency Live-Stream (WebRTC via HA Proxy)
    UI->>HA: "WS frigate_station/stream/webrtc_offer (camera, sdp)"
    HA->>HA: "Camera Allowlist & Auth Check"
    HA->>FR: "POST /api/go2rtc/webrtc?src=cam_front"
    FR-->>HA: "SDP Answer"
    HA-->>UI: "SDP Answer -> ICE Connected (<300ms)"

    Note over UI,FR: Pfad B: Echtzeit-Event & KI-Push (Person/Face/LPR)
    FR->>MQTT: "Publish frigate/events & frigate/reviews"
    MQTT->>HA: "MQTT Bridge empfängt Payload"
    HA->>HA: "Update Entities + Enrich (Zone, Face, LPR, Audio)"
    HA-->>UI: "WS Push (event_update) -> Live-Badge & Drawer"

    Note over UI,FR: Pfad C: Inline-Timeline Scrubbing & Clip-Export (kein Media Browser)
    UI->>HA: "WS frigate_station/recordings/segments (camera, day_ts)"
    HA->>FR: "GET /api/cam_front/recordings?after=...&before=..."
    FR-->>HA: "Segmente + Review-Marker"
    HA-->>UI: "Segmente + HMAC-signierte VOD-URL (TTL 300s)"
    UI->>HA: "GET /api/frigate_station/vod/cam_front/start/end/index.m3u8?sig=..."
    HA->>FR: "Proxy HLS/fMP4 Stream (Range-Support)"
    FR-->>UI: "Sofortiges Inline-Playback im selben Player"
    UI->>HA: "WS frigate_station/exports/create (camera, start, end, name)"
    HA->>FR: "POST /api/export/cam_front/start/{s}/end/{e}"
    FR-->>HA: "Export-ID + MP4 fertig"
    HA-->>UI: "Direct Download Link (/api/frigate_station/media/exports/...)"
```

### 2.3 Backend-Komponentenarchitektur (`custom_components/frigate_station/`)

#### Verzeichnisstruktur
```text
custom_components/frigate_station/
├── __init__.py                 # Integration Setup, Static Paths, Panel, WS/Services Registrierung
├── manifest.json               # HA 2026.12+ Dependencies (mqtt, http, stream, go2rtc, frontend)
├── const.py                    # Konstanten, Domains, WS-Prefixes, Default-Timeouts
├── config_flow.py              # UI Config Flow + Options Flow (inkl. Koexistenz-Modus)
├── models.py                   # Typed Dataclasses für Config, Events, Reviews, Recordings, Exports
├── api.py                      # Async Frigate 0.18 REST & go2rtc Client (aiohttp, Retry, Circuit Breaker)
├── coordinator.py              # Multi-Tier DataUpdateCoordinator (Stats 15s, Reviews 30s, Config 5m)
├── mqtt_bridge.py              # Async MQTT Subscriber (frigate/#) -> Dispatcher für Entities & WS-Push
├── ws_api.py                   # HA WebSocket Commands (frigate_station/*)
├── views.py                    # Authenticated HTTP Proxy Views (Media, Snapshots, Clips, VOD, Exports, WebRTC)
├── signing.py                  # HMAC-SHA256 Token-Signierung & Verifikation für <video>/<img>-Tags (TTL <= 300s)
├── panel.py                    # Registriert Sidebar-Panel "Frigate Station" (mdi:cctv)
├── services.py                 # HA Services (export_clip, ptz_move, ptz_preset, mark_reviewed, ...)
├── diagnostics.py              # Redacted Diagnostics Export (async_redact_data)
├── entity.py                   # Basisklasse FrigateStationEntity (DeviceInfo pro Kamera + Server)
├── camera.py                   # Camera Entities mit nativer go2rtc/WebRTC + HLS Unterstützung
├── binary_sensor.py            # Motion, Object Occupancy, Sound-Klassen, Status
├── sensor.py                   # Object Counts, Active Counts, Last Face, Last Plate, dB, Custom Classification, System Stats
├── switch.py                   # Detect, Motion, Recordings, Snapshots, Review Alerts/Detections, Audio, Birdseye, Autotrack
├── number.py                   # Thresholds, Retain Days, Motion Sensitivity/Contour
├── select.py                   # PTZ Active Preset, Recording Retain Mode, Birdseye Mode
├── image.py                    # Latest Snapshot / Best Object Thumbnail pro Kamera & Label
├── button.py                   # Manual Snapshot, Frigate Restart (Admin), Clear Cache
├── update.py                   # Frigate Server Update-Entity (0.18.2 -> 0.18.3)
├── translations/
│   ├── de.json                 # Vollständige deutsche UI- & Config-Übersetzungen
│   └── en.json
└── frontend/
    └── dist/                   # Gebautes Lit-3 / Vite-6 ES-Module Bundle (keine manuelle Ressource nötig)
```

#### Config Flow & Koexistenz-Modus (Zero-Risk-Migration)
Wenn in einer bestehenden Installation bereits Entitäten der offiziellen Integration aktiv sind (inkl. eventueller Automationen), unterstützt `config_flow.py` zwei Betriebsmodi:

1. **`full` (Standard für Neuinstallation & nach Cutover):** Registriert alle HA-Entitäten (`camera`, `sensor`, `binary_sensor`, `switch`, ...), Services, WebSocket-API, Proxy-Views und das Monitor-Center-Panel.
2. **`ui_bridge` (Parallelbetrieb / Sanfte Migration):** Registriert **nur** API-Client, MQTT-Live-Bridge, WebSocket-API, Proxy-Views, Services und das Monitor Center + Lovelace Cards — **ohne** doppelte `camera.*`/`sensor.*`-Entitäten anzulegen. So lässt sich die komplette neue Oberfläche gefahrlos neben der offiziellen `frigate` `v5.16.0` testen, bevor auf `full` umgeschaltet wird.

Konfigurationsparameter im Config/Options Flow:
- `host` / `base_url`: z. B. `http://frigate.local:5000` (internes LAN) oder `https://frigate.local:8971` (Frigate Auth TLS, mit optionalem Token/User+Pass und SSL-Verify-Option).
- `mqtt_topic_prefix`: Standard `frigate`.
- `operation_mode`: `full` | `ui_bridge`.
- `stream_priority`: `webrtc` → `mse` → `hls` (Fallback-Kette konfigurierbar).
- `media_token_ttl_seconds`: Standard `180` (Hard-Cap `300`).
- `ptz_step_speed`: Standard `0.5`.

#### Vollständiger HA WebSocket API Contract (`frigate_station/*`)
Alle Frontend-Komponenten (Monitor Center + Lovelace Cards) sprechen ausschließlich dieses typisierte WS-Protokoll:

| WS-Befehl | Richtung | Parameter | Antwort / Zweck |
| :--- | :--- | :--- | :--- |
| `frigate_station/config/get` | Req/Res | `entry_id?` | Sanitized Kamera-Liste, Zonen, Labels, bekannte Gesichter/Kennzeichen, PTZ-Fähigkeiten, UI-Defaults |
| `frigate_station/subscribe` | Stream | `cameras[]?`, `channels[]` (`events`, `reviews`, `stats`, `ptz`) | Push-Subscription für Echtzeit-Updates ohne Polling |
| `frigate_station/events/list` | Req/Res | `cameras[]`, `labels[]`, `zones[]`, `sub_labels[]`, `has_clip?`, `has_snapshot?`, `after`, `before`, `limit`, `cursor?` | Paginierte Event-Liste inkl. signierter Thumbnail-/Clip-URLs |
| `frigate_station/events/search` | Req/Res | `query`, `search_type` (`similarity` \| `description`), `cameras[]`, `after`, `before`, `limit` | Frigate 0.18 Semantic Search & GenAI-Beschreibungs-Suche |
| `frigate_station/events/retain` | Req/Res | `event_id`, `retain: bool` | Event vor automatischer Bereinigung schützen/freigeben |
| `frigate_station/events/delete` | Req/Res | `event_id` *(Admin-only)* | Event löschen (mit Bestätigung & Audit-Log) |
| `frigate_station/reviews/list` | Req/Res | `cameras[]`, `severity` (`alert` \| `detection`), `reviewed?`, `after`, `before`, `limit` | Review-Items mit Multi-Objekt-Thumbnails, GenAI-Summary & Zone-Trail |
| `frigate_station/reviews/summary` | Req/Res | `cameras[]`, `timezone`, `after`, `before` | Tages-/Stunden-Aggregation für Kalender-Heatmap & Timeline-Badges |
| `frigate_station/reviews/mark_reviewed` | Req/Res | `review_ids[]`, `reviewed: bool` | Einzeln oder als Bulk als geprüft markieren |
| `frigate_station/recordings/summary` | Req/Res | `camera`, `timezone` | Verfügbare Tage & Stunden mit Aufnahmen (für Kalender-Heatmap) |
| `frigate_station/recordings/segments` | Req/Res | `camera`, `after`, `before` | Exakte 10s-Aufnahme-Segmente + Motion/Object/Audio-Dichte für die 60fps-Timeline + signierte VOD-URL |
| `frigate_station/exports/list` | Req/Res | `camera?` | Alle gespeicherten Exporte inkl. Dauer, Größe & signierter Download-URL |
| `frigate_station/exports/create` | Req/Res | `camera`, `start_time`, `end_time`, `playback_factor?`, `name?` | Startet Frigate-Clip-Export und meldet Fortschritt per WS-Event |
| `frigate_station/exports/delete` | Req/Res | `export_id` *(Admin-only)* | Export löschen |
| `frigate_station/ptz/info` | Req/Res | `camera` | ONVIF-Fähigkeiten (Pan/Tilt/Zoom/Autotrack) + gespeicherte Presets |
| `frigate_station/ptz/command` | Req/Res | `camera`, `action` (`move` \| `stop` \| `zoom` \| `preset` \| `autotrack`), `direction?`, `speed?`, `preset?` | Steuert PTZ direkt ohne Verzögerung |
| `frigate_station/camera/toggle` | Req/Res | `camera`, `feature` (`detect` \| `record` \| `snapshots` \| `motion` \| `audio` \| `review_alerts` \| `review_detections`), `enabled: bool` | Schaltet Kamera-Funktionen synchron über MQTT/Frigate um |
| `frigate_station/stream/webrtc_offer` | Req/Res | `camera`, `sdp`, `stream_name?` | WebRTC-Signaling-Handshake mit `go2rtc` |
| `frigate_station/system/stats` | Req/Res | — | Frigate-Host-Metriken, Detektor-Latenzen (ms), Storage-Status, Kamera-FPS/Offline-Diagnose |

#### Authentifizierte HTTP-Proxy-Endpunkte
Weil HTML5 `<video>`- und `<img>`-Tags keinen `Authorization: Bearer`-Header von HA mitsenden können, nutzt `views.py` kurzlebige HMAC-SHA256-URLs (gebunden an `user_id`, `pfad`, `exp <= 300s`):
- `GET /api/frigate_station/media/snapshot/{camera}/latest.jpg?sig=...` — Live-/Latest-Frame mit optionalen Parametern `bbox=1`, `zones=1`, `h=...`
- `GET /api/frigate_station/media/event/{event_id}/thumbnail.webp?sig=...` & `snapshot.jpg?sig=...` & `clip.mp4?sig=...`
- `GET /api/frigate_station/media/review/{review_id}/preview.gif?sig=...`
- `GET /api/frigate_station/vod/{camera}/start/{start_ts}/end/{end_ts}/index.m3u8?sig=...` (und Segmente `.ts`/`.m4s` mit HTTP-Range-Support für instantanes Scrubbing)
- `GET /api/frigate_station/media/export/{export_id}/download.mp4?sig=...` (`Content-Disposition: attachment`)
- `POST /api/frigate_station/webrtc/{camera}` (alternativer HTTP-Signaling-Endpunkt mit regulärer HA-Auth)

#### Home-Assistant-Services (`services.yaml`)
- `frigate_station.export_clip` (Kamera, Start/Ende oder `lookback_seconds`, Name, `playback_factor` `1x..8x`)
- `frigate_station.ptz_move` (Kamera, Richtung, Geschwindigkeit, Dauer)
- `frigate_station.ptz_preset` (Kamera, Preset-Name)
- `frigate_station.mark_reviewed` (`review_ids` oder `before_timestamp` für Kamera)
- `frigate_station.create_manual_event` (Kamera, Label, Sub-Label, Dauer, `include_recording`)
- `frigate_station.trigger_snapshot` (Kamera, optional `notify_target`)

### 2.4 Frontend-Architektur (Neuester stabiler Tech-Stack)
- **Framework:** **Lit `3.x`** + **TypeScript `5.x`** (strikter Modus). Begründung: Lit erzeugt native Web Components (`customElements`), die Home Assistant intern selbst nutzt — keine Shadow-DOM-Konflikte, minimale Bundle-Größe (`~15 KB` Runtime statt `> 150 KB` React), sofortige Integration in HA-Theming (`--primary-color`, `--ha-card-background`) und Lovelace-Card-API (`getConfigElement()`, `getStubConfig()`).
- **Build-Tooling:** **Vite `6.x`** mit Rollup Code-Splitting (Monitor Center Panel wird lazy geladen; leichte Lovelace Cards laden eigenständig in `< 40 KB` gzipped).
- **Video-Engine:** Adaptive Streaming-Pipeline (`WebRTC` via `RTCPeerConnection` → `MSE` via WebSocket/fMP4 → `hls.js 1.x` für VOD/Fallback → JPEG-Snapshot-Fallback bei extrem schwachen Clients), inkl. automatischem **Stall-Watchdog & Reconnect** sowie **Sichtbarkeits-Pausierung** (`IntersectionObserver` / `document.visibilityState`) zur Schonung von Tablet-/Pi-Ressourcen.
- **60fps-Timeline-Engine:** Eigene HTML5-`<canvas>`- + Pointer-Event-Komponente (Zoomstufen `15 min`, `1 h`, `6 h`, `24 h`; Pinch-to-Zoom auf Touch; Drag-Scrubbing mit gedrosseltem Preview-Thumbnail; direkte Range-Selection für Clip-Exporte).
- **Zero-Config-Auslieferung:** Das gebaute Frontend liegt direkt in `custom_components/frigate_station/frontend/dist/` und wird beim HA-Start automatisch per `hass.http.async_register_static_paths` und `panel_custom.async_register_panel` eingebunden — kein manuelles Anlegen von `/local/...`-Lovelace-Ressourcen nötig.

### 2.5 Repository-Strategie (Empfehlung für Council-Entscheidung)
- **Empfehlung:** Eigenständiges, HACS-kompatibles Ziel-Repository **`dkape/ha-frigate-station`** für den Python- & TypeScript-Code.
  - *Vorteile:* Saubere `hacs.json`-Struktur (`custom_components/frigate_station/`), isolierte CI-Pipeline (`hassfest`, `hacs/action`, `pytest-homeassistant-custom-component`, `vite build`, `playwright`), keine Vermischung mit Host-Daemons in `openclaw-agents`.
  - *Verknüpfung:* Architektur-Doku (`docs/frigate_surveillance_ha_design.md`), Roadmap und Betriebsdokumentation verbleiben in `docs/` .

---

## 3. Vollständige Frigate-0.18-Feature-Abdeckungsmatrix

Jede Kernfunktion von Frigate `0.18.2+` ist einem konkreten Backend-Pfad und einer sichtbaren UI-Stelle zugeordnet:

| Frigate 0.18 Feature | Frigate API / MQTT Quelle | HA Backend (Entity / WS / Service) | UI/UX-Oberfläche in `frigate_station` |
| :--- | :--- | :--- | :--- |
| **Live-Streams (Main & Sub)** | `go2rtc` WebRTC / MSE / HLS | `camera.*`, `WS stream/webrtc_offer`, `/api/.../vod` | Monitor Center Grid & Lovelace Card; Auto-Wechsel Substream (Grid) ↔ Mainstream (Fokus/Zoom) |
| **2-Wege-Audio (Talkback)** | `go2rtc` WebRTC `sendrecv` Audio | WebRTC Peer-Channel über `stream/webrtc_offer` | Mikrofon-Push-to-Talk-Button (High-Contrast Pill) im Fokus-Player |
| **Birdseye** | `go2rtc` `birdseye` + `frigate/birdseye/mode/*` | `camera.frigate_birdseye`, `switch` / `select` Birdseye Mode | Eigene Kachel im Kamera-Rail + wählbar im Grid-Layout (`1+Birdseye`) |
| **24/7 Aufnahmen & VOD** | `/api/{cam}/recordings`, `/vod/{cam}/start/{s}/end/{e}` | `WS recordings/summary`, `recordings/segments`, VOD-Proxy | Synchronisierte 24/7-Timeline direkt unter dem Player + Kalender-Heatmap (ohne Media Browser!) |
| **Review System (Alerts & Detections)** | `/api/review`, `/api/review/viewed`, `frigate/reviews` | `WS reviews/list`, `reviews/summary`, `reviews/mark_reviewed` | Rechts-Drawer + eigener Tab „Ereignisse & Review“; Bulk-Abhaken, ungelesene Badges |
| **Events, Retain & Löschen** | `/api/events`, `POST /retain`, `DELETE /api/events/{id}` | `WS events/list`, `events/retain`, `events/delete` | Event-Karten mit Stern/Pin (Retain), Delete (Admin) & sofortigem Clip-Player |
| **Clip-Export & Download** | `POST /api/export/{cam}/start/{s}/end/{e}`, `/api/exports` | `WS exports/list\|create\|delete`, Service `export_clip`, Export-Proxy | Timeline-Bereichsauswahl `[Start — Ende]` → „Clip exportieren“ + „Exporte“-Tresor mit 1-Klick-MP4-Download |
| **Face Recognition** | `sub_label` + `frigate/tracked_object_update` (`face`) | `sensor.*_last_recognized_face` + Event-Metadaten | Gesicht-Badge (`Alice`, `Bob`, `Charlie`) mit Confidence-% & Filter-Chip im Explorer |
| **LPR (Kennzeichenerkennung)** | `sub_label` / `recognized_license_plate` | `sensor.*_last_recognized_plate` + Event-Metadaten | Kennzeichen-Pill (`Car-A`, `Car-B`) mit Icon & Filter-Chip |
| **Custom Object Classification** | `frigate/tracked_object_update` (`classification`) | `sensor.*_{model}_object_classification` | Klassifikations-Tag auf Event-Karten (z. B. `Autos`, `Alice`) & Filter-Facet |
| **Audio-Erkennung & dB-Pegel** | `frigate/{cam}/audio/*`, `audio/dBFS` | `binary_sensor.*_{sound}_sound`, `sensor.*_sound_level` | Live-dB-Pegel-Indikator im Kamera-HUD + Lila Audio-Marker (`bark`, `speech`, `yell`, `fire_alarm`) auf Timeline |
| **ONVIF PTZ + Presets + Autotrack** | `/api/{cam}/ptz/info`, `MQTT frigate/{cam}/ptz` | `WS ptz/info\|command`, `select.*_ptz_preset`, `switch.*_autotrack`, Services | Transluzentes High-Contrast PTZ-D-Pad + Zoom `+/-` + Preset-Leiste direkt über Fokus-Kamera |
| **Zonen & Masken (Visualisierung)** | `/api/config` (`zones`, `motion.mask`, `objects.mask`) | `WS config/get` (inkl. normierter Polygon-Koordinaten) | Zuschaltbares SVG-Polygon-Overlay auf Live/Playback (`strasse`, `einfahrt`, `hauseingang`) + Zone-Breadcrumb im Event |
| **Semantic Search** | `GET /api/events/search` (`similarity` / `description`) | `WS events/search` | Freitext-Suchleiste mit Natural-Language-Queries („Paketzusteller am Hauseingang“) |
| **GenAI Event Summaries** | `review.data.metadata` / `event.data.description` | Durchgereicht in `reviews/list` & `events/list` (XSS-sicher escaped) | KI-Zusammenfassungs-Zeile & Sparkle-Badge auf Review- und Event-Karten |
| **Kamera-Toggles & Schwellwerte** | `MQTT frigate/{cam}/{feature}/set` | `switch.*` (Detect, Record, Snapshots, Motion, Audio, Alerts, Detections), `number.*`, `WS camera/toggle` | Prominente Status-Pills im Player-Dock & Quick-Toggle-Popover |
| **System-, Detektor- & Disk-Stats** | `GET /api/stats`, `frigate/stats`, `/api/version` | `sensor.frigate_*`, `update.frigate_server`, `WS system/stats` | Tab „System & KI“ mit Frigate-Host-Gauges, Disk-Warnung (`59,2/64 GiB`), FPS/Offline-Diagnose |

---

## 4. UI/UX-Design & Umfassende Wireframes („Modernized Synology Surveillance Station“)

### 4.1 Design-System, Visuelle Sprache & High-Contrast-Ergonomie
Das Design übernimmt die bewährte **3-Zonen-Produktionslogik der Synology Surveillance Station** (Kamera-Rail links, Multi-View + Timeline mittig, Live-Event-Panel rechts), ersetzt aber das dichte Win32-Grau durch ein modernes **„Obsidian Glass“**-Surveillance-Theme (Dark-first, mit sauberem Light-Mode-Token-Mapping für HA-Standard-Themes).

#### Farb- & Semantik-Tokens
| Token | Wert (Obsidian Dark) | Verwendung |
| :--- | :--- | :--- |
| `--fs-bg-canvas` | `#0B0F17` | Haupt-Arbeitsfläche Monitor Center |
| `--fs-bg-surface` | `#121824` | Seitenleisten, Event-Karten, Header |
| `--fs-glass-hud` | `rgba(10, 14, 22, 0.86)` + `backdrop-filter: blur(12px)` + `1px solid rgba(255,255,255,0.16)` | Alle Kamera-Overlays & Steuerleisten |
| `--fs-text-primary` | `#F8FAFC` | Kontrast ≥ 14:1 auf HUD-Pills |
| `--fs-accent-live` | `#10B981` (Emerald) | `LIVE`-Status, aktive Erkennung „AN“ |
| `--fs-alert` | `#EF4444` (Crimson) | Review **Alerts**, aktive Person/Alarm-Grenze |
| `--fs-detection` | `#F59E0B` (Amber) | Review **Detections** (z. B. Auto, Tier) |
| `--fs-motion` | `#3B82F6` (Azure) | Reine Bewegung / 24/7-Aufnahme-Basisbalken |
| `--fs-audio` | `#A855F7` (Violet) | Audio-Detektionen (`bark`, `speech`, `yell`) |
| `--fs-export` | `#06B6D4` (Cyan) | Clip-Export-Auswahlbereich auf der Timeline |

#### Lösung für „Steuerzeichen zu unauffällig“ (Verbindliche UI-Regeln)
1. **Doppelte Kontrast-Kapselung:** Kein Icon darf jemals nackt auf dem Videobild schweben. Jedes Bedienelement liegt auf einer abgedunkelten **Frosted-Glass-Pill** (`rgba(10,14,22,0.86)` + `1px` hellem Rand + `2px` Text-/Icon-Schatten) → garantiert **WCAG AAA ≥ 7:1** auch vor strahlendem Himmel oder Auto-Scheinwerfern.
2. **Große Touch- & Klick-Ziele:** Mindestens `44 × 44 px` (Mobil `48 × 48 px`) pro Button, `8 px` Abstand dazwischen; Beschriftung bei kritischen Actions (`LIVE`, `REC`, `PTZ`, `CLIP`, `AUFNAHMEN`).
3. **Eindeutige Zustands-Codierung:** Aktive Toggles (`Detect`, `Record`, `Audio`, `Alerts`) tragen farbige Indikator-Punkte + gefüllte Hintergrund-Tönung (nicht nur winzige Deckkraft-Unterschiede).
4. **Persistenter Action-Dock statt Auto-Hide-Rätsel:** Im Monitor Center und auf Lovelace-Karten bleibt die untere Steuerleiste **permanent** sichtbar (auf Wunsch per Taste `H` ausblendbar).
5. **Tastatur-Shortcuts (Desktop-Profi-Workflow):** `Leertaste` (Play/Pause), `L` (Zurück zu Live), `←` / `→` (`±5 s`), `Shift + ←/→` (`±30 s` oder nächstes Event), `1–4` (Kamera-Fokus), `F` (Vollbild), `M` (Ton), `E` (Clip-Export-Modus).

---

### 4.2 Wireframe 1: Monitor Center — Hauptansicht (Desktop / Tablet, 3-Zonen-Workspace)

```text
+=========================================================================================================================+
| [=] FRIGATE STATION   [Monitor Center]  [Ereignisse & Review (7)]  [Aufnahmen & Exporte]  [System & KI (!)]    [Live ●] |
+--------------------+---------------------------------------------------------------------+------------------------------+
| KAMERAS (2/4 ON)   | LAYOUT: [1x1] [2x2*] [1+3] [Birdseye]   SYNC: [● Gekoppelt] [1x v]  | LIVE ALARME & EREIGNISSE  [x]|
|--------------------|---------------------------------------------------------------------|------------------------------|
| [Suchen...]        | +--------------------------------+--------------------------------+ | Filter: [Alle*][Alert][Face] |
|                    | | ● LIVE  cam_front    24 fps   | | ● LIVE  cam_carport  20 fps   | |------------------------------|
| GRUPPEN / KAMERAS  | | [ZONE: einfahrt]  🔊 -52 dB    | | [CAR: Car-A]      🔊 -56 dB    | | [!] ALERT · 13:38:12  (vor 2m|
| ● cam_front   [●] | |                                | |                                | | +--------+ cam_front      |
|   └ person, car    | |     (Live WebRTC Feed)         | |     (Live WebRTC Feed)         | | |Thumb   | Person: Alice  |
| ● cam_carport [●] | |     [Bounding Box: Alice 92%] | |     [Bounding Box: Car-A 95%]  | | |92%     | strasse->einfahrt|
|   └ Car-A geparkt  | |                                | |                                | | +--------+ ->hauseingang   |
| ○ cam_garden  [!] | |+------------------------------+| |+------------------------------+| | [▶ Im Player] [Clip] [✓ Ok]  |
|   └ Offline/Check  | || [⏸] [PTZ] [🔊] [📷] [⚡Det●] || || [⏸] [🔊] [📷] [✂️Clip] [⚡●] || |------------------------------|
| ○ cam_shed[!] | |+------------------------------+| |+------------------------------+| | [•] DETECT · 13:34:05        |
|   └ Offline/Check  | +--------------------------------+--------------------------------+ | +--------+ cam_carport    |
|                    | | ! OFFLINE cam_garden          | | ! OFFLINE cam_shed       | | |Thumb   | Auto: Car-A     |
| SCHNELL-ANSICHTEN  | |                                | |                                | | |LPR 95% | Zone: einfahrt  |
| ⊞ Alle Außenkameras| |   ⚠ Stream nicht erreichbar    | |   ⚠ Stream nicht erreichbar    | | +--------+                 |
| ⊞ Einfahrt & Tor   | |   Letztes Signal: 08.12. 23:38 | |   Letztes Signal: 09.12. 13:51 | | [▶ Im Player] [Clip] [✓ Ok]  |
| ⊞ Birdseye         | |   [Letzter Snapshot] [Diagnose]| |   [Letzter Snapshot] [Diagnose]| |------------------------------|
|                    | +--------------------------------+--------------------------------+ | [♪] AUDIO · 13:29:41         |
| SPEICHER Frigate Host   |                                                                     | +--------+ cam_front      |
| [█████████░] 92.6% |=== SYNCHRONISIERTE 24/7-TIMELINE (Heute, 09.12.2026) ==============| | 🔊 -38dB | speech / bark   |
| 59.2 / 64.0 GiB !  | [◀ -30s] [▶/⏸] [+30s]  13:38:14   Zoom: [15m][1h*][6h][24h] [ZUR LIVE]| +--------+ [▶ Anhören]       |
+--------------------+---------------------------------------------------------------------+------------------------------+
|                    | cam_front   |███████|█RED█|███████|█AMB█|███|PUR|███████████|▲|   | [Alle 7 als geprüft markieren]
|                    | cam_carport |███████|████|█AMB█|█████████████|█AMB█|██████████|▲|   |
|                    |              12:45         13:00         13:15         13:30    13:40|
|                    | Legende: ■ 24/7  ■ Alert (Person/Tor)  ■ Detection  ■ Audio  [✂️ Clip-Bereich wählen]                 |
+--------------------+----------------------------------------------------------------------------------------------------+
```

**UX-Highlights in Ansicht 1:**
- **Sofortige Fehlertransparenz:** Offline-Kameras (`cam_garden`, `cam_shed`) zeigen kein leeres schwarzes Rechteck, sondern den Zeitstempel des letzten Signals, 1-Klick-Zugriff auf den letzten gültigen Snapshot und den Button `[Diagnose]`.
- **Proaktive Speicherwarnung:** Oben und links im Rail fällt sofort der Frigate-Host-Disk-Stand (`59.2 / 64.0 GiB = 92.6 %`) ins Auge.
- **Null Medien-Browser-Umweg:** Ein Klick auf `[▶ Im Player]` im rechten Event-Drawer oder direkt in die bunte Timeline springt synchronisiert in den Aufnahme-Modus aller gekoppelten Kameras; `[ZUR LIVE]` schaltet mit einem Klick zurück.

---

### 4.3 Wireframe 2: Single-Kamera-Fokus + PTZ-Steuerung + Inline-Playback & Clip-Export

```text
+=========================================================================================================================+
| [← Zurück zum 2x2 Grid]   FOKUS: cam_front (Vorgarten · C520WS PTZ)      [● LIVE] [▶ AUFNAHME] [☑ Zonen-Overlay] [⛶] |
+---------------------------------------------------------------------------------------------------+---------------------+
| +-----------------------------------------------------------------------------------------------+ | SCHNELL-TOGGLES     |
| | ● LIVE · 13:40:02  [Mainstream 2560x1440 · WebRTC 140ms]              [🔊 -49 dB] [🎙 Sprechen]| | [●] Detect       ON |
| |                                                                                               | | [●] Motion       ON |
| |       [Polygon-Overlay: strasse / einfahrt / hauseingang]                                     | | [●] Recordings   ON |
| |                                                                   +-----------------------+   | | [●] Snapshots    ON |
| |       (Hochauflösendes Vollbild cam_front)                       |     PTZ STEUERUNG     |   | | [●] Audio Detect ON |
| |       [Person: Alice (94%) -> Zone: einfahrt]                    |         [ ▲ ]         |   | | [●] Alerts       ON |
| |                                                                   |    [ ◀ ] [●] [ ▶ ]    |   | | [●] Detections   ON |
| |                                                                   |         [ ▼ ]         |   | | [○] Autotrack   OFF |
| |                                                                   |  Zoom: [ − ]   [ + ]  |   | |---------------------|
| |                                                                   |  Presets:             |   | | PTZ PRESETS         |
| |                                                                   |  [Tor] [Einfahrt*]    |   | | > Einfahrt (aktiv)  |
| |                                                                   |  [Strasse] [Haustür]  |   | | > Hoftor            |
| |                                                                   +-----------------------+   | | > Strasse           |
| | +-------------------------------------------------------------------------------------------+ | | > Haustür           |
| | | [⏸ Pause]  [◀◀ 10s]  [▶▶ 10s]  [1x v]   |  [📷 Snapshot]  [🎤 Talk]  [✂️ Clip exportieren]| | |---------------------|
| | +-------------------------------------------------------------------------------------------+ | | AKTIVER CLIP-EXPORT |
| +-----------------------------------------------------------------------------------------------+ | Start: 13:37:50     |
|                                                                                                   | Ende:  13:38:35 (45s)|
| === PRÄZISIONS-TIMELINE (cam_front) ============================================================ | Name:  [Alice_Gate] |
| [✂️ Export-Bereich aktiv]:  13:35      13:37:50 [═══════════════] 13:38:35       13:40            | Speed: [1x v]       |
|  Timeline:                 |████████████|████|██[CYAN_SELECTION_█]███|████████████|▲|             | [⬇ Export starten]  |
+---------------------------------------------------------------------------------------------------+---------------------+
```

---

### 4.4 Wireframe 3: Ereignisse & Review Explorer (Semantic Search, KI-Filter & Review Queue)

```text
+=========================================================================================================================+
| [=] FRIGATE STATION   [Monitor Center]  [Ereignisse & Review (7)*]  [Aufnahmen & Exporte]  [System & KI]               |
+-------------------------------------------------------------------------------------------------------------------------+
| Tabs: [Alerts (3)]  [Detections (18)]  [Alle Events (42)]   |  🔍 Semantic Search: ["Paketzusteller am Hauseingang"  ↵] |
+-------------------------------------------------------------------------------------------------------------------------+
| FILTER: Kamera:[Alle v]  Objekt:[person, car]  Zone:[einfahrt, hauseingang]  Face:[Alice, Bob, Charlie]  LPR:[Car-A, ...]  |
|         Audio:[bark, speech, fire_alarm]  Zeitraum:[Heute v]  Status:[Nur Ungeprüfte ●]      [☑ Auswahl: 3] [Alle ✓]    |
+-------------------------------------------------------------------------------------------------------------------------+
| +---------------------------------------+  +---------------------------------------+  +-------------------------------+ |
| | [☐] ALERT · 13:38:12 · cam_front     |  | [☐] ALERT · 12:14:09 · cam_carport   |  | [☐] DETECT · 11:02:44         | |
| | +-----------------------------------+ |  | +-----------------------------------+ |  | +---------------------------+ | |
| | |  [Animierte Vorschau / Snapshot]  | |  | |  [Animierte Vorschau / Snapshot]  | |  | | [Snapshot + BBox]         | | |
| | |  [Hover = Clip-Preview abspielen] | |  | |                                   | |  | |                           | | |
| | +-----------------------------------+ |  | +-----------------------------------+ |  | +---------------------------+ | |
| | 👤 Alice (94%)   ⏱ 28s               |  | 🚗 Car-A (LPR 97%)   ⏱ 41s          |  | 🔊 bark (-34 dB) · 6s       | |
| | Zonen: strasse → einfahrt → hauseing. |  | Zonen: strasse → einfahrt           |  | Kamera: cam_front          | |
| | ✨ GenAI: "Alice öffnet Tor und geht |  | ✨ GenAI: "Fahrzeug Car-A fährt in  |  | ✨ Klassifikation: Audio    | |
| |           Richtung Hauseingang."      |  |           den Carport ein."         |  |                             | |
| | [▶ Clip] [📌 Behalten] [✓ Geprüft] [⬇] |  | [▶ Clip] [📌 Behalten] [✓ Geprüft] [⬇] |  | [▶ Clip] [✓ Geprüft] [🗑]   | |
| +---------------------------------------+  +---------------------------------------+  +-------------------------------+ |
+-------------------------------------------------------------------------------------------------------------------------+
```

---

### 4.5 Wireframe 4: Aufnahmen & Exporte (24/7-Kalender-Heatmap & Export-Tresor)

```text
+=========================================================================================================================+
| [=] FRIGATE STATION   [Monitor Center]  [Ereignisse & Review]  [Aufnahmen & Exporte*]  [System & KI]                    |
+---------------------------------+---------------------------------------------------------------------------------------+
| KALENDER-HEATMAP (Dez 2026)     | AUFNAHME-PLAYER (Synchronisierte Wiedergabe: 09.12.2026 · 13:38:12)                 |
| Mo Di Mi Do Fr Sa So            | +-----------------------------------------+-----------------------------------------+ |
|  1  2  3  4  5  6               | | ⏮ PLAYBACK 13:38:12  cam_front         | | ⏮ PLAYBACK 13:38:12  cam_carport       | |
|  7  8 [9*]                      | |      (Synchrones MP4/HLS Video)         | |      (Synchrones MP4/HLS Video)         | |
| Legende: ░ wenig  ▓ viel  █ !   | +-----------------------------------------+-----------------------------------------+ |
|                                 | [◀◀ -1m] [◀ -5s] [▶/⏸] [▶ +5s] [▶▶ +1m]  Speed:[0.5x][1x*][2x][4x][8x]  [✂️ Export]   |
| STUNDEN-ÜBERSICHT (09.12.)      |---------------------------------------------------------------------------------------|
| 00-05: ░░░░░  06-11: ▓▓▓▓░      | EXPORT-TRESOR (Direkter Download ohne Media Browser)                                  |
| 12: ▓▓▓▓▓  13: █████ (3 Alerts) | • Alice_Gate_20261209_1337.mp4 | cam_front | 45s | 18.4 MB | [▶] [⬇ MP4] [🗑 Löschen]  |
| 14-23: (noch ausstehend)        | • Paketdienst_20261208_1512.mp4| cam_front | 32s | 12.1 MB | [▶] [⬇ MP4] [🗑 Löschen]  |
+---------------------------------+---------------------------------------------------------------------------------------+
```

---

### 4.6 Wireframe 5: System & KI-Status (Frigate 0.18 Diagnose & Frigate-Host-Telemetrie)

```text
+=========================================================================================================================+
| [=] FRIGATE STATION   [Monitor Center]  [Ereignisse & Review]  [Aufnahmen & Exporte]  [System & KI (!)*]                |
+-------------------------------------------------------------------------------------------------------------------------+
| [⚠ WARNUNG] Frigate Host Massenspeicher bei 92,6 % (59,2 / 64,0 GiB)  |  [⚠ 2 KAMERAS OFFLINE: cam_garden, cam_shed]   |
+-------------------------------------------------------------------------------------------------------------------------+
| SERVER & DETEKTOR (Frigate 0.18.2 — Update 0.18.3 verfügbar)                                                            |
| +-------------------------+ +-------------------------+ +-------------------------+ +---------------------------------+ |
| | CPU-Auslastung          | | Arbeitsspeicher         | | Detektor-Inferenz       | | Netzwerk I/O                    | |
| | 4,2 %  (16 vCPU)        | | 3,27 / 16,0 GiB (20,5%) | | 9,8 ms (Coral / ONNX)   | | RX: 242,7 GiB  | TX: 6,6 GiB    | |
| +-------------------------+ +-------------------------+ +-------------------------+ +---------------------------------+ |
|                                                                                                                         |
| KAMERA-DIAGNOSE & KI-PIPELINES                                                                                          |
| Kamera         | Status      | Detect FPS | Process FPS | Stream-Quelle   | Letztes KI-Signal         | Aktion        |
| ---------------|-------------|------------|-------------|-----------------|---------------------------|---------------|
| cam_front     | ● Online    | 5.0 fps    | 5.0 fps     | go2rtc WebRTC   | Face: Alice (vor 2 Min)  | [Restart Cam] |
| cam_carport   | ● Online    | 5.0 fps    | 5.0 fps     | go2rtc WebRTC   | LPR: Car-A (vor 6 Min)    | [Restart Cam] |
| cam_garden    | ○ Offline   | 0.0 fps    | 0.0 fps     | RTSP Timeout    | 08.12. 23:38              | [Diagnose/Log]|
| cam_shed  | ○ Offline   | 0.0 fps    | 0.0 fps     | RTSP Timeout    | 09.12. 13:51              | [Diagnose/Log]|
|                                                                                                                         |
| AKTIVE KI-MODELLE: Gesichter (Alice, Bob, Charlie) · LPR (Car-A, Car-B) · Custom (Autos, Alice) · Audio (6 Klassen)    |
+-------------------------------------------------------------------------------------------------------------------------+
```

---

### 4.7 Wireframe 6: Modulare Lovelace Dashboard Cards (Lösung für Dashboard-Alltag)
Direkt in normalen Home-Assistant-Dashboards einbettbar — **ohne** kleine, unsichtbare Icons und **ohne** Media-Browser-Absprung:

```text
+-------------------------------------------------------+  +-------------------------------------------------------------+
| FRIGATE STATION: cam_front               [● LIVE]    |  | LETZTE EREIGNISSE (cam_front & cam_carport)  [Monitor ↗] |
| +---------------------------------------------------+ |  |-------------------------------------------------------------|
| | [ZONE: einfahrt]                        🔊 -52 dB | |  | [!] 13:38 cam_front   · Alice (94%) · hauseingang  [▶][⬇]|
| |                                                   | |  | [•] 13:34 cam_carport · Auto: Car-A (97%)          [▶][⬇]|
| |       Live WebRTC Feed (oder Inline Playback)     | |  | [♪] 13:29 cam_front   · speech (-38 dB)            [▶]   |
| |                                                   | |  | [!] 11:45 cam_front   · Unbekannte Person (88%)     [▶][⬇]|
| +---------------------------------------------------+ |  +-------------------------------------------------------------+
| | [◀ -15s] [▶/⏸] [PTZ] [🔊] [📷 Snap] [🎞 Aufnahmen] | |  * Klick auf [▶] öffnet Aufnahme DIREKT inline in der Card    |
| +---------------------------------------------------+ |    oder im kompakten Drawer — kein Media-Browser-Wechsel!     |
| | Quick: [⚡Detect●] [⏺Rec●] [🔔Alerts●] [🎤Audio●] | |
+-------------------------------------------------------+
```

---

### 4.8 Wireframe 7: Mobile / HA Companion App (Responsives Hochformat)

```text
+--------------------------------------+
| [←] cam_front    [● LIVE] [⋮ Menü]  |
+--------------------------------------+
|                                      |
|       (16:9 Live WebRTC Video)       |
|       [BBox: Alice · 94%]           |
|                                      |
+--------------------------------------+
| [ ◀10s ] [ ⏸ ] [ PTZ ] [ 🔊 ] [ ✂️ ] |  <- 48x48px Touch-Targets
+--------------------------------------+
| TIMELINE (Wischen zum Spulen)        |
| |████|█RED█|██████|█AMB█|███|▲|      |
|  13:25       13:32       13:38       |
+--------------------------------------+
|  ═══  (Bottom Sheet hochziehen)      |
|  Tab: [Events (4)] [Toggles] [PTZ]   |
|  • 13:38 Alice -> hauseingang  [▶]  |
|  • 13:34 Auto: Car-A (Carport)  [▶]  |
+--------------------------------------+
```

---

### 4.9 Interaktions- & Zustandsautomat (Player & Timeline)

```mermaid
stateDiagram-v2
    [*] --> Connecting: "Kamera öffnen"
    Connecting --> LiveStream: "WebRTC/MSE verbunden"
    Connecting --> OfflineError: "Kamera unavailable / Timeout"
    OfflineError --> Connecting: "Auto-Retry (Backoff) oder Manuell"

    LiveStream --> TimelineScrubbing: "Timeline ziehen oder Event-Klick"
    TimelineScrubbing --> PlaybackVOD: "Zeitpunkt loslassen (HLS Proxy)"
    PlaybackVOD --> LiveStream: "Button [Zur Live] oder Taste L"
    PlaybackVOD --> ExportRangeSelect: "Button [Clip exportieren]"
    ExportRangeSelect --> Exporting: "Start/Ende bestätigt -> WS exports/create"
    Exporting --> PlaybackVOD: "Export fertig -> MP4 Download bereit"
```

---

## 5. Sicherheitsarchitektur & CI/CD-Qualitätssicherung

### 5.1 Sicherheitsprinzipien („Maximum Secure Code“)
1. **Kein direkter Browser-Zugriff auf Frigate:** Browser erhalten ausschließlich HA-Authentifizierung + kurzlebige **HMAC-SHA256-signierte Proxy-URLs** (`/api/frigate_station/...?exp=...&uid=...&sig=...`). Der Signaturschlüssel wird pro HA-Instanz kryptografisch sicher generiert (`secrets.token_bytes(32)`) und in `.storage` gespeichert; maximale Gültigkeit: `300 s`.
2. **Strikte Eingabe-Validierung & Anti-SSRF / Anti-Path-Traversal:**
   - Alle `camera`-Parameter werden gegen die geladene Frigate-Kamera-Allowlist geprüft.
   - `event_id`, `review_id`, `export_id` werden strikt per Regex (`^[A-Za-z0-9._-]{1,128}$`) validiert; niemals unkontrollierte String-Konkatenation in Upstream-URLs.
   - `start_time` / `end_time` werden gegen gültige Unix-Timestamps und maximale Exportdauer (z. B. `<= 3600 s`) geprüft.
3. **XSS- & CSP-Schutz im Frontend:**
   - Lit `3.x` escaped Template-Bindings standardmäßig. `unsafeHTML` ist für alle dynamischen Daten aus Frigate (GenAI-Beschreibungen, erkannte Kennzeichen, Namen, Zonen) strikt **verboten**.
   - Keine externen CDN-Fonts oder externen Skripte im Bundle (vollständig offline/LAN-fähig).
4. **RBAC (Rollenbasierte Autorisierung):**
   - Lesezugriff & Live-Playback für reguläre HA-Benutzer erlaubt.
   - Destruktive oder sicherheitskritische Aktionen (`events/delete`, `exports/delete`, `Frigate Restart`, `camera/toggle` optional konfigurierbar) erfordern `user.is_admin` im HA-WebSocket-Handler (`@websocket_api.require_admin`).
5. **Datenschutz & Diagnostics-Redaction:**
   - `diagnostics.py` nutzt `homeassistant.components.diagnostics.async_redact_data` für Credentials, Tokens, RTSP-URLs mit Passwörtern und Signaturschlüssel. Keine Secrets in Logs.

### 5.2 CI/CD-Pipeline-Blueprint (Neueste Versionen)
Für das Ziel-Repository (`dkape/ha-frigate-station`) wird eine mehrstufige GitHub/Gitea-Actions-Pipeline vorgeschrieben:

| Stage | Werkzeuge (neueste Versionen) | Prüfkriterien / Gate |
| :--- | :--- | :--- |
| **Python Static & Types** | Python `3.13/3.14`, `ruff`, `mypy --strict`, `bandit` | 0 Lint-Fehler, 0 strikte Typfehler, 0 Bandit High/Medium Findings |
| **Python Unit & Integration** | `pytest`, `pytest-homeassistant-custom-component`, `pytest-cov` | ≥ 85 % Test-Coverage (Config Flow, Proxy-Signing, WS-API, MQTT-Bridge, Entities) |
| **HA Compliance** | `hassfest`, `hacs/action` | Valides `manifest.json`, `services.yaml`, `strings.json`/`translations/`, HACS-Validität |
| **Frontend Lint, Types & Unit** | Node `22 LTS`, `eslint`, `tsc --noEmit`, `vitest` | 0 Type-/Lint-Fehler; Timeline-Mathematik & State-Machine getestet |
| **E2E & Accessibility** | `playwright` + `@axe-core/playwright` | Monitor Center, Timeline-Scrubbing, PTZ-Overlay, Mobile-Viewport; 0 kritische A11y-Verstöße |
| **Security Scans** | `semgrep` (`--config=auto`), `trivy fs` | 0 CRITICAL/HIGH CVEs in Python- & NPM-Abhängigkeiten; 0 Semgrep-Errors |

---

## 6. Stufenplan (Umsetzung über untereinander abhängige Karten)

Der gesamte Rollout wird in **10 klar abgegrenzte, untereinander abhängige Karten (`FS-01` bis `FS-10`)** über 4 Phasen zerlegt. Jede Karte ist unabhängig prüf- und über einen eigenen PR testbar.

### 6.1 Abhängigkeitsgraph

```mermaid
flowchart TD
    FS01["FS-01: Repo-Bootstrap, HACS, CI/CD & Frigate-Mock"]
    FS02["FS-02: Core Integration, Config Flow & Frigate 0.18 API Client"]
    FS03["FS-03: Auth Proxy Views & HMAC-SHA256 Signing"]
    FS04["FS-04: MQTT Bridge & HA WebSocket API"]
    FS05["FS-05: HA Entity Platforms & Services"]
    FS06["FS-06: Frontend Foundation, High-Contrast Player & PTZ"]
    FS07["FS-07: Monitor Center Panel (Grid, Timeline, Live Drawer)"]
    FS08["FS-08: Ereignis-Explorer, Semantic Search & Export Vault"]
    FS09["FS-09: Modulare Lovelace Cards & Mobile-Optimierung"]
    FS10["FS-10: E2E/A11y/Security-Audit, Doku & Production Cutover"]

    FS01 --> FS02
    FS02 --> FS03
    FS02 --> FS04
    FS02 --> FS05
    FS04 --> FS05
    FS03 --> FS06
    FS04 --> FS06
    FS06 --> FS07
    FS04 --> FS07
    FS07 --> FS08
    FS06 --> FS09
    FS07 --> FS09
    FS05 --> FS10
    FS08 --> FS10
    FS09 --> FS10
```

### 6.2 Detaillierter Karten-Katalog

| Karte | Titel & Phase | Abhängig von | Umfang | Konkrete Liefergegenstände | Akzeptanzkriterien (DoD) |
| :--- | :--- | :--- | :---: | :--- | :--- |
| **FS-01** | **Repo-Bootstrap, HACS-Manifest, CI/CD & Frigate-0.18-Mock** *(Phase 1)* | — | M | Neues Repo `dkape/ha-frigate-station`, `hacs.json`, `manifest.json`, `.gitea/workflows/ci.yml` (Ruff, Mypy, Pytest, Vite, Semgrep, Trivy, Hassfest), Mock-Server-Fixtures für Frigate `0.18.2` | CI läuft auf leerem Skeleton grün; Mock-Fixtures bilden `cam_front`/`carport`/`garten`/`schuppen` ab |
| **FS-02** | **Core Backend: Config Flow, Async API Client & Coordinators** *(Phase 1)* | `FS-01` | M | `config_flow.py` (inkl. `full` vs. `ui_bridge` Modus), `api.py` (HTTP/TLS, Circuit Breaker), `coordinator.py`, `diagnostics.py` | Setup via UI funktioniert; `async_redact_data` verifiziert; Unit-Tests ≥ 90 % |
| **FS-03** | **Authenticated Media/VOD/WebRTC Proxy & HMAC Signing** *(Phase 1)* | `FS-02` | M | `signing.py` (HMAC-SHA256, ≤ 300 s TTL), `views.py` (Snapshots, Clips, VOD-HLS mit Range, WebRTC, Exports), Allowlist/Regex-Validierung | Traversal-/SSRF-Tests blockiert; abgelaufene/fremde User-Signaturen liefern `403` |
| **FS-04** | **MQTT-Bridge & HA WebSocket API (`frigate_station/*`)** *(Phase 1)* | `FS-02` | L | `mqtt_bridge.py` (`frigate/events`, `reviews`, `tracked_object_update`, `stats`), `ws_api.py` (alle 19 WS-Kommandos inkl. RBAC-Admin-Check) | Live-Events pushen in `< 200 ms` an WS-Clients; bestehende MQTT-Konsumenten bleiben unberührt |
| **FS-05** | **Vollständige HA Entity Platforms & Services** *(Phase 2)* | `FS-02`, `FS-04` | L | `camera.py`, `binary_sensor.py`, `sensor.py` (inkl. Face/LPR/Audio/Custom Class), `switch.py`, `number.py`, `select.py`, `image.py`, `button.py`, `update.py`, `services.py` | Parität zu allen relevanten Frigate-0.18-Entitäten im `full`-Modus; im `ui_bridge`-Modus sauber unterdrückt |
| **FS-06** | **Frontend Foundation: Lit 3, Obsidian Tokens, High-Contrast Player & PTZ** *(Phase 2)* | `FS-03`, `FS-04` | L | Vite/Lit/TS-Setup, Design Tokens, adaptiver Player (WebRTC → MSE → HLS), High-Contrast HUD (`>= 7:1`), ONVIF-PTZ-Overlay, Quick-Toggles, Zonen-SVG | Live-Start `< 500 ms` im LAN; Player übersteht Kamera-Offline-State mit Diagnose-Banner |
| **FS-07** | **Monitor Center Sidebar Panel: Multi-Grid, 24/7-Timeline & Live Drawer** *(Phase 2)* | `FS-04`, `FS-06` | L | `panel.py`, 3-Zonen-Workspace, Layouts (`1x1`, `2x2`, `1+3`, `Birdseye`), 60fps-Canvas-Timeline (gekoppelt), Echtzeit-Event-Drawer mit 1-Klick-Playback | Synchrones Scrubbing auf `cam_front` + `cam_carport` ohne Media Browser; `< 16 ms` Frame-Budget |
| **FS-08** | **Ereignis-Explorer, Review-Queue, Semantic Search & Export Vault** *(Phase 3)* | `FS-07` | L | Alerts/Detections-Tabs, Facetten-Filter (Face/LPR/Zone/Audio/Klassifikation), Semantic Search, GenAI-Badges, Inline-Export-Auswahl `[Start..Ende]`, Export-Tresor | Review-Abhaken synchronisiert zurück nach Frigate; Clip-Export erzeugt direkten MP4-Download |
| **FS-09** | **Modulare Lovelace Cards & Mobile-Optimierung** *(Phase 3)* | `FS-06`, `FS-07` | M | `frigate-station-camera-card` (mit Inline-Aufnahme-Drawer!), `frigate-station-events-card`, `frigate-station-status-card`, UI-Visual-Editor, Mobile Bottom Sheet | Alle Cards per HA-UI konfigurierbar; 48px Touch-Targets auf Smartphone/Tablet getestet |
| **FS-10** | **E2E-/A11y-/Security-Audit, Pi-Benchmarking & Production Cutover** *(Phase 4)* | `FS-05`, `FS-08`, `FS-09` | M | Playwright-Suite + `axe-core`, Lasttest auf Tablet/HA-Host, Betriebs-Doku, stufenweiser Cutover (`ui_bridge` → `full`) mit Rollback-Plan | 0 Critical/High Security- & A11y-Findings; Parallelbetrieb 48 h stabil vor Deaktivierung der alten Integration |

### 6.3 Umsetzungsphasen (Phase 1 – Phase 4)
Die Meilensteine `FS-01` bis `FS-10` gliedern sich in vier aufeinander aufbauende Umsetzungsphasen:
- **Phase 1 (Architektur):** Architektur, UI/UX-Wireframes & Stufenplan (`FS-01`..`FS-10`).
- **Phase 2 (Fundament):** `FS-01` + `FS-02` + `FS-03` + `FS-04` (Repo-Bootstrap, Backend-Fundament, Proxy & WebSocket-API).
- **Phase 3 (Integration & UI):** `FS-05` + `FS-06` + `FS-07` (HA-Entities, High-Contrast Player, Monitor Center Panel & 24/7-Timeline).
- **Phase 4 (Feinschliff & Cutover):** `FS-08` + `FS-09` + `FS-10` (Explorer, Semantic Search, Export Vault, Lovelace Cards, E2E-Audit & Cutover).

---

## 7. Architekturentscheidungen

Alle vier Architekturentscheidungen wurden im Design festgelegt und in Code sowie Konfiguration umgesetzt:

1. **Repository-Ort (`dkape/ha-frigate-station`):** **Beschlossen (HACS-kompatibel).** Eigenes HACS-kompatibles Code-Repository unter `dkape/ha-frigate-station` (`hacs.json`, `manifest.json`, `.gitea/workflows/ci.yml`).
2. **Migrationspfad über `ui_bridge`-Modus:** **Beschlossen.** Risikofreier Parallelbetrieb im Default-Modus `ui_bridge` neben der offiziellen `frigate`-Integration bis zur späteren Umschaltung auf `full`.
3. **Frigate-Upstream-Verbindung:** **Beschlossen (`http`).** Interne LAN-HTTP-Verbindung über Port `5000` (`DEFAULT_BASE_URL = "http://frigate.local:5000"`).
4. **Disk-Schutz-Policy für Exporte & Frigate-Host-Kapazität:** **Beschlossen (`5 %` min. freier Speicher, max. `30` Tage Export-Retention).**
   - `frigate_station` konfiguriert `min_free_disk_percent = 5.0` und `export_retention_days = 30` (UI Config/Options Flow + `ws_api.py` `disk_policy` + Warn-/Block-Banner in `<fs-system-status>`).
   - Frigate Host wurde online von `64 GiB` auf `300 GiB` erweitert (`/var/lib/frigate/media`, ~20 % Belegung).
   - Frigate `/opt/frigate/config/config.yml` Retention erhöht: `record.alerts.retain.days: 30`, `record.detections.retain.days: 30`, `snapshots.retain.default: 30`, `cam_front.record.motion.days: 7`.
