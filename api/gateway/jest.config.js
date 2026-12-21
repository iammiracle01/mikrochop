/** @type {import('jest').Config} */
module.exports = {
  moduleFileExtensions: ['js', 'json', 'ts'],
  rootDir: '.',
  testEnvironment: 'node',
  testRegex: '.*\\.spec\\.ts$',
  roots: ['<rootDir>/test'],
  transform: {
    '^.+\\.ts$': ['ts-jest', {
      tsconfig: '<rootDir>/tsconfig.test.json',
    }],
  },
  moduleNameMapper: {
    '^@mikrochop/shared$': '<rootDir>/../../packages/shared/src/index.ts',
    '^@mikrochop/shared/backend$': '<rootDir>/../../packages/shared/src/backend/index.ts',
  },
  // Separate unit and integration test projects
  projects: [
    {
      displayName: 'unit',
      testEnvironment: 'node',
      testRegex: 'test/unit/.*\\.spec\\.ts$',
      transform: {
        '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.test.json' }],
      },
      moduleNameMapper: {
        '^@mikrochop/shared$': '<rootDir>/../../packages/shared/src/index.ts',
      },
    },
    {
      displayName: 'integration',
      testEnvironment: 'node',
      testRegex: 'test/integration/.*\\.spec\\.ts$',
      transform: {
        '^.+\\.ts$': ['ts-jest', { tsconfig: '<rootDir>/tsconfig.test.json' }],
      },
      moduleNameMapper: {
        '^@mikrochop/shared$': '<rootDir>/../../packages/shared/src/index.ts',
      },
    },
  ],
};
