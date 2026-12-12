# Cheatsheet Generator

Turn PDF and PowerPoint notes into structured study material with a local Node.js application.

**Stack:** Node.js 24, Express, pdf-parse, JSZip, vanilla JavaScript.

![Application preview](docs/images/preview.png)

## What you can explore

- PDF and PPTX extraction with a 20 MB upload limit.
- Concept summaries, revision notes, keywords, and practice-question suggestions.
- Local processing without an external language-model API.

## Quick start

Run from the repository root. Python commands assume Python 3.12; JavaScript projects use Node.js 24. On Windows, activate virtual environments with `.venv\Scripts\activate`.

```sh
npm ci
npm start
```

http://127.0.0.1:3000

## How it works

Document upload → text extraction → section and keyword analysis → study guide.

`server.js` handles HTTP and uploads; `src/extractors.js` parses documents; `src/generator.js` builds study sections; `public/` contains the UI.

## Validate changes

```sh
npm test
```

See [verification notes](docs/VERIFICATION.md) for the checks performed and their boundaries.

## Scope and limitations

Summaries are deterministic text heuristics, not an LLM. Scanned PDFs need OCR before upload. Complex slide layouts can lose reading order.

Local credentials, personal records, uploads, recordings, and generated model/data files are excluded. See [security notes](SECURITY.md) and [contributing](CONTRIBUTING.md).
