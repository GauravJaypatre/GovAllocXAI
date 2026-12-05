/**
 * Metadata, validation, and API override builder for all 25 GovAllocXAI model features.
 * Keeps the 17 existing Advanced Options fields plus the 8 Additional indicators.
 */

export const CORE_OVERRIDE_KEYS = [
  "gdp_growth_pct",
  "inflation_pct",
  "unemployment_pct",
  "tax_revenue_pct_gdp",
  "central_gov_debt_pct_gdp",
  "total_expense_pct_gdp",
  "trade_pct_gdp",
  "pop_65plus_pct",
  "pop_0_14_pct",
  "urban_pop_pct",
  "life_expectancy",
  "internet_users_pct",
  "agri_value_added_pct_gdp",
  "industry_value_added_pct_gdp",
  "gov_effectiveness_wgi",
  "rule_of_law_wgi",
  "control_corruption_wgi",
];

export const ADDITIONAL_INDICATOR_FIELDS = [
  {
    inputKey: "gdp_usd",
    apiFeature: "log_gdp",
    label: "GDP",
    unit: "US$",
    placeholder: "e.g. 3500000000000",
    min: 0,
    minExclusive: true,
    transform: (v) => Math.log10(v),
  },
  {
    inputKey: "population",
    apiFeature: "log_pop",
    label: "Population",
    unit: "people",
    placeholder: "e.g. 1420000000",
    min: 0,
    minExclusive: true,
    transform: (v) => Math.log10(v),
  },
  {
    inputKey: "gdp_per_capita_usd",
    apiFeature: "gdp_per_capita_usd",
    label: "GDP per capita",
    unit: "US$",
    placeholder: "e.g. 2500",
    min: 0,
    minExclusive: true,
  },
  {
    inputKey: "under5_mortality",
    apiFeature: "under5_mortality",
    label: "Under-five mortality",
    unit: "per 1,000 live births",
    placeholder: "e.g. 28.0",
    min: 0,
    max: 1000,
  },
  {
    inputKey: "electricity_access_pct",
    apiFeature: "electricity_access_pct",
    label: "Electricity access",
    unit: "% of pop",
    placeholder: "e.g. 99.0",
    min: 0,
    max: 100,
  },
  {
    inputKey: "basic_water_access_pct",
    apiFeature: "basic_water_access_pct",
    label: "Basic water access",
    unit: "% of pop",
    placeholder: "e.g. 93.0",
    min: 0,
    max: 100,
  },
  {
    inputKey: "co2_per_capita_t",
    apiFeature: "co2_per_capita_t",
    label: "CO₂ emissions per capita",
    unit: "t/person",
    placeholder: "e.g. 2.0",
    min: 0,
  },
  {
    inputKey: "regulatory_quality_wgi",
    apiFeature: "regulatory_quality_wgi",
    label: "Regulatory quality",
    unit: "-2.5 to 2.5",
    placeholder: "e.g. -0.1",
    min: -2.5,
    max: 2.5,
  },
];

export const ALL_OVERRIDE_SPECS = [
  { inputKey: "gdp_growth_pct", apiFeature: "gdp_growth_pct", label: "GDP growth", unit: "%", min: -100 },
  { inputKey: "inflation_pct", apiFeature: "inflation_pct", label: "Inflation", unit: "%", min: -100 },
  { inputKey: "unemployment_pct", apiFeature: "unemployment_pct", label: "Unemployment", unit: "%", min: 0, max: 100 },
  { inputKey: "tax_revenue_pct_gdp", apiFeature: "tax_revenue_pct_gdp", label: "Tax revenue", unit: "% GDP", min: 0 },
  { inputKey: "central_gov_debt_pct_gdp", apiFeature: "central_gov_debt_pct_gdp", label: "Gov debt", unit: "% GDP", min: 0 },
  { inputKey: "total_expense_pct_gdp", apiFeature: "total_expense_pct_gdp", label: "Gov expense", unit: "% GDP", min: 0 },
  { inputKey: "trade_pct_gdp", apiFeature: "trade_pct_gdp", label: "Trade", unit: "% GDP", min: 0 },
  { inputKey: "pop_65plus_pct", apiFeature: "pop_65plus_pct", label: "Population 65+", unit: "%", min: 0, max: 100 },
  { inputKey: "pop_0_14_pct", apiFeature: "pop_0_14_pct", label: "Youth 0-14", unit: "%", min: 0, max: 100 },
  { inputKey: "urban_pop_pct", apiFeature: "urban_pop_pct", label: "Urban pop", unit: "%", min: 0, max: 100 },
  { inputKey: "life_expectancy", apiFeature: "life_expectancy", label: "Life expectancy", unit: "yrs", min: 0, minExclusive: true, max: 120 },
  { inputKey: "internet_users_pct", apiFeature: "internet_users_pct", label: "Internet users", unit: "%", min: 0, max: 100 },
  { inputKey: "agri_value_added_pct_gdp", apiFeature: "agri_value_added_pct_gdp", label: "Agriculture", unit: "% GDP", min: 0, max: 100 },
  { inputKey: "industry_value_added_pct_gdp", apiFeature: "industry_value_added_pct_gdp", label: "Industry", unit: "% GDP", min: 0, max: 100 },
  { inputKey: "gov_effectiveness_wgi", apiFeature: "gov_effectiveness_wgi", label: "Gov effectiveness", unit: "-2.5 to 2.5", min: -2.5, max: 2.5 },
  { inputKey: "rule_of_law_wgi", apiFeature: "rule_of_law_wgi", label: "Rule of law", unit: "-2.5 to 2.5", min: -2.5, max: 2.5 },
  { inputKey: "control_corruption_wgi", apiFeature: "control_corruption_wgi", label: "Control corruption", unit: "-2.5 to 2.5", min: -2.5, max: 2.5 },
  ...ADDITIONAL_INDICATOR_FIELDS,
];

