const TARGET_MIN = 10;
const TARGET_MAX = 30;

function getTarget() {
  return Math.floor(Math.random() * (TARGET_MAX - TARGET_MIN + 1)) + TARGET_MIN;
}

const target = getTarget();

export default {
  id: "sum-of-digits",
  name: "Add It Up",
  description: `The sum of all digits in your password must equal ${target}`,
  validate(password) {
    const digits = password.match(/\d/g);
    const sum = digits ? digits.reduce((a, d) => a + parseInt(d, 10), 0) : 0;
    return {
      passed: sum === target,
      message: `Sum of digits is ${sum}, need ${target}`,
    };
  },
  getTarget() {
    return target;
  },
};
