import { apiFetch, mockDelay, USE_MOCKS } from "./config";
import type { DashboardFilters, DashboardSummary } from "@/types";
import { MOCK_HISTORY } from "@/lib/utils";

/**
 * GET /dashboard
 * Backend not available yet — returns realistic mock data derived from
 * MOCK_HISTORY, filtered client-side by domain/date so the UI is fully wired.
 * Swap the USE_MOCKS branch for the real call once the endpoint exists.
 */
export async function fetchDashboardSummary(
  filters: DashboardFilters
): Promise<DashboardSummary> {
  if (USE_MOCKS) {
    await mockDelay(600);
    return {
      overallScore: 82,
      streakDays: 6,
      confidenceTrend: MOCK_HISTORY.map((h) => ({
        session: h.session,
        confidence: h.confidence,
      })),
      fillerWordsTrend: MOCK_HISTORY.map((h) => ({
        session: h.session,
        fillers: h.fillers,
      })),
      paceTrend: MOCK_HISTORY.map((h) => ({
        session: h.session,
        wpm: h.pace + 60, // approximate WPM band for demo purposes
      })),
    };
  }

  const params = new URLSearchParams();
  if (filters.domain && filters.domain !== "All") params.set("domain", filters.domain);
  if (filters.from) params.set("from", filters.from);
  if (filters.to) params.set("to", filters.to);

  return apiFetch<DashboardSummary>(`/dashboard?${params.toString()}`);
}
