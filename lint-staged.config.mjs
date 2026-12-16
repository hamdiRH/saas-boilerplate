const filterGeneratedFiles = (files) =>
  files.filter((file) => !file.replaceAll('\\', '/').split('/').includes('storybook-static'));

const commandWithFiles = (command, files) => {
  const sourceFiles = filterGeneratedFiles(files);

  if (sourceFiles.length === 0) {
    return [];
  }

  return `${command} ${sourceFiles.map((file) => `"${file}"`).join(' ')}`;
};

export default {
  '*.{js,jsx,ts,tsx,mjs,cjs,mts,cts}': (files) => {
    const lintCommand = commandWithFiles('pnpm exec oxlint --fix', files);
    const formatCommand = commandWithFiles(
      'pnpm exec oxfmt --write --no-error-on-unmatched-pattern',
      files,
    );

    return [lintCommand, formatCommand].filter((command) => command.length > 0);
  },
  '*.{css,json,jsonc,md}': (files) =>
    commandWithFiles('pnpm exec oxfmt --write --no-error-on-unmatched-pattern', files),
};
