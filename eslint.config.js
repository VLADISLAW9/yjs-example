import { eslint } from '@siberiacancode/eslint';

export default eslint(
  {
    yaml: false,
    typescript: true,
    react: true,
    jsx: true
  },
  {
    ignores: [
      'routeTree.gen.ts',
      'node_modules/*',
      'generated/router/*',
      'dist/*',
      'helm/*',
      '*.json',
      '*.yml',
      '*.yaml'
    ]
  },
  {
    rules: {
      'siberiacancode-react/jsx-sort-props': [
        'error',
        {
          callbacksLast: true,
          shorthandFirst: true,
          multiline: 'last',
          reservedFirst: true
        }
      ]
    }
  },
  {
    rules: {
      'siberiacancode-react/display-name': 'off',
      'react/no-duplicate-key': 'off',
      'perfectionist/sort-jsx-props': 'off',
      'perfectionist/sort-imports': 'off',
      'react/no-unstable-default-props': 'off',
      'eslint-comments/no-unlimited-disable': 'warn',
      'ts/no-redeclare': 'warn',
      'node/prefer-global/process': 'warn'
    }
  }
);
