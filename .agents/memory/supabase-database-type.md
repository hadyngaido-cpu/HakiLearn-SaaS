---
name: Supabase Database type shape
description: Hand-authored Database types must be type aliases with Relationships/Views or all queries infer `never`
---

Rule: In supabase-js v2.112+, a hand-authored `Database` type must (1) use `type` aliases, not `interface`, for every table Row/Insert/Update and the Database itself, and (2) include `Relationships: [...]` on every table plus `Views`/`CompositeTypes` keys on the schema.

**Why:** `interface` lacks an implicit index signature, so `Database['public']` fails the `GenericSchema` constraint (`Record<string, unknown>`), silently degrading every query result to `never` — errors surface as confusing `Property 'x' does not exist on type 'never'` at usage sites, not at the client definition. `Relationships` entries are also what type embedded selects like `organizations(name)`.

**How to apply:** When adding tables or editing `lib/database/types.ts` in HakiLearn (or any hand-typed Supabase project), keep everything as `type =` and declare each FK in `Relationships`. Verify with a quick `X extends GenericSchema ? ok : FAIL` probe if queries start inferring `never`.
