---
name: HakiLearn vitest version
description: Vitest v2 is not available in the Replit package registry; v3 must be used.
---

Vitest v2 (`^2.2.5`) is not published to the Replit package firewall registry as of August 2026. The available stable line is v3 (`^3.0.0`); v4 is also available.

**Why:** The Replit package firewall proxies npm but only mirrors a curated subset. Vitest skipped past v2 in the mirror. Vitest v3 API is backwards-compatible with v2 for the patterns used in HakiLearn.

**How to apply:** Always specify `"vitest": "^3.0.0"` (or later) in `package.json` for HakiLearn and any new Replit projects. Do not pin to v2.
