# Contributing

Run `npm test` with Node 22 or later. Serve the directory and exercise the affected browser workflow. Keep scheduling inputs synthetic in tests and issues.

Changes to the solver need a small independently enumerated counterexample, including simultaneous positions and locks where relevant. Do not broaden the model's promises through UI wording alone. Preserve existing work, input-validation behavior, and export compatibility deliberately.

A bug report should include the version/commit, browser or Node version, expected/observed behavior and a minimal synthetic project. Do not attach real volunteer schedules, contact details or other private data.

## Browser check

In a clean checkout with Chrome installed, serve the worksheet as shown in the README. In a second terminal at the project root, run the optional browser test.

```sh
npm install --prefix work/browser --no-save --ignore-scripts playwright-core@1.65.0 axe-core@4.12.1
NODE_PATH="$PWD/work/browser/node_modules" node tests/browser.cjs
```

Inspect the synthetic 320, 390, 768 and 1440 pixel screenshots in `work/screens`. Verify also keeps them for seven days as the `muster-worksheet` artifact. Automated axe checks cover a subset of accessibility issues. Review keyboard navigation, text wrapping, focus and contrast manually before changing the layout.
