export default {
  extends: ['@commitlint/config-conventional'],
  // GitHub-generated commits that cannot follow the convention (Copilot Autofix from CodeQL)
  ignores: [
    (message) => message.startsWith('Potential fix for pull request finding'),
    (message) => message.includes('Signed-off-by: dependabot[bot]'),
  ],
  rules: {
    'scope-enum': [
      1,
      'always',
      [
        'deps',
        'auth',
        'db',
        'i18n',
        'ui',
        'ci',
        'docs',
        'tests',
        'config',
        'org',
        'admin',
        'seo',
        'obs',
        'sec',
      ],
    ],
    'subject-case': [0],
    'type-enum': [
      2,
      'always',
      [
        'feat',
        'fix',
        'docs',
        'style',
        'refactor',
        'perf',
        'test',
        'build',
        'ci',
        'chore',
        'revert',
      ],
    ],
  },
};
