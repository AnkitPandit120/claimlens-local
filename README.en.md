# ClaimLens Local

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

[繁體中文](README.md) | **English**

**Check claims. Follow the evidence.**

**[Open the live demo](https://steventeng2022.github.io/claimlens-local/)**

ClaimLens helps you check a post or article before you share it. Paste the text and it splits it into claims, points out what needs checking, and links you to fact-checkers. You add the sources you find, and it builds a report.

It runs entirely in your browser. There is no API key, account, server or AI model, and your text is not uploaded.

The interface is in Traditional Chinese. This is the no-API version of [ClaimLens](https://github.com/steventeng2022/claimlens), which uses the OpenAI API to search for evidence.

## What it does

- Splits text into up to eight claims and sets opinions aside.
- Flags eight warning signs, such as unnamed sources, absolute wording and cause-and-effect claims, each with a question to answer.
- Suggests search words and links to Taiwan FactCheck Center, MyGoPen, Cofacts, Google Fact Check, Google Scholar and government sites.
- Sets each claim's status from the sources you add: supported, contradicted, missing context, outdated or no evidence yet.
- Copies the report as Markdown and keeps the last 12 reports in the browser.

ClaimLens does not decide what is true. A warning sign means "worth checking", not "false".

## Quick start

Open `index.html` in a browser. There is nothing to install or build. Choose the demo example to see a finished report.

To run the tests, use Node.js 20 or later:

```bash
npm test
```

## How it works

| File | Job |
| --- | --- |
| `rules.js` | The warning signs, written as a list that is easy to add to |
| `engine.js` | Splits text, applies the rules, works out statuses and search links. No page code. |
| `app.js` | The page: rendering, forms and saved reports |
| `test/` | Tests for the rules and the engine |

**To add a warning sign,** add one entry to `rules.js` and its example sentences to `test/rules.test.js`. The tests fail if a rule has no examples.

## Limits

- The rules match wording, not meaning. They miss some claims and flag some harmless sentences. Accuracy has not been measured.
- It cannot read a web page from its address. Paste the text instead.
- Opening a search link sends the search words to that site. The page also loads fonts from Google Fonts.
- Reports are saved in one browser only.

## Contributing

Bug reports, documentation improvements, and pull requests are welcome. See [CONTRIBUTING.en.md](CONTRIBUTING.en.md).

## License

Original project code and documentation are available under the [MIT License](LICENSE), copyright © 2026 steventeng2022. Keep the copyright and license notices when redistributing.

Fonts and linked sources keep their own licenses and terms.
