# V2 multi-user architecture proposal

Date: 18 Dec 2026. Status: **proposal, for your approval before any code changes.**

## Verdict
**Yes, add an abstraction layer now, but not Supabase yet.**

Phase 1 already did most of the work:
- The learning logic is pure and never touches storage.
- Storage is reached through one async API.
- Each user's history is an append-only answer log, with schedules worked out from it.

That log design fits a cloud database and syncing very well. What's missing is the idea of a *signed-in user* and a clear line between *shared content* and *private user data*. That's a small refactor to do before Phase 2. Supabase plugs in behind the same interfaces later.

## What stays as it is
| Part | Why it survives |
|---|---|
| Scheduler interface, V1 baseline, FSRS slot | Pure functions: state in, state out. They don't care where data lives |
| Statuses from evidence, exam rules, config validation | Pure, and already tested |
| The answer log as the source of truth | Maps directly to a `reviews` table. Rebuilding scheduler state from it makes syncing simple (below) |
| Content catalog and stable item ids | Becomes the shared curriculum. Ids stay as they are |
| No build step, plain JS | Still deploys as static files |
| Tests in JavaScriptCore | Unchanged; more tests are added |

## What changes

### 1. Three interfaces between the learning engine and the outside world
```
AuthProvider        currentUser() · signIn() · signOut() · onChange()
                    → { userId (opaque UUID), displayName, role: 'learner' | 'admin' }
UserRepository      getState / saveState / appendEvents / readEvents(since) / export
                    every call is scoped to the signed-in user; no call takes another user's id
ContentRepository   getCurriculum(version) · getAppSettings()            (everyone: read-only)
                    saveDraft / approve / saveAppSettings               (admin only)
```
The learning engine receives these through a single `session` object and never imports a backend directly.

| Interface | Local mode (now) | Cloud mode (later) |
|---|---|---|
| AuthProvider | `LocalAuth`: pick a local user, no password. **Dev only**, and labelled as such | `SupabaseAuth`: email and password, or a magic link |
| UserRepository | `LocalUserRepo` (browser storage, keyed by user id) | `SupabaseUserRepo` |
| ContentRepository | `FileContentRepo` (V1 data files plus V2 content files) | Approved content in Postgres, or a published JSON bundle |

A shared **contract test suite** runs against each implementation, so local and cloud behave the same.

### 2. Users, not "profiles"
- The hard-coded Hari/Akhila list in `config/app.json` goes.
- User ids become opaque, so they're no longer the names `hari` and `akhila`.
- Per-user settings, such as exam date and daily target, move into the user's own record.
- App-wide rules (exam rules, status thresholds, planner) stay shared. Only an admin can change them.
- **Roles come from the server, never from the client.** In local mode a dev config sets the role.

### 3. Everything a user does becomes an event with its own id
- **Events:** answers, lesson completions, mock results and overrides are each stored as `{ id: uuid, userId, t, kind, … }`.
- **Syncing:** it becomes "upload events I haven't sent yet". The client-made ids prevent duplicates, two devices merge by combining their events, and derived state (schedules, statuses, readiness) is simply rebuilt. That avoids conflict-resolution code.
- **Exception:** settings use last-write-wins.

### 4. Security model (cloud)
- **Isolation is enforced in the database** with Postgres Row Level Security: every user table has `user_id = auth.uid()`. It is never enforced by client-side filtering. Even a modified client can't read the other account's rows.
- **Content tables:** everyone can read *approved* rows, and only `role = admin` can write. Drafts are visible to admins only.
- **Keys:** only the public anon key goes in the repo. The service key never goes to GitHub.
- **Testing:** RLS policies get their own tests, signing in as user A and trying to read user B's rows, which must fail.

### 5. Proposed cloud tables (for reference; not built now)
| Data | Tables |
|---|---|
| Shared | `content_items(id, type, level, data, provenance, status: draft/approved, version)`, `app_settings` |
| Per user | `user_settings`, `events` (reviews, lessons, mocks), optional `scheduler_cache` |
| Access | `user_roles(user_id, role)` |

## Hosting
> **Decision, 18 Dec 2026:** the trial build is also served as a static website on GitHub Pages so both learners can use their own devices.
> There is still no shared backend. Each person's data lives only in the browser where they use the app, and nothing is sent to a server.
> So the local sign-in on the website is a **name picker for that device**, not a login: it protects nothing, but there is no shared data for it to protect.
> Anyone holding the device can open any profile on it. Real logins (Supabase) are still the plan once data has to be shared between devices.

- **GitHub:** holds the source. Hosting is a static front end (GitHub Pages, Cloudflare Pages or Netlify) plus Supabase for logins and the database.
- **The catch, voice:** the Kokoro voice server is local Python with PyTorch and **cannot run on static hosting**.
  - **Plan:** serve the 1,543 pre-generated clips (23 MB) as static files, or from Supabase Storage.
  - **New audio** is generated locally by you as admin and then uploaded.
  - **If a clip is missing online**, the browser's own Japanese voice is used instead.
  - **Hoshi-sensei's live speech** gets the same treatment.
- **Check before choosing:**
  - GitHub Pages from a *private* repo needs a paid GitHub plan.
  - Supabase's free projects pause when idle.

## Supabase: evaluate now, add later
**Fits well:**
- Login plus Postgres plus Row Level Security, in one service.
- A JS client that loads without a build step.
- A free tier that's enough for two users.

**Not now, because it would add:**
- network handling and error states
- login screens
- keys and project setup

All of that would land while the learning experience is still changing. With the interfaces above, adding it later is a contained step that **doesn't touch the learning engine**.

**Alternatives considered:**
- **Firebase:** a document database, and its security rules are harder to test for this data shape.
- **PocketBase:** you'd have to host and maintain a server yourself.

## Order of work
1. **Refactor (small, before Phase 2):**
   - Add `session`, `AuthProvider`, `UserRepository` and `ContentRepository`.
   - Add local implementations and contract tests.
   - Switch to user ids and events.
2. **Phase 2:** learning and retention, built and tested in local mode only.
3. **Hosting step (later):**
   - Supabase schema, RLS and its tests.
   - `SupabaseAuth` and `SupabaseUserRepo`.
   - Deploy from GitHub.
   - Static audio.
4. **Admin tools (later):** content drafts and approval, and app settings.

No V1 migration, no FSRS install and no new curriculum content at any of these steps.
