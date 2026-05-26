const nextJest = require('next/jest');

const createJestConfig = nextJest({ dir: './' });

/** @type {import('jest').Config} */
const config = {
  setupFilesAfterEnv: ['<rootDir>/jest.setup.ts'],
  testEnvironment: 'jest-environment-jsdom',
  testPathIgnorePatterns: ['<rootDir>/__tests__/helpers/'],
  coverageReporters: ['text-summary', 'lcov', 'json-summary'],
  coverageThreshold: {
    global: {
      lines: 80,
    },
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/$1',
    '^next-intl$': '<rootDir>/test-utils/next-intl.mock.ts',
  },
};

module.exports = async () => {
  const nextConfig = await createJestConfig(config)();
  return {
    ...nextConfig,
    moduleNameMapper: {
      ...nextConfig.moduleNameMapper,
      '^next-intl$': '<rootDir>/test-utils/next-intl.mock.ts',
    },
    transformIgnorePatterns: [
      '/node_modules/(?!(next-intl|use-intl|@formatjs|intl-messageformat)/)',
    ],
  };
};
