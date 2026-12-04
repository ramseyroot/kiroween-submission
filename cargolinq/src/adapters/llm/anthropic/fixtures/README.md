---
created: 2026-12-04
updated: 2026-12-04
---

# Anthropic fixtures

Saved response shapes for the Messages API, written from Anthropic's public documentation. No live call made them.

- `message.success.json`: a good reply with one text block and token counts.
- `message.no-text.json`: a reply whose `content` is empty.
- `error.json`: an error body. It holds a marker text that tests check never reaches an error message.
