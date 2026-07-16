export default {
  id: 'min-length',
  name: 'Long Enough',
  description: 'Your password must be at least 8 characters long',
  validate(password) {
    return {
      passed: password.length >= 8,
      message: 'Password must be at least 8 characters',
    };
  },
};
