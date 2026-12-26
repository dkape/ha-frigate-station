import type { StorageMountStats } from "../types.js";

/** Format Unix seconds into HH:MM:SS (24h, de-DE locale). */
export function formatTime(unixSec: number | null | undefined): string {
  if (!unixSec || !Number.isFinite(unixSec)) {
    return "--:--:--";
  }
  return new Date(unixSec * 1000).toLocaleTimeString("de-DE", {
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

/** Format Unix seconds into DD.MM. HH:MM:SS. */
export function formatDateTime(unixSec: number | null | undefined): string {
  if (!unixSec || !Number.isFinite(unixSec)) {
    return "unbekannt";
  }
  const dt = new Date(unixSec * 1000);
  const datePart = dt.toLocaleDateString("de-DE", {
    day: "2-digit",
    month: "2-digit",
  });
  return `${datePart} ${formatTime(unixSec)}`;
}

/** Format duration between start and end timestamps. */
export function formatDuration(startSec: number, endSec: number | null | undefined): string {
  if (!endSec || endSec <= startSec) {
    return "laufend";
  }
  const total = Math.round(endSec - startSec);
  if (total < 60) {
    return `${total}s`;
  }
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}m ${secs.toString().padStart(2, "0")}s`;
}

/** Convert 0..1 confidence score to integer percentage. */
export function formatScorePercent(score: number | null | undefined): string {
  if (typeof score !== "number" || !Number.isFinite(score) || score <= 0) {
    return "";
  }
  const pct = score <= 1 ? Math.round(score * 100) : Math.round(score);
  return `${Math.min(100, Math.max(0, pct))}%`;
}

/** Format seconds into human-readable uptime. */
export function formatUptime(seconds: number | null | undefined): string {
  if (!seconds || !Number.isFinite(seconds) || seconds < 0) {
    return "--";
  }
  const days = Math.floor(seconds / 86400);
  const hours = Math.floor((seconds % 86400) / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (days > 0) return `${days}d ${hours}h`;
  if (hours > 0) return `${hours}h ${mins}m`;
  return `${mins}m`;
}

export interface StorageSummary {
  maxUsedPercent: number;
  usedGiB: number;
  totalGiB: number;
  criticalMount: string | null;
  level: "ok" | "warning" | "critical";
}

/** Evaluate Frigate storage mounts and detect high disk utilization (>= 85% / >= 90%). */
export function computeStorageStatus(
  storage: Record<string, StorageMountStats> | undefined,
): StorageSummary {
  if (!storage || Object.keys(storage).length === 0) {
    return {
      maxUsedPercent: 0,
      usedGiB: 0,
      totalGiB: 0,
      criticalMount: null,
      level: "ok",
    };
  }

  let maxPct = 0;
  let usedGiB = 0;
  let totalGiB = 0;
  let criticalMount: string | null = null;

  for (const [mount, stats] of Object.entries(storage)) {
    const total = Number(stats?.total ?? 0);
    const used = Number(stats?.used ?? 0);
    if (total <= 0) continue;
    const pct = (used / total) * 100;
    if (pct >= maxPct) {
      maxPct = pct;
      // Frigate reports MB in /api/stats storage blocks.
      usedGiB = used >= 1_000_000_000 ? used / 1024 ** 3 : used / 1024;
      totalGiB = total >= 1_000_000_000 ? total / 1024 ** 3 : total / 1024;
      criticalMount = mount;
    }
  }

  const roundedPct = Math.round(maxPct * 10) / 10;
  const level =
    roundedPct >= 90 ? "critical" : roundedPct >= 85 ? "warning" : "ok";

  return {
    maxUsedPercent: roundedPct,
    usedGiB: Math.round(usedGiB * 10) / 10,
    totalGiB: Math.round(totalGiB * 10) / 10,
    criticalMount,
    level,
  };
}
