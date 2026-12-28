# Contributing

[繁體中文](CONTRIBUTING.md) | **English**

Issues and pull requests are welcome at [steventeng2022/claimlens-local](https://github.com/steventeng2022/claimlens-local). Use English or Traditional Chinese and treat other contributors respectfully.

## Workflow

1. Fork the repository and create a focused branch.
2. Open `index.html` in a browser. There is nothing to install or build.
3. Make your change. Use `rules.js` for warning signs, `engine.js` for analysis, `app.js` for the page.
4. Run `npm test` (Node.js 20 or later). Add a test when you change a rule or the engine.
5. Open a pull request and say what you checked.

**Good first change:** add a warning sign. Put one entry in `rules.js` and its example sentences in `test/rules.test.js`.

For page changes, also check the demo, adding and removing a source, saved reports, and light and dark themes.

Keep two promises: the page sends no text to a server, and it never decides on its own whether a claim is true.

## Issues and pull requests

Include reproduction steps, expected and actual behavior, environment details, and redacted errors. Explain what changed and why. Update both language versions of affected documentation, or clearly identify any translation still needed.

Do not commit real API keys, environment files, database exports, private reports, personal identifiers, or request logs. Use synthetic fixtures and placeholders. Do not paste secrets into GitHub issues.

New dependencies must include their license information. Do not claim evidence accuracy or test coverage that has not been measured.

## License

Submit only content you have the right to contribute. Unless explicitly stated otherwise and agreed by the maintainer, original contributions use the project's [MIT License](LICENSE). Third-party materials keep their own terms.
