const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

export default {
  id: "includes-month",
  name: "Monthly",
  description: "Your password must include the name of a month",
  validate(password) {
    const lower = password.toLowerCase();
    const found = MONTHS.find((m) => lower.includes(m.toLowerCase()));
    return {
      passed: !!found,
      message: found ? null : "Include a month name (e.g. January)",
    };
  },
};
