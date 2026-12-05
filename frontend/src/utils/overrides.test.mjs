import assert from "node:assert/strict";
import test from "node:test";
import {
  ADDITIONAL_INDICATOR_FIELDS,
  CORE_OVERRIDE_KEYS,
  EMPTY_ADDITIONAL_INPUTS,
  buildOverridesAndValidate,
  formatOverrideSummary,
} from "./overrides.js";

const EMPTY_ALL = {
  ...Object.fromEntries(CORE_OVERRIDE_KEYS.map((k) => [k, ""])),
  ...EMPTY_ADDITIONAL_INPUTS,
};

test("keeps 17 core fields + 8 additional fields = 25 total features", () => {
  assert.equal(CORE_OVERRIDE_KEYS.length, 17);
  assert.equal(ADDITIONAL_INDICATOR_FIELDS.length, 8);
  const allApiFeatures = new Set([
    ...CORE_OVERRIDE_KEYS,
    ...ADDITIONAL_INDICATOR_FIELDS.map((f) => f.apiFeature),
  ]);
  assert.equal(allApiFeatures.size, 25);
});

test("Case 1: no overrides produces empty overrides object", () => {
  const res = buildOverridesAndValidate(EMPTY_ALL);
  assert.equal(res.isValid, true);
  assert.deepEqual(res.overrides, {});
  assert.equal(res.year, undefined);
  assert.equal(res.totalBudgetUsd, undefined);
});

test("Case 2: changing one additional field sends only that override and converts GDP/Population to log10", () => {
  const withGdp = buildOverridesAndValidate({ ...EMPTY_ALL, gdp_usd: "1000000000000" });
  assert.equal(withGdp.isValid, true);
  assert.deepEqual(Object.keys(withGdp.overrides), ["log_gdp"]);
  assert.ok(Math.abs(withGdp.overrides.log_gdp - 12) < 1e-12);

  const withPop = buildOverridesAndValidate({ ...EMPTY_ALL, population: "100000000" });
  assert.equal(withPop.isValid, true);
  assert.deepEqual(Object.keys(withPop.overrides), ["log_pop"]);
  assert.ok(Math.abs(withPop.overrides.log_pop - 8) < 1e-12);

  const withElec = buildOverridesAndValidate({ ...EMPTY_ALL, electricity_access_pct: "95.5" });
  assert.equal(withElec.isValid, true);
  assert.deepEqual(withElec.overrides, { electricity_access_pct: 95.5 });
});

test("Case 3: clearing fields restores empty overrides", () => {
  const modified = { ...EMPTY_ALL, gdp_usd: "4500000000000", regulatory_quality_wgi: "0.5" };
  const r1 = buildOverridesAndValidate(modified);
  assert.equal(Object.keys(r1.overrides).length, 2);

  const cleared = { ...EMPTY_ALL };
  const r2 = buildOverridesAndValidate(cleared);
  assert.equal(r2.isValid, true);
  assert.deepEqual(r2.overrides, {});
});

test("validates invalid numeric, non-positive GDP/pop, and out-of-range inputs", () => {
  const badGdp = buildOverridesAndValidate({ ...EMPTY_ALL, gdp_usd: "0" });
  assert.equal(badGdp.isValid, false);
  assert.ok(badGdp.fieldErrors.gdp_usd);

  const badPop = buildOverridesAndValidate({ ...EMPTY_ALL, population: "-500" });
  assert.equal(badPop.isValid, false);
  assert.ok(badPop.fieldErrors.population);

  const badPct = buildOverridesAndValidate({ ...EMPTY_ALL, electricity_access_pct: "105" });
  assert.equal(badPct.isValid, false);
  assert.ok(badPct.fieldErrors.electricity_access_pct);

  const badWgi = buildOverridesAndValidate({ ...EMPTY_ALL, regulatory_quality_wgi: "3.1" });
  assert.equal(badWgi.isValid, false);
  assert.ok(badWgi.fieldErrors.regulatory_quality_wgi);

  const badYear = buildOverridesAndValidate(EMPTY_ALL, { year: "2023.5" });
  assert.equal(badYear.isValid, false);
  assert.ok(badYear.fieldErrors.year);

  const nonNumeric = buildOverridesAndValidate({ ...EMPTY_ALL, co2_per_capita_t: "abc" });
  assert.equal(nonNumeric.isValid, false);
  assert.ok(nonNumeric.fieldErrors.co2_per_capita_t);
});

test("formats log_gdp and log_pop back into readable summaries", () => {
  assert.match(formatOverrideSummary("log_gdp", 12), /\$1\.00T \(log10 12\.00\)/);
  assert.match(formatOverrideSummary("log_pop", 9), /1\.00B people \(log10 9\.00\)/);
});
