// Default scoring engine: weighted fit of a profile against each pathway's requirements.
// Written so the report endpoint (T-C6) works end to end. Alhassan (T-B3) owns this module and can replace
// it, as long as rankDestinations() keeps the same inputs and output shape.
const { EDUCATION_LEVELS, LANGUAGE_LEVELS } = require('./profileRules');

const clamp = (n) => Math.max(0, Math.min(100, n));
const ratio = (have, need) => (need <= 0 ? 100 : clamp((have / need) * 100));

// Each fit function returns 0..100.
const FIT = {
  age(p, r) {
    const [lo, hi] = r.ideal_age;
    if (p.age >= lo && p.age <= hi) return 100;
    return clamp(100 - 10 * (p.age < lo ? lo - p.age : p.age - hi));
  },
  education: (p, r) => ratio(EDUCATION_LEVELS.indexOf(p.education_level), EDUCATION_LEVELS.indexOf(r.education)),
  experience: (p, r) => ratio(p.years_experience, r.experience_years),
  language: (p, r) => ratio(LANGUAGE_LEVELS.indexOf(p.language_level), LANGUAGE_LEVELS.indexOf(r.language)),
  funds: (p, r) => ratio(p.savings_usd, r.funds_usd),
  occupation(p, r) {
    const occ = String(p.occupation || '').toLowerCase();
    return r.in_demand.some((k) => occ.includes(k)) ? 100 : 40;
  },
};
const GAP_THRESHOLD = 60;

// Tie-break (DEF-03): fit stops at 100, so a strong profile scores 100 for several pathways.
// Among equal scores, rank first the pathway whose requirements the profile exceeds by the most
// (have / need, counted up to 3x per criterion), then by country name so the order is stable.
const MARGIN_CAP = 3;
const surplus = (have, need) => (need <= 0 ? MARGIN_CAP : Math.min(MARGIN_CAP, Math.max(0, have) / need));
const MARGIN = {
  education: (p, r) => surplus(EDUCATION_LEVELS.indexOf(p.education_level), EDUCATION_LEVELS.indexOf(r.education)),
  experience: (p, r) => surplus(p.years_experience, r.experience_years),
  language: (p, r) => surplus(LANGUAGE_LEVELS.indexOf(p.language_level), LANGUAGE_LEVELS.indexOf(r.language)),
  funds: (p, r) => surplus(p.savings_usd, r.funds_usd),
};
function margin(profile, pathway, criteria) {
  return criteria.reduce((sum, c) => sum + (MARGIN[c.key] ? c.weight * MARGIN[c.key](profile, pathway.requirements) : 0), 0);
}

function scorePathway(profile, pathway, criteria) {
  let weighted = 0;
  let totalWeight = 0;
  const breakdown = [];
  for (const c of criteria) {
    const fit = FIT[c.key] ? Math.round(FIT[c.key](profile, pathway.requirements)) : 0;
    breakdown.push({ key: c.key, label: c.label, weight: c.weight, fit });
    weighted += c.weight * fit;
    totalWeight += c.weight;
  }
  const score = totalWeight === 0 ? 0 : Math.round((weighted / totalWeight) * 10) / 10;
  return {
    pathway_id: pathway.id, country: pathway.country, pathway: pathway.name, description: pathway.description,
    score, breakdown, gaps: breakdown.filter((b) => b.fit < GAP_THRESHOLD).map((b) => b.label),
  };
}

/**
 * @param profile validated customer profile
 * @param pathways [{id,country,name,description,requirements}]
 * @param criteria [{key,label,weight}] active criteria
 * @returns scored pathways sorted best first, one entry per country (the best pathway of that country)
 */
function rankDestinations(profile, pathways, criteria) {
  const scored = pathways
    .map((p) => ({ result: scorePathway(profile, p, criteria), margin: margin(profile, p, criteria) }))
    .sort((a, b) => b.result.score - a.result.score || b.margin - a.margin || a.result.country.localeCompare(b.result.country))
    .map((x) => x.result);
  const seen = new Set();
  return scored.filter((s) => (seen.has(s.country) ? false : seen.add(s.country)));
}

module.exports = { rankDestinations, scorePathway };
