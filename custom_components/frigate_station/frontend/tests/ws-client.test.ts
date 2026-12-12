import { describe, expect, it, vi } from "vitest";
import {
  FrigateStationClient,
  isSafeMediaUrl,
  isSafeWsProxyUrl,
  parseTokenExpiryMs,
} from "../src/api/ws-client.js";
import type { HomeAssistant } from "../src/types.js";

describe("isSafeMediaUrl", () => {
  it("accepts signed frigate_station proxy paths", () => {
    const valid =
      "/api/frigate_station/media/snapshot/cam_front/latest.jpg?uid=u1&exp=999&sig=abc";
    expect(isSafeMediaUrl(valid)).toBe(valid);
  });

  it("blocks javascript:, data:, external hosts, protocol-relative, and traversal URLs", () => {
    expect(isSafeMediaUrl("javascript:alert(1)")).toBeNull();
    expect(isSafeMediaUrl("data:text/html,<script>alert(1)</script>")).toBeNull();
    expect(isSafeMediaUrl("https://evil.example/api/frigate_station/x")).toBeNull();
    expect(isSafeMediaUrl("//evil.example/api/frigate_station/x")).toBeNull();
    expect(isSafeMediaUrl("/api/frigate_station/../../etc/passwd")).toBeNull();
    expect(isSafeMediaUrl("/api/frigate_station/test\nheader")).toBeNull();
    expect(isSafeMediaUrl("")).toBeNull();
    expect(isSafeMediaUrl(null)).toBeNull();
  });
});

describe("isSafeWsProxyUrl & parseTokenExpiryMs", () => {
  it("resolves valid proxy paths to same-origin ws/wss URLs and blocks unsafe inputs", () => {
    const valid = "/api/frigate_station/webrtc/cam_front/ws?uid=u1&exp=1765287400&sig=ok";
    const resolved = isSafeWsProxyUrl(valid);
    expect(resolved).toMatch(/^wss?:\/\/[^/]+\/api\/frigate_station\/webrtc\/cam_front\/ws\?/);
    expect(isSafeWsProxyUrl("//evil.example/api/frigate_station/ws")).toBeNull();
    expect(isSafeWsProxyUrl("https://evil.example/ws")).toBeNull();
    expect(isSafeWsProxyUrl("/api/frigate_station/../secret")).toBeNull();
    expect(parseTokenExpiryMs(valid)).toBe(1_765_287_400_000);
    expect(parseTokenExpiryMs("/api/frigate_station/noexp")).toBeNull();
  });
});

