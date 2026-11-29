// AI-generated insights from report data (rule-based analysis).
// Swap in a real LLM API call to make these fully generative.

import type { ReportsData } from "./reports-data";

export interface Insight {
  tone: "positive" | "warning" | "neutral";
  title: string;
  detail: string;
}

export function generateInsights(data: ReportsData): Insight[] {
  const insights: Insight[] = [];
  const m = data.monthly;
  const last3 = m.slice(-3);
  const prev3 = m.slice(-6, -3);

  // Revenue trend
  const last3Rev = last3.reduce((s, d) => s + d.revenue, 0);
  const prev3Rev = prev3.reduce((s, d) => s + d.revenue, 0);
  if (prev3Rev > 0) {
    const change = Math.round(((last3Rev - prev3Rev) / prev3Rev) * 100);
    insights.push({
      tone: change >= 0 ? "positive" : "warning",
      title:
        change >= 0
          ? `Revenue up ${change}% quarter-over-quarter`
          : `Revenue down ${Math.abs(change)}% quarter-over-quarter`,
      detail:
        change >= 0
          ? `The last 3 months brought in $${last3Rev.toLocaleString()} vs $${prev3Rev.toLocaleString()} the 3 months before. Keep investing in what's working.`
          : `The last 3 months brought in $${last3Rev.toLocaleString()} vs $${prev3Rev.toLocaleString()} previously. Review stalled deals and follow up on negotiation-stage pipeline.`,
    });
  }

  // Win rate
  if (data.wonDeals + data.lostDeals > 0) {
    insights.push({
      tone:
        data.winRate >= 50
          ? "positive"
          : data.winRate >= 30
            ? "neutral"
            : "warning",
      title: `${data.winRate}% win rate across ${data.wonDeals + data.lostDeals} closed deals`,
      detail:
        data.winRate >= 50
          ? `You're closing more than you lose, with an average won deal of $${data.avgDealSize.toLocaleString()}.`
          : "Consider tightening qualification criteria — deals that reach negotiation convert better than those rushed to proposal.",
    });
  }

  // Best conversion source
  const sources = data.bySource.filter((s) => s.leads >= 2);
  if (sources.length > 0) {
    const best = [...sources].sort((a, b) => b.rate - a.rate)[0];
    const worst = [...sources].sort((a, b) => a.rate - b.rate)[0];
    insights.push({
      tone: "neutral",
      title: `"${best.source}" is your best-converting lead source at ${best.rate}%`,
      detail:
        worst.source !== best.source && worst.rate < best.rate
          ? `Compare that to "${worst.source}" at ${worst.rate}% — consider shifting lead-gen budget toward ${best.source}.`
          : `Across ${best.leads} leads from this source, ${best.converted} converted.`,
    });
  }

  // Monthly conversion trend
  const rateNow = last3.reduce((s, d) => s + d.conversionRate, 0) / (last3.length || 1);
  const ratePrev = prev3.reduce((s, d) => s + d.conversionRate, 0) / (prev3.length || 1);
  if (prev3Rev > 0 || prev3.some((d) => d.leadsCreated > 0)) {
    const diff = Math.round(rateNow - ratePrev);
    if (diff !== 0) {
      insights.push({
        tone: diff > 0 ? "positive" : "warning",
        title: `Lead conversion ${diff > 0 ? "improved" : "slipped"} ${Math.abs(diff)} points`,
        detail: `Recent months average ${Math.round(rateNow)}% lead→customer conversion vs ${Math.round(ratePrev)}% before. ${diff > 0
            ? "Your scoring and follow-up process appears to be paying off."
            : "Try re-scoring stale leads and prioritizing high-score follow-ups in the Leads page."
          }`,
      });
    }
  }

  // Open pipeline reminder
  const openDeals = data.totalDeals - data.wonDeals - data.lostDeals;
  if (openDeals > 0) {
    insights.push({
      tone: "neutral",
      title: `${openDeals} deals still open in the pipeline`,
      detail:
        "Check the Deals page for negotiation-stage opportunities — those are your fastest wins.",
    });
  }

  return insights;
}
