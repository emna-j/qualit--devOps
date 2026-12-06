export default {
  testEnvironment: 'node',
  transform: {},
  collectCoverageFrom: ['controllers/**/*.js','middlewares/**/*.js','utils/**/*.js','validations/**/*.js'],
  coverageProvider: 'v8',
  coverageReporters: ['text','lcov'],
  testMatch: ['<rootDir>/tests/**/*.test.js']
};
