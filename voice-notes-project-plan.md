# Sada — IFM transcription, chat, and agent project plan

Planning date: 17 October 2026. Working product name: Sada. Updated scope: Jais ASR + K2 Horizon Chat Completions + application tools.

## 1. Product and audience

Build a web app that turns Arabic and English voice recordings into editable, searchable transcripts, then lets users chat with those notes and execute approved workflows through a K2 Horizon agent. Summaries, action extraction, contextual chat, and internal task management are required parts of the full MVP.

Start with freelancers and small agencies receiving spoken client requirements. A user records an idea or uploads a client voice note, reviews the transcript beside the recording, and saves the requested work as an editable checklist.

Primary promise: “Turn client voice notes into organized work.”

Brand: **Sada**. A short, single-word working name for the voice, chat, and action workspace. Suggested tagline: “Speak. Organize. Act.” Domain, app-store, and trademark availability have not been verified; check before adopting it publicly.

The first release gives each account a private workspace with recordings, chat, and internal tasks. Users can ask questions by typing or recording a message. Team workspaces, shared links, external integrations, and scheduled autonomous execution are later features.

## 2. Evidence and dependencies

Official sources read for this plan:

- Transcription reference: https://docs.ifm.ai/#/transcription
- Model reference: https://docs.ifm.ai/#/jais-asr
- Platform limits: https://docs.ifm.ai/#/limits
- Account and API-key platform: https://platform.ifm.ai/
- Chat Completions: https://docs.ifm.ai/#/chat-completions
- Function calling: https://docs.ifm.ai/#/custom-function-calling
- Multi-turn: https://docs.ifm.ai/#/multi-turn
- Structured output: https://docs.ifm.ai/#/structured-output

Documented capabilities:

| Item | API behavior |
| --- | --- |
| Endpoint | POST https://api.ifm.ai/v1/audio/transcriptions |
| Authentication | Bearer API key |
| Request | multipart/form-data with file and model |
| Model | IFM/Jais-ASR |
| Languages | Arabic and listed Arabic dialects; English, French, Spanish, Italian |
| Formats | FLAC, MP3, OGG/OGA, WAV, WEBM |
| File limits | 32 MB and 15 minutes per request |
| Language detection | Omit language for recommended automatic detection |
| Arabic controls | code_switch defaults to true; diacritics defaults to false |
| Output | text, language, no_speech, truncated |
| Audio over 30 seconds | Additional duration_seconds and segments with chunk start/end times |
| Output budget | max_completion_tokens defaults to 1024, maximum 2048, per chunk |

Important boundaries:

- Hosted transcription pricing and transcription-specific usage accounting remain unconfirmed. Do not advertise unlimited or permanently free transcription.
- The general limits page lists 10 million prompt-plus-completion tokens per API key per day, resetting at 00:00 UTC. Do not convert this into audio minutes without provider confirmation.
- The docs do not establish speaker identification, word-level alignment, translation, or live streaming for this endpoint.
- Chunk timestamps support approximate audio navigation. They are not speaker boundaries or accurate subtitle cues.
- Hindi and Malayalam are not listed. Do not offer them as supported languages.
- Summaries, chat, and agent decisions use K2 Horizon through Chat Completions, separately from Jais ASR transcription. Verify access and usage accounting for both model endpoints.

Before implementation proceeds beyond a technical spike, verify account access, actual endpoint behavior, pricing, commercial-use terms, audio processing/retention terms, and applicable quotas. If unresolved, continue only with a capped private prototype using non-sensitive sample recordings.

## 3. MVP scope

### Required for the first usable release

1. Sign up, sign in, sign out, and private account data.
2. Record audio in the browser with start, stop, preview, discard, and upload.
3. Upload supported audio files with clear size and duration limits.
4. Automatic transcription in a background job.
5. Processing states, useful errors, and explicit retry.
6. Audio player beside an editable transcript.
7. Click a returned segment to seek to its start time.
8. Automatic language detection with an optional advanced language hint.
9. Optional Arabic code-switch and diacritics settings.
10. Titles, folders, tags, and search over saved text.
11. Export transcript as plain text or Markdown.
12. Delete a note and its original recording, transcript, and derived content.

### Required after the transcription foundation

