import type { JestConfigWithTsJest } from "ts-jest";

const config: JestConfigWithTsJest = {
  roots: ["<rootDir>/tests"],
  testMatch: ["**/*.test.ts"],
  collectCoverageFrom: ["<rootDir>/ts/**/*.ts"],
  coverageDirectory: "<rootDir>/coverage",
  coverageReporters: ["text", "lcov"],
  coverageThreshold: {
    global: { statements: 99, branches: 95, functions: 99, lines: 99 },
  },
  moduleNameMapper: {
    // Workaround:
    // ts-jest cannot import ts files with .js extension.
    // https://github.com/kulshekhar/ts-jest/issues/1057#issuecomment-1482644543
    // Or it seems good to use @swc/jest
    "^(\\.\\.?\\/.+)\\.js$": "$1",
  },

  transform: {
    "^.+\\.ts$": [
      "ts-jest",
      {
        // Already type checked by tsc in lint
        diagnostics: false,
        // Jest needs --experimental-vm-modules to run ES modules, which are
        // emitted with the "type" field in package.json and tsconfig.json.
        tsconfig: {
          isolatedModules: true,
          module: "CommonJS",
          target: "ES2023",
        },
      },
    ],
  },
};
export default config;
