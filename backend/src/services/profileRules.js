// Basic profile validation. Alhassan (T-B4) owns and may extend the validation rules.
const EDUCATION_LEVELS = ['high_school', 'diploma', 'bachelor', 'master', 'phd'];
const LANGUAGE_LEVELS = ['none', 'basic', 'intermediate', 'advanced', 'native'];

const REQUIRED = ['full_name', 'age', 'nationality', 'current_country', 'education_level',
  'years_experience', 'occupation', 'language_level', 'savings_usd'];

// Maximum lengths match the customer form (DEF-06).
const MAX_LEN = { full_name: 100, nationality: 60, current_country: 60, occupation: 80 };
const text = (field) => (v) => (typeof v === 'string' && v.trim().length > 0 && v.length <= MAX_LEN[field])
  || `must be a non-empty string of at most ${MAX_LEN[field]} characters`;
const isNum = (v) => typeof v === 'number' && Number.isFinite(v);

const CHECKS = {
  full_name: text('full_name'),
  age: (v) => (isNum(v) && v >= 16 && v <= 80) || 'must be a number between 16 and 80',
  nationality: text('nationality'),
  current_country: text('current_country'),
  education_level: (v) => EDUCATION_LEVELS.includes(v) || `must be one of: ${EDUCATION_LEVELS.join(', ')}`,
  years_experience: (v) => (isNum(v) && v >= 0 && v <= 60) || 'must be a number between 0 and 60',
  occupation: text('occupation'),
  language_level: (v) => LANGUAGE_LEVELS.includes(v) || `must be one of: ${LANGUAGE_LEVELS.join(', ')}`,
  savings_usd: (v) => (isNum(v) && v >= 0 && v <= 1e9) || 'must be a number between 0 and 1,000,000,000',
};

/**
 * @param profile object
 * @param complete when true every required field must be present (used on submit)
 * @returns array of {field, message}
 */
function validateProfile(profile, { complete = false } = {}) {
  if (profile === null || typeof profile !== 'object' || Array.isArray(profile)) {
    return [{ field: 'profile', message: 'must be an object' }];
  }
  // Unknown fields are rejected so a profile cannot carry unchecked data (DEF-06).
  const errors = Object.keys(profile).filter((k) => !CHECKS[k]).map((field) => ({ field, message: 'is not a known profile field' }));
  for (const field of complete ? REQUIRED : Object.keys(profile).filter((k) => CHECKS[k])) {
    if (profile[field] === undefined || profile[field] === null) {
      errors.push({ field, message: 'is required' });
      continue;
    }
    const result = CHECKS[field](profile[field]);
    if (result !== true) errors.push({ field, message: result });
  }
  return errors;
}

module.exports = { validateProfile, EDUCATION_LEVELS, LANGUAGE_LEVELS, REQUIRED, MAX_LEN };