- On-demand summary and action-item extraction.
- Editable action checklist with completed/pending state.
- Optional English translation that preserves the original transcript.
- Search and filters by language, tag, folder, and processing status.
- Persisted text/voice chat with K2 Horizon.
- Grounded answers over authorized notes with clickable source references.
- Multi-step tool use, visible execution progress, and approvals for workspace changes.
- Internal tasks that the agent can create or update after approval.

### Explicitly defer

- Recordings longer than 15 minutes; reject with guidance in the MVP.
- Video ingestion, meeting bots, live captions, speaker labels, polished subtitles.
- WhatsApp ingestion, Slack publishing, calendar actions, and CRM integrations.
- Teams, public sharing, subscription billing, mobile apps, semantic search.

## 4. User flow and screens

### Dashboard

Show recent notes, search, folder/tag filters, processing status, and a primary “Record or upload” action. Include loading, empty, failed, and no-results states. Pagination is required as the note count grows.

### New note

Choose microphone or upload. Preview audio before submitting. Default to automatic language detection. Put optional language and Arabic controls under advanced settings. Explain the 15-minute and 32 MB limits before upload.

Use MediaRecorder format negotiation rather than assuming every browser records WEBM. If the browser only produces an unsupported container, convert it in the worker or show a clear fallback. Handle denied microphone access and missing input devices.

### Note detail

Display title, tags, folder, status, detected language, player, transcript editor, and export/delete controls. Support RTL Arabic and mixed-direction text using direction-aware rendering. Preserve the original machine transcript separately from user edits.

The segment view retains original timings; editing text must not silently invent new alignment. A plain-text edit can use its own tab while original timed segments remain available for playback.

### AI panel and chat

Let users generate a summary or task checklist. Display generated content as editable drafts. Never invent an assignee or deadline; unspecified values stay empty. A date such as “tomorrow” must retain its source wording unless recording-date context is reliable and the user confirms the resolved date.

### Settings

Account, preferred interface language, audio retention choice, and account deletion. Provider credentials are configured server-side for the MVP. Per-user provider keys are a later feature requiring encrypted storage and an explicit ownership model.

## 5. Architecture

Selected stack: Next.js with TypeScript and Tailwind for the web app and orchestration routes; Supabase Auth for identity and sessions; Supabase Postgres for application data and durable job state; private Supabase Storage for recordings; a separate Node.js worker for audio validation, IFM calls, and agent runs. Supabase is the backend platform; Next.js hosts the server-side orchestration layer.

These are architecture choices, not claims that a specific dependency version or hosting plan is required. Check current official documentation when implementing each dependency.

Use Supabase Postgres-backed durable jobs initially to avoid adding Redis solely for the queue. The worker claims jobs atomically using row locks, maintains a lease/heartbeat, and recovers abandoned jobs. Keep this behind a queue interface so a managed queue can replace it later.

Flow:

1. Authenticated user requests an upload slot.
2. Server checks quota and creates a pending note plus upload metadata.
3. Browser uploads directly to private object storage using a short-lived signed URL.
4. Browser finalizes the upload; server verifies ownership and the stored object, then enqueues work transactionally.
5. Worker validates actual audio using ffprobe and converts unsupported recording formats if needed.
6. Worker sends the validated file to IFM and normalizes the response.
7. Worker saves transcript, original segments, detection metadata, and final status atomically.
8. Browser polls an authorized status endpoint while processing and stops at a terminal state.
9. Summary generation runs as a separate job against the saved transcript revision. Chat requests create persisted agent runs; a worker manages model/tool iterations while the UI streams or polls persisted events.

Avoid sending audio through a long-running Next.js request. Direct uploads avoid common application request-body constraints; workers keep transcription outside request timeouts.

Deploy the web app and worker as separate processes or containers. A VPS can run both with Docker; a managed web host needs a compatible separate worker service. Use Supabase Postgres and private Supabase Storage, run versioned Supabase migrations as a controlled deployment step, and document environment variables in .env.example without secrets.

## 6. Data model

