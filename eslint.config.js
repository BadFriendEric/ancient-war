import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig, globalIgnores } from 'eslint/config';
import tseslint from 'typescript-eslint';

// The language spec lets engines approximate these, so results can differ between browsers.
const inexactMath = [
  ...['acos', 'acosh', 'asin', 'asinh', 'atan', 'atan2', 'atanh', 'cbrt', 'cos', 'cosh', 'exp'],
  ...['expm1', 'hypot', 'log', 'log10', 'log1p', 'log2', 'pow', 'sin', 'sinh', 'tan', 'tanh'],
];

export default defineConfig(
  globalIgnores(['dist/']),
  js.configs.recommended,
  {
    files: ['**/*.ts'],
    extends: [tseslint.configs.strictTypeChecked],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    rules: {
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
    },
  },
  {
    // The simulation must stay pure and deterministic. See docs/ARCHITECTURE.md.
    files: ['src/sim/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: String.raw`^(?!\./)|\.\.`,
              message: 'src/sim may only import from inside src/sim.',
            },
          ],
        },
      ],
      'no-restricted-globals': [
        'error',
        ...['Date', 'performance', 'crypto', 'setTimeout', 'setInterval', 'requestAnimationFrame'],
        ...['window', 'document', 'globalThis', 'Phaser'],
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'Use the seeded RNG in src/sim/rng.ts.' },
        ...inexactMath.map((property) => ({
          object: 'Math',
          property,
          message: 'Results can differ between browsers.',
        })),
      ],
      'no-restricted-syntax': [
        'error',
        { selector: 'ImportExpression', message: 'No dynamic imports in src/sim.' },
        {
          selector:
            ":matches(BinaryExpression[operator='**'], AssignmentExpression[operator='**='])",
          message: 'Results can differ between browsers. Multiply instead.',
        },
      ],
    },
  },
  {
    files: ['src/render/**/*.ts', 'src/dev/**/*.ts', 'src/main.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [{ regex: '/sim/', message: 'Import from the src/sim entry point only.' }],
        },
      ],
    },
  },
  {
    files: ['src/ai/**/*.ts', 'balance/**/*.ts', 'tune/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '/sim/|/render/|^phaser$',
              message: 'Use the src/sim entry point, and run without a browser.',
            },
          ],
        },
      ],
    },
  },
  prettier,
);
