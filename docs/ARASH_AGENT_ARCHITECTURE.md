# Arash: nine-capability implementation plan

## Current safety boundary
This branch is experimental. It does not deploy Edge Functions or apply SQL. The live `arash-chat` Edge Function is version 80 and its active source is not byte-for-byte synchronized with the repository's older `supabase/functions/arash-chat/index.ts`. Do not deploy the repository backend until it has been reconciled with the active version.

## Capability mapping
1. Smart multi-model brain: bounded task classification and provider-purpose routing; reuse the current Groq → Cohere → OpenRouter text fallback and keep Cloudflare on the existing vision path.
2. Critic council: only high-complexity non-vision tasks receive draft → independent critique → synthesis (maximum three model calls).
3. Layered memory: relevance ranking helper; tenant-scoped retrieval must always filter by authenticated user and exclude expired temporary records.
4. Research and verification: URL validation, source deduplication, source-type ordering, and explicit caveats when independent evidence is absent. Existing web retrieval remains a separate adapter.
5. Coding lab: classify coding tasks and route to a coding-capable model; generated code is never executed directly. Sandbox/test runner is a separate, permissioned adapter.
6. Feedback and evaluation: deterministic evaluation helpers plus tenant-scoped feedback/evaluation tables. Feedback must not silently rewrite system prompts.
7. Human specialist training: owner-scoped specialist, lesson, and knowledge tables. Human review is required before lessons/knowledge become active.
8. Controlled execution: allow-listed tools only. Read and reversible actions may run within configured scope; external, destructive, financial, and security actions require a matching unexpired approval record.
9. Projects and missions: project/task tables with status and dependency validation.

## Model-call and cost controls
- Low complexity: one model call.
- Medium complexity: one model call, optionally research adapter.
- High complexity: at most three model calls for council review.
- Do not fan out every request to every provider.
- Provider choice is a purpose hint, not a promise that a model has a capability. Confirm actual model support in the provider adapter.

## Database migration
`supabase/migrations/20261210160000_arash_agent_platform.sql` is additive and is not applied. Review RLS and run it only after confirming the project's migration workflow and backup/rollback plan.

## Integration sequence
1. Reconcile active Edge Function version 80 into GitHub as the canonical backend source.
2. Add authenticated, user-scoped retrieval/write adapters for the new tables.
3. Integrate task classification and bounded council in `arash-chat`.
4. Add feedback and specialist lesson endpoints with ownership checks.
5. Add research evidence adapters and evaluation suites.
6. Add project/task APIs.
7. Add allow-listed tool execution and approval UI.
8. Run Deno tests and staging browser tests before deployment.

## Known constraints
- This framework is not AGI and does not train model weights. Specialist input becomes curated, versioned knowledge and evaluation material.
- The model cannot safely modify its own system prompt, permissions, secrets, or production code autonomously.
- Shared knowledge must be intentionally published as curated knowledge; tenant-private lessons and memories must never be exposed to other users.