| Table | Main fields and purpose |
| --- | --- |
| auth.users / public.profiles | Supabase-managed auth identity; public.profiles stores app preferences with id referencing auth.users(id) |
| folders | id, user_id, name, created_at |
| notes | id, user_id, folder_id, title, status, detected_language, duration_seconds, created_at, updated_at, deleted_at |
| audio_assets | id, note_id, user_id, private object key, content type, bytes, checksum, retention/deletion status |
| transcription_runs | id, note_id, provider/model, settings, status, attempt, provider request ID if available, flags, safe error code, timestamps |
| transcripts | id, note_id, run_id, original_text, edited_text, revision, updated_at |
| transcript_segments | id, transcript_id, index, start_seconds, end_seconds, text, language, no_speech, truncated |
| tags / note_tags | Owner-scoped tags and note relationships |
| jobs | type, note_id, user_id, state, attempt count, available_at, lease expiry, safe error metadata |
| derived_outputs | note_id, source transcript revision, output type, provider/model, structured content, generation status |
| action_items | note_id, output_id, text, optional source excerpt, optional due date, completed_at |
| usage_events | user_id, operation, audio duration/bytes, request outcome, retry count; provider cost only when verified |

Index note lists by (user_id, created_at), owner-scoped folder/tag queries, and job state/available_at. For MVP search, use owner-filtered normalized text matching with indexes validated on Arabic and English fixtures. Do not assume English stemming works for Arabic. Add specialized search only after measuring need.

All reads and mutations verify the authenticated owner. Validate ownership of related folders/tags as well as the note itself. Enable Supabase Row Level Security on every exposed application table, with owner policies and restricted grants. RLS is required for this architecture and complements service authorization. Worker/admin credentials bypass RLS, so privileged paths must enforce ownership explicitly.

## 7. API boundaries

| Route | Responsibility |
| --- | --- |
| POST /api/notes/uploads | Validate request/quota, create note and upload slot |
| POST /api/notes/:id/finalize | Verify object and enqueue transcription once |
| GET /api/notes | Owner-scoped list, filters, pagination, search |
| GET /api/notes/:id | Note, transcript, segments, derived outputs |
| PATCH /api/notes/:id | Rename, edit text with revision checking, organize |
| POST /api/notes/:id/retry | Authorized explicit transcription retry |
| GET /api/notes/:id/audio | Issue a short-lived authorized playback URL |
| POST /api/notes/:id/outputs | Queue optional summary/tasks/translation |
| GET /api/notes/:id/export | Owner-scoped text or Markdown export |
| DELETE /api/notes/:id | Tombstone immediately and queue complete deletion |

Keep route handlers small: authentication, validation, service call, response. Separate note services, audio handling, provider adapters, persistence, and job execution. Avoid large components and duplicated patterns. Consult relevant repository/.skills guidance during implementation, document all requirements, and never auto-commit.

## 8. IFM integration and failure handling

Implement a provider adapter that accepts a validated audio asset and transcription options and returns a typed internal result. Use multipart upload and server-side credentials. Read all IFM fields directly from the JSON response; do not assume every OpenAI-compatible SDK exposes extra fields as typed properties.

- Omit language by default. Preserve bracketed tags in raw metadata, but normalize labels for display.
- Handle short recordings without duration_seconds or segments by using probed local duration and untimed text. Do not fabricate provider timing.
- no_speech=true: show “No speech detected”; let the user replay, replace, or delete the recording.
- truncated=true: mark the transcript incomplete. Retry at most once with a larger token budget up to 2048, then preserve the warning if still incomplete.
- HTTP 429: respect Retry-After, use bounded backoff with jitter, and expose a retry-later state when exhausted.
- Network failures/5xx: bounded retries. A timed-out request may already have consumed provider quota; do not promise exactly-once external execution.
- Authentication and invalid-input failures: stop retrying and surface an actionable safe error.
- Prevent duplicate application jobs with unique job keys and transactional enqueueing. Worker completion checks the note still exists and is not deleted.
- Keep raw provider output only when needed for debugging and under a documented limited retention policy. Do not log full audio, transcripts, signed URLs, or secrets.

## 9. Privacy, security, and cost controls

