const ROMAN_MAP = {
  I: 1,
  V: 5,
  X: 10,
  L: 50,
  C: 100,
  D: 500,
  M: 1000,
};

const MIN_TOTAL = 10;
const MAX_TOTAL = 50;

function getTarget() {
  return Math.floor(Math.random() * (MAX_TOTAL - MIN_TOTAL + 1)) + MIN_TOTAL;
}

const target = getTarget();

function romanToInt(s) {
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const curr = ROMAN_MAP[s[i]];
    const next = ROMAN_MAP[s[i + 1]];
    if (next && curr < next) {
      total += next - curr;
      i++;
    } else {
      total += curr;
    }
  }
  return total;
}

function extractRomanNumerals(password) {
  const pattern = /[IVXLCDM]+/g;
  const matches = password.match(pattern);
  if (!matches) return [];
  return matches.filter((m) => /^[IVXLCDM]+$/.test(m));
}

export default {
  id: "roman-numerals",
  name: "Roman Empire",
  description: `Your password must contain Roman numerals that sum to at least ${target}`,
  validate(password) {
    const numerals = extractRomanNumerals(password);
    const sum = numerals.reduce((a, n) => a + romanToInt(n), 0);
    return {
      passed: sum >= target,
      message: `Roman numeral total is ${sum}, need at least ${target}`,
    };
  },
  getTarget() {
    return target;
  },
};