export const EMPTY_ADDITIONAL_INPUTS = Object.fromEntries(
  ADDITIONAL_INDICATOR_FIELDS.map((f) => [f.inputKey, ""])
);

function parseFiniteNumber(raw) {
  const s = String(raw ?? "").trim();
  if (s === "") return { empty: true, value: null };
  const num = Number(s);
  if (!Number.isFinite(num)) return { empty: false, invalid: true, value: null };
  return { empty: false, invalid: false, value: num };
}

function validateSpec(spec, num) {
  if (spec.min !== undefined) {
    if (spec.minExclusive ? num <= spec.min : num < spec.min) {
      return `${spec.label} (${spec.unit}) must be ${spec.minExclusive ? "greater than" : "at least"} ${spec.min}.`;
    }
  }
  if (spec.max !== undefined && num > spec.max) {
    return `${spec.label} (${spec.unit}) must be at most ${spec.max}.`;
  }
  return null;
}

/**
 * Validates all optional indicator inputs and general numeric settings (year, budget).
 * Blank fields are skipped so the backend uses the country-year's stored values.
 * Converts GDP (US$) and Population (people) via log10 to log_gdp and log_pop.
 */
export function buildOverridesAndValidate(inputs, { year = "", budget = "" } = {}) {
  const overrides = {};
  const errors = [];
  const fieldErrors = {};

  const yParsed = parseFiniteNumber(year);
  let parsedYear;
  if (!yParsed.empty) {
    if (yParsed.invalid || !Number.isInteger(yParsed.value) || yParsed.value < 1900 || yParsed.value > 2100) {
      const msg = "Year of indicators must be a whole year between 1900 and 2100.";
      errors.push(msg);
      fieldErrors.year = msg;
    } else {
      parsedYear = yParsed.value;
    }
  }

  const bParsed = parseFiniteNumber(budget);
  let parsedBudget;
  if (!bParsed.empty) {
    if (bParsed.invalid || bParsed.value <= 0) {
      const msg = "Your total budget (US$) must be a positive number.";
      errors.push(msg);
      fieldErrors.budget = msg;
    } else {
      parsedBudget = bParsed.value;
    }
  }

  for (const spec of ALL_OVERRIDE_SPECS) {
    const parsed = parseFiniteNumber(inputs[spec.inputKey]);
    if (parsed.empty) continue;
    if (parsed.invalid) {
      const msg = `${spec.label} (${spec.unit}) must be a valid number.`;
      errors.push(msg);
      fieldErrors[spec.inputKey] = msg;
      continue;
    }
    const rangeErr = validateSpec(spec, parsed.value);
    if (rangeErr) {
      errors.push(rangeErr);
      fieldErrors[spec.inputKey] = rangeErr;
      continue;
    }
    const apiVal = spec.transform ? spec.transform(parsed.value) : parsed.value;
    if (!Number.isFinite(apiVal)) {
      const msg = `${spec.label} (${spec.unit}) produced an invalid model value.`;
      errors.push(msg);
      fieldErrors[spec.inputKey] = msg;
      continue;
    }
    overrides[spec.apiFeature] = apiVal;
  }

  return {
    overrides,
    year: parsedYear,
    totalBudgetUsd: parsedBudget,
    errors,
    fieldErrors,
    isValid: errors.length === 0,
  };
}

export function formatOverrideSummary(apiFeature, value) {
  if (apiFeature === "log_gdp") {
    const usd = 10 ** Number(value);
    const formatted = usd >= 1e12 ? `$${(usd / 1e12).toFixed(2)}T` : usd >= 1e9 ? `$${(usd / 1e9).toFixed(2)}B` : `$${Math.round(usd).toLocaleString("en-US")}`;
    return `${formatted} (log10 ${Number(value).toFixed(2)})`;
  }
  if (apiFeature === "log_pop") {
    const pop = 10 ** Number(value);
    const formatted = pop >= 1e9 ? `${(pop / 1e9).toFixed(2)}B` : pop >= 1e6 ? `${(pop / 1e6).toFixed(2)}M` : Math.round(pop).toLocaleString("en-US");
    return `${formatted} people (log10 ${Number(value).toFixed(2)})`;
  }
  return Number(value).toFixed(2).replace(/\.?0+$/, (m) => (m.startsWith(".") ? "" : m));
}