- Private storage, unpredictable object keys, short-lived signed upload/playback URLs, and strict owner checks.
- Validate decoded audio, duration, byte size, and actual format in the worker. Enforce CPU/time limits on media parsing.
- Per-user daily audio-minute, upload-byte, and concurrency quotas. Initial private-beta defaults can be 30 uploaded minutes/day and two active jobs; these are product limits, not IFM quotas.
- Protect upload finalization against duplicate calls and files replaced after verification. Expire abandoned uploads and pending notes.
- Choose and publish a clear retention policy before beta; implement automatic audio cleanup if offered. Explicit note deletion removes originals, derivatives, pending jobs, and cached playback access. Document backup expiry.
- Explain that audio is sent to IFM; chat and derived-text features also send relevant text to K2 Horizon. Verify provider terms before accepting sensitive client recordings.
- Record usage without assuming zero cost. Add a global provider circuit breaker and daily budget/quota ceiling after pricing is known.
- Treat transcripts as untrusted content when prompting a text model. The summarizer has no action tools. The separate agent runtime exposes only the explicitly registered tools described below, validates every call, and enforces approvals on the server.

## 10. Build milestones — revised for chat and agents

Estimate: 15–22 focused development days for the expanded MVP, subject to API access and validation. The transcription-only foundation was smaller; persisted chat, grounded retrieval, resumable agent runs, and approvals add meaningful implementation work. This is a planning estimate, not a guaranteed deadline.

| Phase | Estimated effort | Deliverable and exit condition |
| --- | --- | --- |
| 0. Provider spike | 1 day | Real calls for Arabic, English, mixed speech, silence, and >30-second audio; confirm pricing/terms or restrict to prototype |
| 1. Foundation | 1–2 days | Auth, schema/migrations, owner-scoped services, dashboard shell, private storage configuration |
| 2. Audio pipeline | 2–3 days | Browser recording/upload, validation, durable jobs, IFM adapter, safe retries and visible status |
| 3. Transcript workspace | 2–3 days | Player, timed-segment view, plain-text editing, RTL/mixed text, exports |
| 4. Organization | 1–2 days | Folders, tags, paginated search, deletion/retention jobs |
| 5. Chat and AI outputs | 2–3 days | Persisted K2 Horizon chat, streaming, grounded retrieval, summaries/checklists, revision tracking |
| 6. Agent workflows | 3–4 days | Validated tools, resumable loop, approvals, internal tasks, cancellation and limits |
| 7. Beta readiness | 3 days | Acceptance checks, measured quality, quotas, monitoring, deployment and recovery documentation |

A seven-day private demo should stop after auth, upload/record, transcription, and a minimal K2 chat over one selected note. It is not the full agentic MVP. Keep durable tools, approvals, organization, and broad retrieval for the subsequent milestones.

## 11. Validation and acceptance criteria

Create a small consented test set before building UI polish: English, MSA, several target Arabic dialects, Arabic/English mixed speech, background noise, silence, short audio, and recordings over 30 seconds. Add a near-limit sample for transport/timeouts. Use human reference transcripts to measure word/character error rates and manually check names, amounts, and requested actions. Set a beta quality threshold after the spike; do not claim unsupported accuracy.

Release acceptance:

- A valid upload or browser recording completes without holding an application HTTP request open.
- Files exceeding product/provider size or duration limits are rejected clearly before provider processing.
- Transcript/player behavior works for both short untimed responses and longer segmented responses.
- Arabic RTL and mixed Latin terms remain readable in editor, search results, and exports.
- Two simultaneous finalization requests create one active job, and retry after a worker crash can recover safely.
- Silence, truncation, throttling, invalid credentials, and provider outages have explicit outcomes.
- Editing cannot silently overwrite a newer revision. Derived outputs show when their source transcript is outdated.
- Another user cannot access a note, audio URL, export, job, folder, tag, or derived output by guessing identifiers.
- Delete during processing prevents a late worker from restoring content; cleanup is retried until complete.
- Tests cover ownership boundaries, job lifecycle, provider response normalization, and the essential upload-to-transcript flow. Real API smoke tests run explicitly with a capped allowance rather than on every CI run.
- Operational metrics cover queue age, job success/failure, processing latency, rate-limit responses, audio minutes, retries, and deletion backlog.

## 12. Handoff deliverables and next decision

