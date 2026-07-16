export default {
  id: "is-palindrome",
  name: "Palindrome",
  description: "Your password must be a palindrome (reads the same forwards and backwards)",
  validate(password) {
    const cleaned = password.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
    const reversed = cleaned.split("").reverse().join("");
    return {
      passed: cleaned.length > 0 && cleaned === reversed,
      message: "Password must read the same forwards and backwards",
    };
  },
};
