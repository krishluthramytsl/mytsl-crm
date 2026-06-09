const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const monorepoRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

// Only watch the mobile app and shared packages — exclude web, api, extension
config.watchFolders = [
  projectRoot,
  path.resolve(monorepoRoot, 'packages'),
];

// Ensure Metro resolves modules from the mobile app first
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(monorepoRoot, 'node_modules'),
];

module.exports = config;