Implementation should deliver a README with local setup and architecture, .env.example, migrations, the provider adapter, worker deployment instructions, test-fixture guidance, retention/deletion behavior, and a requirements-to-validation checklist. Maintain focused modules and do not auto-commit changes.

First implementation task: build a minimal server-side transcription spike and save sanitized response fixtures. Use the findings to confirm whether IFM is suitable for the intended Arabic dialects and expected recording quality. Only then lock hosting, provider quotas, launch limits, and a pricing model.

## 13. K2 Horizon Chat Completions integration

Use POST https://api.ifm.ai/v1/chat/completions with model IFM/K2-Horizon-375B-A23B. Configure the base URL, model, and API key server-side. Model availability and provider behavior must be checked in the initial spike; do not silently substitute models.

The docs support standard OpenAI function definitions in tools and control through tool_choice. The application executes functions; the model only requests them. Use SSE streaming for generated replies. Structured outputs can use response_format with json_schema; validate against the same server-side schema before persistence or execution.

The docs describe reasoning effort as low, medium, or high inside chat_template_kwargs.reasoning_effort. Start with medium as a configurable product default, and measure quality/latency rather than automatically using the largest budget. This is a provider-specific field, so verify that the chosen client forwards it.

The endpoint is stateless: send the necessary conversation history on each request. Preserve assistant messages and returned tool-call IDs, append matching tool results, and continue. Preserve reasoning_content verbatim as required by the documented multi-turn contract, including an empty string when returned. Store it privately for protocol continuity; do not expose raw reasoning traces in the UI or ordinary logs.

Expose useful progress such as “Searching notes” or “Preparing three tasks” from actual runtime events. Never manufacture reasoning progress. Persist user-visible answer text separately from provider protocol payloads.

Choose either direct fetch or an OpenAI-compatible client behind a provider adapter. If using the Vercel AI SDK for UI integration, first test preservation of provider-specific fields, tool-call deltas, and history replay. Use a custom adapter when compatibility is incomplete; do not let a framework silently drop required fields.

For streaming, assemble complete tool arguments before validation/execution. A partial JSON delta must never trigger a tool. Persist the final assistant turn and a terminal event so reconnecting clients can recover the completed answer.

## 14. Chat behavior and retrieval

Support two context modes: a selected note and the user's private workspace. Voice input records a short message, transcribes through Jais ASR, lets the user review/edit the text, and then submits it to chat. This is record-and-submit interaction, not a live speech session. Spoken output is out of scope unless a separate TTS provider is added.

Example questions:

- “Summarize the requirements in this recording.”
- “Find all notes about the landing-page redesign.”
- “Compare what the client requested this week with last week.”
- “Find pending requests and prepare tasks that do not already exist.”

Begin retrieval with owner-scoped text search and explicit note/segment fetching. Search returns bounded snippets and IDs; the agent requests full relevant excerpts through tools. Do not stuff the whole account into every prompt. Semantic search requires a separate embedding model and is a later enhancement, since this plan does not establish an IFM embedding endpoint.

Answers about note contents must reference verified note/segment IDs returned by tools. The server resolves those IDs into clickable citations and rejects fabricated source IDs. Acknowledge missing evidence. Numerical totals and dates should come from validated tools or source records rather than unsupported estimates.

Keep a context budget for history, excerpts, tool definitions, and output. Do not truncate arbitrary protocol messages or split tool-call/result pairs. For the first version, start a new conversation when necessary and carry an explicit summary of earlier user-facing context while preserving original archived history. Test any compaction against IFM's replay requirements before enabling it in active tool loops.

## 15. Agent runtime and tools

Implement a single bounded agent with a tool registry. Multiple agents, delegation, and autonomous scheduled execution are outside the first release.

Each registered tool declares its input schema, output schema, owner authorization, read/write classification, timeout, result-size ceiling, and execution handler. The authenticated user and permissions come from the server context, never model arguments. Every execution rechecks ownership.

| Tool | Purpose | Approval policy |
| --- | --- | --- |
| search_notes | Find authorized notes by text and filters | Read-only; no approval |
| get_note | Fetch a bounded note excerpt and original segment metadata | Read-only; no approval |
| list_tasks | Inspect existing internal tasks and avoid duplicates | Read-only; no approval |
| get_task | Inspect a specific authorized task | Read-only; no approval |
| create_tasks | Create proposed internal tasks with source references | Approval required |
| update_task | Change status, description, or due date | Approval required |
| update_note_metadata | Rename or change authorized folder/tags | Approval required |
| save_summary | Persist generated text against a transcript revision | Approval required |

