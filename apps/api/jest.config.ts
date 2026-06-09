import type { Config } from 'jest';

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'node',
  rootDir: '.',
  testMatch: ['<rootDir>/tests/**/*.test.ts'],
  moduleNameMapper: {
    '^@bd-crm/shared$': '<rootDir>/../../packages/shared/src',
    '^@bd-crm/database$': '<rootDir>/../../packages/database/src',
    '^@bd-crm/config$': '<rootDir>/../../packages/config/src',
  },
  transform: {
    '^.+\\.ts$': ['ts-jest', { tsconfig: { module: 'CommonJS' } }],
  },
  testTimeout: 15000,
  verbose: true,
  detectOpenHandles: false,
  forceExit: true,
};

export default config;
