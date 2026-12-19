/// <reference types="node" />
import fs from "node:fs";
import path from "node:path";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";

const REPORT_DIR = path.resolve(process.cwd(), "playwright-report");
const SUMMARY_FILE = path.join(REPORT_DIR, "a11y-summary.json");

interface A11yAuditRecord {
  project: string;
  scenario: string;
  critical: number;
  serious: number;
  moderate: number;
  minor: number;
  violations: Array<{ id: string; impact: string; description: string; nodes: number }>;
}

function appendAuditSummary(record: A11yAuditRecord): void {
  fs.mkdirSync(REPORT_DIR, { recursive: true });
  let existing: A11yAuditRecord[] = [];
  if (fs.existsSync(SUMMARY_FILE)) {
    try {
      existing = JSON.parse(fs.readFileSync(SUMMARY_FILE, "utf8")) as A11yAuditRecord[];
    } catch {
      existing = [];
    }
  }
  existing.push(record);
  fs.writeFileSync(SUMMARY_FILE, JSON.stringify(existing, null, 2), "utf8");
}

async function runAxeGate(page: Page, project: string, scenario: string): Promise<void> {
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
    .analyze();

  const counts = { critical: 0, serious: 0, moderate: 0, minor: 0 };
  const mapped = results.violations.map((v) => {
    const impact = (v.impact ?? "minor") as keyof typeof counts;
    if (impact in counts) {
      counts[impact] += 1;
    }
    return {
      id: v.id,
      impact: v.impact ?? "unknown",
      description: v.description,
      nodes: v.nodes.length,
    };
  });

  appendAuditSummary({
    project,
    scenario,
    ...counts,
    violations: mapped,
  });

  const blocking = results.violations.filter(
    (v) => v.impact === "critical" || v.impact === "serious",
  );
  expect(
    blocking,
    `Axe Critical/Serious violations in ${project} (${scenario}): ${JSON.stringify(blocking, null, 2)}`,
  ).toHaveLength(0);
}

async function expectNoHorizontalOverflow(page: Page): Promise<void> {
  const overflow = await page.evaluate(() => {
    return document.documentElement.scrollWidth > window.innerWidth;
  });
  expect(overflow).toBe(false);
}

for (const theme of ["dark", "light"] as const) {
  test(`@a11y Monitor Panel E2E & WCAG 2.2 AA Audit (${theme})`, async ({ page }, testInfo) => {
    await page.goto(`/harness.html?view=panel&theme=${theme}`);
    const panel = page.locator("frigate-station-panel");
    await expect(panel).toBeVisible();

    // Wait for initial WS config/cameras render
    await expect(panel.locator("fs-camera-tile").first()).toBeVisible({ timeout: 10_000 });
    await expect(panel.getByText("cam_front").locator("visible=true").first()).toBeVisible();

    // Run A11y audit on Monitor Center view
    await runAxeGate(page, testInfo.project.name, `panel-monitor-${theme}`);
    await expectNoHorizontalOverflow(page);

    // Simulate live push event
    await page.evaluate(() => {
      const push = (window as unknown as { __FS_PUSH_EVENT__?: (ev: unknown) => void })
        .__FS_PUSH_EVENT__;
      push?.({
        type: "event",
        after: {
          id: "ev-live-99",
          camera: "cam_front",
          label: "person",
          score: 0.96,
          top_score: 0.96,
          start_time: Math.floor(Date.now() / 1000),
          end_time: null,
          has_clip: false,
          has_snapshot: true,
          retain_indefinitely: false,
          zones: ["einfahrt"],
        },
      });
    });

    // Switch to Ereignisse & Review tab
    const eventsTab = panel.getByRole("button", { name: /Ereignisse & Review/i });
    await eventsTab.click();
    await runAxeGate(page, testInfo.project.name, `panel-events-${theme}`);
    await expectNoHorizontalOverflow(page);

    // Switch to System & KI tab
    const systemTab = panel.getByRole("button", { name: /System & KI/i });
    await systemTab.click();
    await expect(panel.getByText(/System-Diagnose|Coral|Speicher/i).first()).toBeVisible();
    await runAxeGate(page, testInfo.project.name, `panel-system-${theme}`);
    await expectNoHorizontalOverflow(page);

    // Keyboard navigation back to Monitor Center
    const monitorTab = panel.getByRole("button", { name: /Monitor Center/i });
    await monitorTab.focus();
    await page.keyboard.press("Enter");
    await expect(panel.locator("fs-camera-tile").first()).toBeVisible();
  });
}

test("@a11y Mobile Bottom Sheet Focus-Trap, Escape & WCAG 2.2 AA Audit", async ({
  page,
}, testInfo) => {
  await page.goto("/harness.html?view=bottom-sheet&theme=dark");
  const trigger = page.locator("#open-sheet-btn");
  const sheet = page.locator("fs-bottom-sheet");

  await expect(trigger).toBeVisible();
  await trigger.click();

  // Sheet should open and expose tab controls
  const ptzTab = sheet.getByRole("tab").first();
  await expect(ptzTab).toBeVisible({ timeout: 5_000 });

  await runAxeGate(page, testInfo.project.name, "bottom-sheet-open");
  await expectNoHorizontalOverflow(page);

  // Switch tab inside bottom sheet
  const secondTab = sheet.getByRole("tab").nth(1);
  if ((await secondTab.count()) > 0) {
    await secondTab.click();
  }

  // Close with Escape and verify focus returns to trigger button
  await page.keyboard.press("Escape");
  await expect(ptzTab).toBeHidden();
  await expect(trigger).toBeFocused();
});

for (const theme of ["dark", "light"] as const) {
  test(`@a11y Lovelace Cards & Editors WCAG 2.2 AA Audit (${theme})`, async ({
    page,
  }, testInfo) => {
    await page.goto(`/harness.html?view=cards&theme=${theme}`);
    await expect(page.locator("frigate-station-camera-card")).toBeVisible();
    await expect(page.locator("frigate-station-events-card")).toBeVisible();
    await expect(page.locator("frigate-station-status-card")).toBeVisible();
    await expect(page.locator("frigate-station-camera-card-editor")).toBeVisible();
    await expect(page.locator("frigate-station-events-card-editor")).toBeVisible();
    await expect(page.locator("frigate-station-status-card-editor")).toBeVisible();

    // Interact with camera card editor and verify config-changed fires
    const configChanged = await page.evaluate(() => {
      return new Promise<boolean>((resolve) => {
        const editor = document.querySelector("frigate-station-camera-card-editor");
        if (!editor) {
          resolve(false);
          return;
        }
        editor.addEventListener("config-changed", () => resolve(true), { once: true });
        const input = editor.shadowRoot?.querySelector("input, select") as
          | HTMLInputElement
          | HTMLSelectElement
          | null;
        if (!input) {
          resolve(false);
          return;
        }
        if (input instanceof HTMLInputElement && input.type === "checkbox") {
          input.click();
        } else {
          input.value = "cam_carport";
          input.dispatchEvent(new Event("change", { bubbles: true }));
        }
      });
    });
    expect(configChanged).toBe(true);

    await runAxeGate(page, testInfo.project.name, `cards-and-editors-${theme}`);
    await expectNoHorizontalOverflow(page);
  });
}
