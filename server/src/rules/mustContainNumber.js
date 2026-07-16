export default {
  id: "must-contain-number",
  name: "Number One",
  description: "Your password must contain a digit",
  validate(password) {
    return {
      passed: /\d/.test(password),
      message: "Add a number",
    };
  },
};
