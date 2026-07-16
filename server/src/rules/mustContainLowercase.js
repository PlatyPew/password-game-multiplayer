export default {
  id: "must-contain-lowercase",
  name: "Lower the Bar",
  description: "Your password must contain a lowercase letter",
  validate(password) {
    return {
      passed: /[a-z]/.test(password),
      message: "Add a lowercase letter",
    };
  },
};
