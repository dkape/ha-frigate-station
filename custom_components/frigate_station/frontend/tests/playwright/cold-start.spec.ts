import { expect, test } from "@playwright/test";

test.describe("Lovelace Dashboard Cold-Start (no sidebar panel warm-up)", () => {
  test("renders all 3 Lovelace cards directly on cold boot via extra JS module", async ({
    page,
  }) => {
    await page.goto("/harness.html?view=cards&boot=cold-extra-js&theme=dark");
    await page.waitForFunction(
      () => (window as unknown as { __FS_BOOT_READY__?: boolean }).__FS_BOOT_READY__ === true,
    );

    // Verify custom elements were NOT pre-defined before __haLoadExtraModules ran,
    // and that <frigate-station-panel> was never mounted.
    const bootState = await page.evaluate(() => {
      const win = window as unknown as {
        __FS_PRE_BOOT_DEFINED__?: Record<string, boolean>;
        customCards?: Array<{ type: string }>;
      };
      return {
        preBoot: win.__FS_PRE_BOOT_DEFINED__,
        panelMounted: document.querySelector("frigate-station-panel") !== null,
        defined: {
          cameraCard: Boolean(customElements.get("frigate-station-camera-card")),
          eventsCard: Boolean(customElements.get("frigate-station-events-card")),
          statusCard: Boolean(customElements.get("frigate-station-status-card")),
          cameraEditor: Boolean(customElements.get("frigate-station-camera-card-editor")),
          eventsEditor: Boolean(customElements.get("frigate-station-events-card-editor")),
          statusEditor: Boolean(customElements.get("frigate-station-status-card-editor")),
        },
        customCardTypes: (win.customCards ?? []).map((c) => c.type),
      };
    });

    expect(bootState.preBoot).toEqual({
      panel: false,
      cameraCard: false,
      eventsCard: false,
      statusCard: false,
    });
    expect(bootState.panelMounted).toBe(false);
    expect(bootState.defined).toEqual({
      cameraCard: true,
      eventsCard: true,
      statusCard: true,
      cameraEditor: true,
      eventsEditor: true,
      statusEditor: true,
    });
    expect(bootState.customCardTypes).toEqual(
      expect.arrayContaining([
        "frigate-station-camera-card",
        "frigate-station-events-card",
        "frigate-station-status-card",
      ]),
    );

    // Camera Card renders its live camera tile without visiting /frigate-station first
    const cameraCard = page.locator("frigate-station-camera-card");
    await expect(cameraCard.locator("fs-camera-tile")).toBeVisible({ timeout: 10_000 });
    await expect(cameraCard.getByText("cam_front").first()).toBeVisible();

    // Events Card renders event rows
    const eventsCard = page.locator("frigate-station-events-card");
    await expect(eventsCard.locator(".event-row").first()).toBeVisible({ timeout: 10_000 });
    await expect(eventsCard.getByText(/person/i).first()).toBeVisible();

    // Status Card renders KPI metrics & detector info
    const statusCard = page.locator("frigate-station-status-card");
    await expect(statusCard.getByText("2 / 3")).toBeVisible({ timeout: 10_000 });
    await expect(statusCard.getByText(/11\.4 ms/)).toBeVisible();
  });

  test("recovers automatically from transient cold-start WS errors on next hass update", async ({
    page,
  }) => {
    await page.goto("/harness.html?view=cards&boot=cold-extra-js&fail_first_ws=1&theme=dark");

    const cameraCard = page.locator("frigate-station-camera-card");
    const eventsCard = page.locator("frigate-station-events-card");
    const statusCard = page.locator("frigate-station-status-card");

    // All three cards display an accessible error alert + retry control instead of staying blank
    await expect(cameraCard.getByRole("alert")).toBeVisible({ timeout: 10_000 });
    await expect(eventsCard.getByRole("alert")).toBeVisible({ timeout: 10_000 });
    await expect(statusCard.getByRole("alert")).toBeVisible({ timeout: 10_000 });

    // Simulate a subsequent Home Assistant hass state update
    await page.evaluate(() => {
      const update = (window as unknown as { __FS_UPDATE_HASS__?: () => void })
        .__FS_UPDATE_HASS__;
      update?.();
    });

    // All three cards must automatically retry and render full content (no stuck error latch)
    await expect(cameraCard.locator("fs-camera-tile")).toBeVisible({ timeout: 10_000 });
    await expect(eventsCard.locator(".event-row").first()).toBeVisible({ timeout: 10_000 });
    await expect(statusCard.getByText("2 / 3")).toBeVisible({ timeout: 10_000 });

    await expect(cameraCard.getByRole("alert")).toHaveCount(0);
    await expect(eventsCard.getByRole("alert")).toHaveCount(0);
  });
});
