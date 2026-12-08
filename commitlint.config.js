export default {
  extends: ["@commitlint/config-conventional"],
  rules: {
    "type-enum": [2, "always", ["feat", "fix", "refactor", "test", "ci", "docs", "chore"]],
    "subject-case": [0],
  },
};