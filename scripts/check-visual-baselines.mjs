console.error(
  "Visual baselines must come from CI; add the 'update-snapshots' label to your PR instead.",
);
process.exitCode = 1;
