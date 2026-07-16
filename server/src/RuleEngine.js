import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const RULES_DIR = path.join(__dirname, "rules");

let rules = [];

export async function loadRules() {
  const files = fs.readdirSync(RULES_DIR).filter((f) => f.endsWith(".js") && f !== "index.js");
  const modules = await Promise.all(files.map((f) => import(`file://${path.join(RULES_DIR, f)}`)));
  rules = modules.map((m) => m.default);
}

export function getAllRules() {
  return rules;
}

export function getRandomRules(count) {
  const shuffled = [...rules].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
}

export function validatePassword(password, ruleSet) {
  const results = ruleSet.map((rule) => {
    const result = rule.validate(password);
    return {
      rule,
      passed: result.passed,
      message: result.passed ? null : result.message || rule.description,
    };
  });
  return results;
}

export function allRulesPassed(results) {
  return results.every((r) => r.passed);
}
