const SPECIAL_CHARS = "!@#$%^&*()_+-=[]{}|;:,.<>?";

export default {
  id: "must-contain-special",
  name: "Special Snowflake",
  description: "Your password must contain a special character",
  validate(password) {
    const hasSpecial = [...password].some((c) => SPECIAL_CHARS.includes(c));
    return {
      passed: hasSpecial,
      message: "Add a special character (!@#$%^&* etc.)",
    };
  },
};
