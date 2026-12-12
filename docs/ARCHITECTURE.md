# Architecture

Turn PDF and PowerPoint notes into structured study material with a local Node.js application.

## Data flow

Document upload → text extraction → section and keyword analysis → study guide.

## Code map

`server.js` handles HTTP and uploads; `src/extractors.js` parses documents; `src/generator.js` builds study sections; `public/` contains the UI.

## Boundaries

Summaries are deterministic text heuristics, not an LLM. Scanned PDFs need OCR before upload. Complex slide layouts can lose reading order.