describe("FrigateStationClient", () => {
  it("dispatches expected WebSocket payloads", async () => {
    const callWS = vi.fn(async (msg: Record<string, unknown>) => {
      if (msg.type === "frigate_station/events/list") {
        return { events: [{ id: "ev-1", camera: "cam_front", label: "person" }] };
      }
      if (msg.type === "frigate_station/ptz/command") {
        return { camera: "cam_front", action: "move", ok: true };
      }
      if (msg.type === "frigate_station/recordings/segments") {
        return { camera: "cam_front", segments: [{ id: "s1", start_time: 10, end_time: 20, duration: 10, motion: 1, objects: 1, events: 1 }] };
      }
      return {};
    });

    const hass: HomeAssistant = { callWS: callWS as HomeAssistant["callWS"] };
    const client = new FrigateStationClient(hass);

    const events = await client.listEvents({ cameras: ["cam_front"], limit: 10 });
    expect(events).toHaveLength(1);
    expect(callWS).toHaveBeenCalledWith({
      type: "frigate_station/events/list",
      cameras: ["cam_front"],
      limit: 10,
    });

    const ptz = await client.sendPtzCommand({
      camera: "cam_front",
      action: "move",
      direction: "left",
    });
    expect(ptz.ok).toBe(true);

    const segments = await client.getRecordingSegments("cam_front", 100, 200);
    expect(segments).toHaveLength(1);
  });

  it("dispatches player, ptz/info, vod/url, and camera/toggle commands", async () => {
    const callWS = vi.fn(async (msg: Record<string, unknown>) => ({ ok: true, type: msg.type }));
    const hass: HomeAssistant = { callWS: callWS as HomeAssistant["callWS"] };
    const client = new FrigateStationClient(hass);

    await client.getStreamUrls("cam_front_sub", "cam_front");
    expect(callWS).toHaveBeenCalledWith({
      type: "frigate_station/stream/urls",
      stream: "cam_front_sub",
      camera: "cam_front",
    });

    await client.sendWebRtcOffer("cam_front_sub", "v=0\r\n");
    expect(callWS).toHaveBeenCalledWith({
      type: "frigate_station/stream/webrtc_offer",
      stream: "cam_front_sub",
      sdp: "v=0\r\n",
    });

    await client.getVodUrl("cam_front", 100.7, 220.2);
    expect(callWS).toHaveBeenCalledWith({
      type: "frigate_station/vod/url",
      camera: "cam_front",
      start: 100,
      end: 220,
    });

    await client.getPtzInfo("cam_front");
    expect(callWS).toHaveBeenCalledWith({
      type: "frigate_station/ptz/info",
      camera: "cam_front",
    });

    await client.toggleCameraFeature("cam_front", "detect", false);
    expect(callWS).toHaveBeenCalledWith({
      type: "frigate_station/camera/toggle",
      camera: "cam_front",
      feature: "detect",
      enabled: false,
    });

    await client.getRecordingSegmentsWithVod("cam_front", 100, 200);
    expect(callWS).toHaveBeenCalledWith({
      type: "frigate_station/recordings/segments",
      camera: "cam_front",
      after: 100,
      before: 200,
    });

    await client.getBirdseye();
    expect(callWS).toHaveBeenCalledWith({
      type: "frigate_station/birdseye",
      action: "get",
    });

    await client.setBirdseyeMode("motion");
    expect(callWS).toHaveBeenCalledWith({
      type: "frigate_station/birdseye",
      action: "set_mode",
      mode: "motion",
    });

    await client.toggleBirdseye(true);
    expect(callWS).toHaveBeenCalledWith({
      type: "frigate_station/birdseye",
      action: "toggle",
      enabled: true,
    });
  });

  it("dispatches semantic search and export vault commands", async () => {
    const callWS = vi.fn(async (msg: Record<string, unknown>) => {
      if (msg.type === "frigate_station/search/semantic") {
        return {
          query: "rotes Auto",
          search_type: "thumbnail",
          results: [{ id: "ev-sem-1", camera: "cam_front", label: "car", search_distance: 0.13 }],
        };
      }
      if (msg.type === "frigate_station/exports/list") {
        return {
          exports: [{ id: "exp-1", camera: "cam_front", name: "Clip", date: 1700000000, in_progress: false, export_case: null }],
        };
      }
      if (msg.type === "frigate_station/exports/create") {
        return { success: true, export_id: "exp-2", message: "ok" };
      }
      if (msg.type === "frigate_station/exports/delete") {
        return { deleted_ids: ["exp-1"], count: 1 };
      }
      return {};
    });

    const hass: HomeAssistant = { callWS: callWS as HomeAssistant["callWS"] };
    const client = new FrigateStationClient(hass);

    const sem = await client.searchSemantic({
      query: "rotes Auto",
      search_type: "thumbnail",
      cameras: ["cam_front"],
    });
    expect(sem.results).toHaveLength(1);
    expect(callWS).toHaveBeenCalledWith({
      type: "frigate_station/search/semantic",
      query: "rotes Auto",
      search_type: "thumbnail",
      cameras: ["cam_front"],
      limit: 25,
      offset: 0,
    });

    const exports = await client.listExports();
    expect(exports).toHaveLength(1);
    expect(callWS).toHaveBeenCalledWith({ type: "frigate_station/exports/list" });

    const created = await client.createExport({
      camera: "cam_front",
      start_time: 100.9,
      end_time: 200.4,
      source: "recordings",
    });
    expect(created.export_id).toBe("exp-2");
    expect(callWS).toHaveBeenCalledWith({
      type: "frigate_station/exports/create",
      camera: "cam_front",
      start_time: 100,
      end_time: 200,
      source: "recordings",
    });

    const deleted = await client.deleteExports(["exp-1"]);
    expect(deleted.count).toBe(1);
    expect(callWS).toHaveBeenCalledWith({
      type: "frigate_station/exports/delete",
      export_ids: ["exp-1"],
    });
  });
});