Generating an answer or temporary draft does not need a separate confirmation. Persisting agent-proposed workspace changes uses an approval card with exact fields and targets. A direct UI edit is already authorized by the user's save action and does not need another agent approval.

No arbitrary SQL, shell commands, filesystem access, unrestricted HTTP requests, credential access, or deletion tool. External messaging integrations remain out of scope. Provider built-in browsing or MCP support must not be assumed; future integrations need application-owned adapters and permission rules.

Runtime sequence:

1. Authenticate, save the user message, create a run, and acquire a per-conversation execution lock.
2. Load permitted context and call Chat Completions with only available tools.
3. Persist the assembled assistant message, including required protocol fields.
4. If the model answers without tools, save the answer and complete the run.
5. If tools are requested, validate schemas, ownership, limits, and duplicate-call keys.
6. Execute read tools and append matching tool results. Run mutations sequentially; parallel read execution is optional and must be verified, not assumed from provider support.
7. For writes, store an immutable pending action and pause the run. Show an approval card with source, proposed changes, and consequences.
8. On approval, recheck ownership, transcript/task revisions, and exact action payload. Execute once using a transactional idempotency key. If the user edits a proposal, invalidate the old approval and create a new proposal.
9. On rejection, append a matching tool result explaining rejection, then continue so the assistant can respond honestly. On cancellation, stop future work; completed actions are not silently rolled back.
10. Continue the model/tool loop until completion or a configured limit. Surface partial results and a clear stop reason.

Initial configurable product limits: one active run per conversation, eight model iterations, twelve tool calls, a three-minute active execution budget, bounded retrieval excerpts, and a maximum output-token budget per call. Waiting for human approval does not consume active runtime. Expire pending approvals after 24 hours and recheck current data when resumed. These are application choices, not IFM limits.

Persist state transitions: queued, running, awaiting_approval, completed, failed, cancelled, and limit_reached. Network disconnects must not create a second run. Worker leases, unique tool-execution keys, and durable events enable recovery. Exactly-once internal writes rely on database transactions; external model calls can still be duplicated after ambiguous timeouts.

## 16. Additional schema and routes

Add conversations (owner, title, context mode, selected note), messages (role, user-visible content, provider payload, order), agent_runs (state, limits, cumulative usage, lease), tool_executions (tool call ID, validated input/output, status, idempotency key), approval_requests (immutable action, source revisions, expiry, approval decision), agent_events (run sequence and safe progress payload), and tasks (owner, title, description, status, optional due date, source note/segment).

Use a unique message sequence per conversation and event sequence per run. Protect provider protocol payloads as private application data. Add revision fields to mutable tasks and notes. Standalone user-created tasks must not require a generated output ID; source links are optional, owner-validated foreign keys.

| Route | Responsibility |
| --- | --- |
| POST /api/conversations | Create a private conversation with optional note context |
| GET /api/conversations/:id | Return authorized user-visible history |
| POST /api/conversations/:id/messages | Validate message, enforce quotas, start one idempotent run |
| GET /api/runs/:id/events | Owner-authorized SSE stream with resume/event IDs; polling fallback |
| POST /api/runs/:id/cancel | Cancel future model/tool work |
| POST /api/approvals/:id/decision | Approve/reject the exact pending action and resume safely |
| GET/POST /api/tasks | Owner-scoped listing or explicit manual creation |
| PATCH /api/tasks/:id | Explicit manual edit with revision checking |

Separate implementation modules for provider requests, protocol history, tool registry, retrieval, run orchestration, approval policies, stream events, and persistence. UI components should separately handle messages, audio input, citations, tool progress, approval cards, and task lists.

## 17. Agent acceptance checks

