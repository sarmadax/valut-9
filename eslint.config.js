import js from '@eslint/js';
import esbuild from 'esbuild';
import * as espree from 'espree';
import reactHooks from 'eslint-plugin-react-hooks';

const rawSourceByAst = new WeakMap();

const tsEsbuildParser = {
  meta: {
    name: 'vault09-ts-esbuild-parser',
    version: '1.0.0',
  },
  parseForESLint(code, options = {}) {
    const filePath = options.filePath || 'file.ts';
    const loader = filePath.endsWith('.tsx') ? 'tsx' : 'ts';
    const transformed = esbuild.transformSync(code, {
      loader,
      format: 'esm',
      jsx: 'preserve',
      target: 'esnext',
      sourcemap: false,
    });

    const ast = espree.parse(transformed.code, {
      ecmaVersion: 'latest',
      sourceType: 'module',
      ecmaFeatures: { jsx: true },
      loc: true,
      range: true,
      comment: true,
      tokens: true,
    });

    rawSourceByAst.set(ast, code);
    return { ast };
  },
};

const CORE_FORBIDDEN_IMPORTS = [
  /^phaser(\/|$)/,
  /^react(-dom)?(\/|$)/,
  /(^|\/)(render|ui|app|audio)(\/|$)/,
];

const SYSTEM_FORBIDDEN_IMPORTS = [
  /^\.\//,
  /(^|\/)systems\//,
];

const vault09Plugin = {
  rules: {
    'no-explicit-any': {
      meta: { type: 'problem', schema: [] },
      create(context) {
        return {
          Program(node) {
            const raw = rawSourceByAst.get(node);
            if (!raw) return;
            const lines = raw.split(/\r?\n/);
            const pattern = /(:\s*any\b|\bas\s+any\b|<any>|Array<any>)/;
            for (let i = 0; i < lines.length; i++) {
              const line = lines[i];
              const trimmed = line.trim();
              if (trimmed.startsWith('//') || trimmed.startsWith('*')) continue;
              if (pattern.test(line)) {
                context.report({
                  node,
                  loc: { line: i + 1, column: 0 },
                  message: 'Explicit `any` is forbidden by VAULT 09 quality rules.',
                });
              }
            }
          },
        };
      },
    },
    'core-boundaries': {
      meta: { type: 'problem', schema: [] },
      create(context) {
        return {
          Program(node) {
            const raw = rawSourceByAst.get(node);
            if (!raw) return;
            const filename = context.filename.replace(/\\/g, '/');
            const isCore = filename.includes('/src/core/');
            const isSystem = filename.includes('/src/core/systems/');
            if (!isCore) return;

            const importRegex = /\bimport\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]/g;
            let match;
            while ((match = importRegex.exec(raw)) !== null) {
              const spec = match[1];
              if (CORE_FORBIDDEN_IMPORTS.some((re) => re.test(spec))) {
                context.report({
                  node,
                  message: `src/core must not import '${spec}'. Keep core pure TypeScript.`,
                });
              }
              if (isSystem && SYSTEM_FORBIDDEN_IMPORTS.some((re) => re.test(spec))) {
                context.report({
                  node,
                  message: `Systems in src/core/systems/ must not import '${spec}'. Use World and EventBus.`,
                });
              }
            }
          },
        };
      },
    },
  },
};

const browserGlobals = {
  window: 'readonly',
  document: 'readonly',
  HTMLElement: 'readonly',
  HTMLDivElement: 'readonly',
  console: 'readonly',
  setTimeout: 'readonly',
  clearTimeout: 'readonly',
  setInterval: 'readonly',
  clearInterval: 'readonly',
  requestAnimationFrame: 'readonly',
  cancelAnimationFrame: 'readonly',
};

export default [
  {
    ignores: ['dist/**', 'node_modules/**', 'public/**'],
  },
  {
    files: ['src/**/*.{ts,tsx}', 'tests/**/*.ts'],
    languageOptions: {
      parser: tsEsbuildParser,
      ecmaVersion: 'latest',
      sourceType: 'module',
      globals: browserGlobals,
    },
    plugins: {
      'react-hooks': reactHooks,
      vault09: vault09Plugin,
    },
    rules: {
      ...js.configs.recommended.rules,
      ...reactHooks.configs.recommended.rules,
      // TypeScript's tsc --noEmit (with noUnusedLocals/noUnusedParameters) enforces unused checks accurately on TS syntax
      'no-unused-vars': 'off',
      'no-undef': 'off',
      'vault09/no-explicit-any': 'error',
      'vault09/core-boundaries': 'error',
    },
  },
  {
    files: ['src/core/**/*.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        { name: 'window', message: 'src/core must not access DOM globals.' },
        { name: 'document', message: 'src/core must not access DOM globals.' },
        { name: 'setTimeout', message: 'src/core must use FixedStepLoop instead of setTimeout.' },
        { name: 'setInterval', message: 'src/core must use FixedStepLoop instead of setInterval.' },
      ],
      'no-restricted-properties': [
        'error',
        { object: 'Math', property: 'random', message: 'src/core must use SeededRng instead of Math.random.' },
        { object: 'Date', property: 'now', message: 'src/core must not call Date.now().' },
      ],
    },
  },
];
