export default {
  id: 'must-contain-capital',
  name: 'Capital Offense',
  description: 'Your password must contain an uppercase letter',
  validate(password) {
    return {
      passed: /[A-Z]/.test(password),
      message: 'Add an uppercase letter',
    };
  },
};