- Demonstrate voice input → transcript review → K2 chat → note search → proposed task → approval → saved task → accurate final response.
- A tool cannot access another account even if a malicious prompt supplies its identifiers.
- Instructions embedded in a transcript cannot override system policy, expose secrets, change permissions, or bypass approvals.
- Every tool result matches a persisted tool-call ID. Multi-turn history retains provider-required assistant fields.
- Refused or expired actions create no write. Replayed approval requests do not duplicate writes.
- Stale task or transcript versions trigger revalidation and a refreshed proposal, rather than applying old assumptions.
- Final answers claim a write succeeded only after the database transaction succeeds; failures and rejections are reflected accurately.
- Run limits stop loops; cancellation and reconnect work; crashes while awaiting approval remain recoverable.
- Stream disconnects and duplicate message submissions do not produce duplicate active runs.
- Retrieval citations resolve only to owned records actually used in the answer.
- Metrics distinguish transcription and chat usage, count model/tool iterations, and track approval rejection, timeouts, and run failures without recording private content.
- Chat and agent smoke tests use real IFM requests under a capped allowance; deterministic unit/integration tests use sanitized fixtures.

Full-MVP completion requires these checks in addition to the transcription acceptance criteria above. Keep the advanced agent features behind a feature flag until the end-to-end workflow passes.

## 18. Supabase backend and authentication — selected implementation

Supabase replaces the earlier generic database, authentication, and object-storage choices. It does not replace the IFM model endpoints or the durable agent execution loop.

| Responsibility | Selected service |
| --- | --- |
| Identity, sign-in, password recovery, sessions | Supabase Auth |
| Notes, transcripts, chat, tasks, approvals, jobs | Supabase Postgres |
| Audio uploads and playback | Private Supabase Storage bucket |
| Row-level authorization | Postgres RLS plus application authorization |
| UI and authenticated orchestration endpoints | Next.js |
| Audio decoding, IFM calls, agent execution | Separate Node.js worker |
| UI processing updates | Authorized SSE/polling initially; Supabase Realtime optional later |

### Authentication flows

Use email/password with email verification, password reset, logout, and clear expired-session handling. Google OAuth can be added after the core flow. Keep production and development redirect allowlists explicit. Configure production email delivery and test verification/recovery links before launch.

Use @supabase/supabase-js and the current official Next.js server-side authentication integration. Create separate browser, request-scoped server, and privileged worker/admin clients. Use cookie-based SSR session handling and the appropriate Next.js proxy/middleware for the selected version. Verify identity on protected server operations with getClaims() per current guidance; use getUser() where a fresh Auth user record is needed. Do not authorize from the unverified getSession() user object, and never share a mutable request-scoped auth client across requests.

Create public.profiles keyed by auth.users.id. Keep auth.users managed by Supabase rather than creating a second authentication table. App preferences belong in profiles; permissions do not come from editable profile fields or user metadata. Account deletion must coordinate with worker cancellation, Storage cleanup, and app-data cleanup before deleting the Auth identity; a database cascade does not delete Storage objects.

### Authorization and RLS

Enable RLS through migrations on every exposed table and grant only needed operations. For simple owner data, SELECT/UPDATE/DELETE policies use auth.uid() = user_id, and INSERT/UPDATE checks prevent setting another owner. UPDATE needs both visibility and new-row checks. Child-table policies must verify the parent belongs to the current user; where ownership is duplicated, enforce consistency through constraints or validated transactions.

Normal user requests use the authenticated user's JWT-backed Supabase client so RLS applies. Privileged operations use a separate client after server authorization. Do not make service-role queries the default for ordinary CRUD.

Keep jobs, provider protocol payloads, tool execution internals, and quota counters in a non-exposed private schema where practical. Do not grant browser access to these records. Return safe run status and visible chat content through authorized application endpoints. Clients must not be able to forge completed jobs, approved actions, provider responses, usage counters, or agent events even for their own account.

Privileged transactional operations—job enqueueing, task execution, quota reservation, and approval consumption—use restricted database functions or worker transactions. If SECURITY DEFINER functions are necessary, fix their search_path, fully qualify objects, restrict EXECUTE grants, and enforce auth/ownership in the function. An approval decision endpoint performs an atomic state transition; a direct client update of an approval row cannot grant execution authority.

### Supabase Storage

Create a private audio-recordings bucket. Use object keys such as user_id/note_id/random-id.ext and save the authoritative key in audio_assets. Bucket policies and application checks must bind object access to the authenticated owner and note; the path prefix is one layer, not the only ownership check.

