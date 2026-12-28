# Contributing

Issues and pull requests are welcome at [steventeng2022/claimlens-local](https://github.com/steventeng2022/claimlens-local). Please treat other contributors respectfully.

## Workflow

1. Fork the repository and create a focused branch.
2. Open `index.html` in a browser. There is nothing to install or build.
3. Make your change. Use `rules.js` for warning signs, `engine.js` for analysis, `app.js` for the page.
4. Run `npm test` (Node.js 20 or later). Add a test when you change a rule or the engine.
5. Open a pull request and say what you checked.

**Good first change:** add a warning sign. Put one entry in `rules.js` and its example sentences in `test/rules.test.js`.

For page changes, also check the example, adding and removing a source, saved reports, and light and dark themes.

Keep two promises: the page sends no text to a server, and it never decides on its own whether a claim is true.

## Issues and pull requests

Include reproduction steps, expected and actual behavior, environment details, and redacted errors. Explain what changed and why. Update the README if your change affects it.

Do not include personal information or private posts in code, tests or issues. Make up example sentences instead.

New dependencies must include their license information. Do not claim evidence accuracy or test coverage that has not been measured.

## License

Submit only content you have the right to contribute. Unless explicitly stated otherwise and agreed by the maintainer, original contributions use the project's [MIT License](LICENSE). Third-party materials keep their own terms.
