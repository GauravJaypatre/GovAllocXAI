// API client for the GovAllocXAI v2 backend (official COFOG data, no demo numbers).
const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "/api").replace(/\/+$/, "");

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * Fetch JSON, retrying on network errors / 502 / 503 / 504 (backend cold start can take ~60 s).
 * onRetry(attempt) is called before each retry so the UI can show a "warming up" message.
 */
async function request(path, options = {}, { onRetry, retries = 12, delayMs = 5000 } = {}) {
  let lastError;
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(`${API_BASE_URL}${path}`, options);
      if (res.ok) return await res.json();
      if (![502, 503, 504].includes(res.status)) {
        let detail = `${res.status} ${res.statusText}`;
        try {
          const body = await res.json();
          if (body?.detail) detail = typeof body.detail === "string" ? body.detail : JSON.stringify(body.detail);
        } catch { /* not JSON */ }
        const err = new Error(detail);
        err.fatal = true;
        throw err;
      }
      lastError = new Error("The backend is still starting up.");
    } catch (e) {
      if (e.fatal) throw e;
      lastError = e;
    }
    if (attempt < retries) {
      onRetry?.(attempt + 1);
      await sleep(delayMs);
    }
  }
  throw new Error(`Backend unreachable after several attempts (${lastError?.message ?? "unknown error"}). Is it running?`);
}

export const getHealth = (opts) => request("/v2/health", {}, opts);
// Precomputed static files (served from the CDN) make the default view instant, even on slow connections or while the free API server sleeps.
async function getStatic(path) {
  try {
    const res = await fetch(`${import.meta.env.BASE_URL || "/"}precomputed/${path}`);
    if (res.ok) return await res.json();
  } catch { /* fall back to the API */ }
  return null;
}

export const getEconomies = async (opts) => (await getStatic("economies.json")) || request("/v2/economies", {}, opts);

const PRESET_SPECS = [
  {
    file: "presets/preset1_IND.json",
    iso3: "IND",
    panel: "cofog10",
    totalBudgetUsd: 450000000000,
    overrides: {
      gdp_growth_pct: 7.8, inflation_pct: 5.1, unemployment_pct: 4.2, pop_65plus_pct: 6.9,
      pop_0_14_pct: 25.5, tax_revenue_pct_gdp: 18.5, central_gov_debt_pct_gdp: 56.0,
      urban_pop_pct: 36.0, trade_pct_gdp: 48.0, internet_users_pct: 55.0,
    },
  },
  {
    file: "presets/preset2_DEU.json",
    iso3: "DEU",
    panel: "cofog16",
    totalBudgetUsd: 650000000000,
    overrides: {
      gdp_growth_pct: 1.3, inflation_pct: 2.2, unemployment_pct: 3.6, pop_65plus_pct: 22.8,
      pop_0_14_pct: 13.8, tax_revenue_pct_gdp: 39.5, central_gov_debt_pct_gdp: 66.0,
      life_expectancy: 81.2, urban_pop_pct: 77.5, gov_effectiveness_wgi: 1.6, rule_of_law_wgi: 1.5,
    },
  },
  {
    file: "presets/preset3_BRA.json",
    iso3: "BRA",
    panel: "cofog10",
    totalBudgetUsd: 320000000000,
    overrides: {
      gdp_growth_pct: -0.5, inflation_pct: 8.5, unemployment_pct: 8.8, central_gov_debt_pct_gdp: 88.0,
      tax_revenue_pct_gdp: 31.0, pop_65plus_pct: 10.2, pop_0_14_pct: 20.1,
      industry_value_added_pct_gdp: 24.0, agri_value_added_pct_gdp: 6.5, urban_pop_pct: 87.0,
    },
  },
];

function sameOverrides(a = {}, b = {}) {
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => Object.prototype.hasOwnProperty.call(b, k) && a[k] === b[k]);
}

/** POST /api/v2/recommend */
export async function recommendBudget({ iso3, year, panel = "cofog10", shock, overrides, limeSector, totalBudgetUsd }, opts) {
  const isDefault = !year && !shock && !limeSector && !totalBudgetUsd && !(overrides && Object.keys(overrides).length);
  if (isDefault) {
    const pre = await getStatic(`${panel}/${iso3}.json`);
    if (pre) return pre;
  }

  // Precomputed Evaluator Presets for zero-latency, fail-safe live presentations
  if (!year && !shock && !limeSector) {
    for (const p of PRESET_SPECS) {
      if (iso3 === p.iso3 && panel === p.panel && totalBudgetUsd === p.totalBudgetUsd && sameOverrides(overrides, p.overrides)) {
        const hit = await getStatic(p.file);
        if (hit) return hit;
      }
    }
  }

  const body = { iso3, panel };
  if (year) body.year = Number(year);
  if (shock) body.shock = shock;
  if (overrides && Object.keys(overrides).length) body.overrides = overrides;
  if (limeSector) body.lime_sector = limeSector;
  if (totalBudgetUsd) body.total_budget_usd = totalBudgetUsd;
  return request(
    "/v2/recommend",
    { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) },
    opts,
  );
}

export const PANELS = {
  cofog10: "10 COFOG divisions (85 economies, incl. developing)",
  cofog16: "16 COFOG functions (36 Eurostat/OECD economies)",
};
export const SHOCK_LABELS = {
  recession: "Recession (GDP -5 pp, unemployment +3 pp, debt +15 pp)",
  stagflation: "Stagflation (GDP -2 pp, inflation +8 pp, unemployment +2 pp)",
  severe_stress: "Severe stress (GDP -15 pp, inflation +12 pp, debt +35 pp)",
};
export const DISCLAIMER =
  "Decision-support recommendation learned from peer economies; not a causal estimate and not a decision.";