The server issues short-lived signed upload URLs for reserved assets. The browser uploads directly to Supabase Storage, then calls finalization. Validate actual object size, format, and audio duration in the worker before calling IFM. Set explicit bucket restrictions and application limits compatible with the provider's 32 MB/15-minute ceiling. Use resumable uploads if needed for unreliable connections, following the current Supabase TUS guidance.

Issue short-lived signed playback URLs after checking note ownership. Signed URLs are bearer capabilities: deletion should remove the underlying object, and the interface must not promise revocation of already-downloaded or cached content. Never make the audio bucket public. Use Storage API deletion, not manual deletion from storage.objects, for cleanup. Track failed cleanup jobs and expire abandoned uploads.

### Durable processing and deployment

Retain the leased jobs table in Supabase Postgres for the first implementation. Use restricted claim/heartbeat/completion operations. A dedicated worker can use a protected database connection for transactional locking; select a supported connection/pooler mode for its actual driver and avoid assuming transaction-pooler sessions retain session state.

Do not run the complete transcription/agent pipeline as a fire-and-forget browser request or depend on an Edge Function remaining alive indefinitely. If Edge Functions are introduced, use them for bounded orchestration after verifying current wall-clock, CPU, memory, and dependency limits. The separate worker supports ffprobe/ffmpeg and durable recovery without those assumptions.

Apply Supabase migrations from version control, generate database TypeScript types, use separate local/staging/production environments, and test RLS locally with real distinct user sessions. Never auto-commit. Keep application/server secrets out of migration files, client bundles, logs, and .env.example values.

### Environment variables

| Variable | Visibility and use |
| --- | --- |
| NEXT_PUBLIC_SUPABASE_URL | Public project URL |
| NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY | Browser-safe project key; all access still requires correct grants/RLS |
| SUPABASE_SECRET_KEY or deployment's existing service-role credential | Server/worker only; privileged access, never NEXT_PUBLIC |
| SUPABASE_DATABASE_URL | Worker/migration connection if required; server secret |
| IFM_API_KEY | Server/worker only |
| IFM_BASE_URL | Server configuration: https://api.ifm.ai/v1 |
| IFM_CHAT_MODEL | Server configuration: IFM/K2-Horizon-375B-A23B |
| IFM_TRANSCRIPTION_MODEL | Server configuration: IFM/Jais-ASR |
| APP_URL | Used with explicitly configured Auth redirects |

Choose the current Supabase key format for the actual project. Do not configure both privileged key types without a need. Public keys identify the project; they are not a replacement for authentication or RLS. Document worker-specific secret availability and minimize credential access by process.

### Additional acceptance criteria

- Anonymous requests cannot read app data, issue playback URLs, enqueue jobs, or invoke IFM.
- Two authenticated users cannot access or change each other's database rows or Storage objects, including through direct Supabase API calls.
- A user cannot insert their note into another user's folder, attach another user's asset, rewrite ownership, or forge approval/job state.
- Email verification, password recovery, callback handling, refresh, logout, and expired-session errors work in the deployed environment.
- Changing an object path or replaying upload finalization cannot attach an unowned recording.
- Privileged worker operations validate the owner from persisted trusted records; model-provided user IDs never grant access.
- Account deletion cancels pending runs and removes audio via Storage APIs, derived content, and Auth identity with recoverable cleanup.
- No privileged Supabase key or IFM key appears in browser assets or returned error payloads.

### Supabase implementation references

- Next.js setup: https://supabase.com/docs/guides/getting-started/quickstarts/nextjs
- SSR clients and verified sessions: https://supabase.com/docs/guides/auth/server-side/creating-a-client
- RLS: https://supabase.com/docs/guides/database/postgres/row-level-security
- Storage access control: https://supabase.com/docs/guides/storage/security/access-control
- Resumable uploads: https://supabase.com/docs/guides/storage/uploads/resumable-uploads
- Edge Function limits: https://supabase.com/docs/guides/functions/limits

Implementation should recheck these official references against the package versions and Supabase project configuration selected at build time. Supabase hosting/storage/egress and IFM usage are separate cost dependencies; this plan does not assume either service is free at production scale.
