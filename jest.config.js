/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Worktrees are whole copies of the project, with the same modules and mocks
  modulePathIgnorePatterns: ['<rootDir>/android/', '<rootDir>/ios/', '<rootDir>/.claude/'],
  // The website has its own tests, with Vitest
  testPathIgnorePatterns: ['/node_modules/', '<rootDir>/.claude/', '<rootDir>/site/'],
};
