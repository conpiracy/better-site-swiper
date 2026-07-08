# Contributing

This is a pi package. Keep the public surface small and the scripts dependency-light.

## Skills

- `SKILL.md` frontmatter must follow the [Agent Skills](https://agentskills.io/specification) spec: `name` (lowercase, hyphens, matches parent dir, ≤64 chars) and `description` (≤1024 chars, specific).
- Reference scripts and docs with relative paths from the skill directory.
- No hardcoded targets or machine paths — drive everything through the env vars in `scripts/lib.js`.

## Scripts

- Node 18+, CommonJS, no extra runtime deps beyond Playwright.
- Keep scripts standalone but reuse `scripts/lib.js` for config + helpers.
- Syntax-check before committing: `node --check skills/better-site-swiper/scripts/*.js`

## Checks before opening a PR

```bash
npm install
node --check skills/better-site-swiper/scripts/*.js
pi --skill ./skills/better-site-swiper -ns -p "skill check"
```

## Scope

Keep the package focused on authenticated visual cloning. Fidelity experiments (HAR replay, pixel-diff) belong as documented options, not core dependencies.