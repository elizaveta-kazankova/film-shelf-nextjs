import stylistic from '@stylistic/eslint-plugin';
import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import importX from 'eslint-plugin-import-x';
import reactHooks from 'eslint-plugin-react-hooks';
import unusedImports from 'eslint-plugin-unused-imports';

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  globalIgnores([
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
  ]),
  {
    plugins: {
      '@stylistic': stylistic,
      'unused-imports': unusedImports,
      'import-x': importX,
      'react-hooks': reactHooks,
    },

    rules: {
      '@stylistic/indent': ['warn', 2, { SwitchCase: 1 }],
      '@stylistic/quotes': ['warn', 'single'],
      '@stylistic/arrow-parens': ['warn', 'always'],
      '@stylistic/arrow-spacing': ['warn', { before: true, after: true }],
      '@stylistic/block-spacing': ['warn', 'always'],
      '@stylistic/brace-style': ['warn', '1tbs'],
      '@stylistic/comma-spacing': ['warn', { before: false, after: true }],
      '@stylistic/eol-last': ['warn', 'always'],
      '@stylistic/function-call-spacing': ['warn', 'never'],
      '@stylistic/key-spacing': ['warn', { beforeColon: false, afterColon: true }],
      '@stylistic/keyword-spacing': ['warn', { before: true, after: true }],
      '@stylistic/no-whitespace-before-property': 'warn',
      '@stylistic/space-before-blocks': ['warn', 'always'],
      '@stylistic/space-infix-ops': 'warn',
      '@stylistic/switch-colon-spacing': ['warn', { after: true, before: false }],
      '@stylistic/member-delimiter-style': 'warn',
      '@stylistic/type-annotation-spacing': 'warn',
      '@stylistic/jsx-equals-spacing': ['warn', 'never'],
      '@stylistic/jsx-indent-props': ['warn', 2],
      '@stylistic/type-named-tuple-spacing': 'warn',
      '@stylistic/jsx-quotes': ['warn', 'prefer-single'],
      '@stylistic/jsx-self-closing-comp': ['warn', { component: true, html: true }],
      '@stylistic/jsx-max-props-per-line': [1, { maximum: { single: 2, multi: 1 } }],
      '@stylistic/jsx-first-prop-new-line': ['warn', 'multiline'],
      '@stylistic/implicit-arrow-linebreak': ['warn', 'beside'],
      '@stylistic/newline-per-chained-call': ['warn', { ignoreChainWithDepth: 2 }],
      '@stylistic/function-call-argument-newline': ['warn', 'consistent'],
      '@stylistic/function-paren-newline': ['warn', 'consistent'],
      '@stylistic/array-element-newline': ['warn', 'consistent'],
      '@stylistic/array-bracket-newline': ['warn', { multiline: true }],
      '@stylistic/lines-between-class-members': ['warn', 'always', { exceptAfterSingleLine: true }],
      '@stylistic/padding-line-between-statements': [
        'warn',
        { blankLine: 'always', prev: '*', next: 'return' },
        { blankLine: 'always', prev: '*', next: 'multiline-block-like' },
      ],

      'no-var': 'warn',

      '@typescript-eslint/no-empty-function': 'error',
      '@typescript-eslint/no-use-before-define': ['warn', { variables: false }],
      '@typescript-eslint/no-inferrable-types': ['warn', { ignoreParameters: true }],
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-require-imports': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/array-type': ['warn', { default: 'generic', readonly: 'generic' }],
      '@typescript-eslint/naming-convention': [
        'warn',
        { selector: 'typeLike', format: ['PascalCase'] },
        { selector: ['parameter'], format: ['camelCase', 'PascalCase'], leadingUnderscore: 'allow' },
        { selector: ['classProperty'], format: ['camelCase', 'snake_case'], leadingUnderscore: 'allow' },
        { selector: ['method', 'accessor'], format: ['camelCase'] },
        { selector: ['function', 'typeProperty'], format: ['camelCase', 'PascalCase'] },
        { selector: 'variable', format: ['camelCase', 'PascalCase', 'UPPER_CASE'] },
        { selector: 'enumMember', format: ['UPPER_CASE'] },
      ],

      'unused-imports/no-unused-imports': 'warn',
      'unused-imports/no-unused-vars': [
        'warn',
        { vars: 'all', varsIgnorePattern: '^_', argsIgnorePattern: '^_', ignoreRestSiblings: true },
      ],

      'import-x/newline-after-import': 'warn',
      'import-x/no-unresolved': 'error',
      'import-x/no-cycle': ['error', { ignoreExternal: true }],
      'import-x/no-duplicates': 'warn',
      'import-x/order': [
        'warn',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index', 'object', 'type'],
          alphabetize: { order: 'asc' },
        },
      ],

      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'off',
    },
  },
]);

export default eslintConfig;
