---
name: mechanic-cli
metadata:
  version: "1.1.0"
description: >
  Use this skill whenever the user is working with the Mechanic CLI, a Mechanic task repo,
  portable Form definitions, Form test cases, Function drafts and saved cart previews, local task development, task sync, task preview, task publish, API tokens,
  bundled/unbundled task helper directories, or commands like mechanic init, mechanic doctor,
  mechanic shop status, mechanic tasks list, mechanic tasks open, mechanic tasks pull,
  mechanic tasks status, mechanic tasks preview, mechanic tasks diff, mechanic tasks publish,
  mechanic tasks bundle, mechanic tasks unbundle, or mechanic github init.
  Use for task sync, Form checks, Function draft management and separate staging activation or deactivation. For writing or debugging
  the Liquid task logic itself, use the mechanic-task-writer skill first, then return to this
  skill to preview, diff, and publish.
---

# Mechanic CLI

Choose the writer for the work. Use `mechanic-task-writer` for Liquid event handlers, `mechanic-form-writer` for Forms and `mechanic-function-writer` for cart and checkout rules. Use the CLI for checks, review and authorized changes.

## Shop event setup

For Shopify field changes, read `mechanic tasks guide --section shopify-watch-fields.md` before choosing a watch. Copy exact case-sensitive paths under the right topic. Check literal subscriptions offline with `mechanic tasks validate tasks/prices.json --json`. Confirm availability in the shop’s editor and preview Liquid-generated subscriptions separately. Older builds may lack this section or command. Check the installed help and use the current Task Writer reference if needed.

Use `mechanic tasks guide --section shop-events.md` with a bundle that lists this section in `mechanic tasks guide --json`. Otherwise use the current Task Writer skill. For ShopifyQL events and new webhooks, confirm the source and topic in the editor under **Add subscription**. On an authorized shop, `mechanic webhooks list --json` lists enabled incoming webhooks. It cannot establish that a topic is free or identify every ShopifyQL event or custom Shopify webhook. Ordinary Task sync and synthetic preview do not provision sources. Never put webhook URLs in a project.

## Shop access and review

CLI 0.3.0 and MCP 0.2.0 introduced optional production summaries. For a user-supplied exact name, use `mechanic ai access --json` or MCP `get_automation_access` first, then `mechanic ai access --kind task --name "Example" --json` or `inspect_shop_automation`. The owner controls this separately per shop under **Settings → General → Ask Mechanic**. A summary describes structure only. Never reconstruct an export from it or use broader token access to bypass a denial. Ordinary token permissions are independent. Use an authorized export for edits.

The reviewed creation and activation tools are separately gated on staging. On production, use the builder for human review. Existing authorized CLI sync and Function commands have their own effects and permissions. Never switch to them to work around a rejected review.

See [production automation summaries](references/automation-summaries.md) for safe setup and examples for all three kinds.

## Shared writing guides and draft creation

Check the installed subcommand's help first. In builds with the shared writers, use `mechanic tasks guide --section core`, `mechanic forms guide` and `mechanic functions guide` offline. Add `--json` to inspect the version and digest. Compare these across clients if instructions differ. Keep examples synthetic and preserve the checks when repairing a definition.

For Forms use `mechanic forms validate <file>` and `mechanic forms preview <file> --cases <file>`. Keep answers and expectations separate from the portable Form. Review each result even when the file imports successfully.

For a staging request to create a new unpublished Form or inactive Function, follow [reviewed builder creation](references/reviewed-builder-creation.md). Use the reviewed commands only. If unavailable, leave the work local. The ordinary linked Function workflow below is separate.

Use user-facing language around `publish`, not `push`, unless you are referring to Git.

## Live changes on staging

After saving, stop. Only on a separate request to turn a saved resource on or off, follow [reviewed live changes](references/reviewed-live-changes.md) for Tasks, Forms and Functions in Ask Mechanic, CLI or MCP. Verify the shop and exact resource. Explain the warnings and let a person confirm the specific version and action. Use only the reviewed staging command. No ordinary publication fallback, automatic approval or retry.

## Function drafts

Use `mechanic-function-writer` when designing a checkout rule. A Function file is a portable JSON definition. Use `mechanic functions validate <file>` and `mechanic functions preview <file>` offline. In a connected project, list drafts, pull one by ID, compare the file with `mechanic functions diff <file>`, and use `mechanic functions save-draft <file>` to save it to that shop. Use `mechanic functions open <file>` to review the saved rule, select shop resources, approve permissions, or publish. A linked Function file keeps its connection by shop, API host, and project-relative path. Pull the existing draft before editing it on a new machine, and keep using its linked file. Running `save-draft` on an unlinked file creates a draft. The Function commands require CLI 0.2.0 or later. Check `mechanic functions --help` for availability.

When checking a proposed edit against the shop, use `mechanic functions preview <file> --shop` and `mechanic functions validate <file> --shop`. Outside the staging activation pilot, for an explicit request to publish a linked Function on a shop enabled for ordinary CLI publishing, review the preview and `mechanic functions publish <file> --dry-run`. The ordinary linked-file command is `mechanic functions publish <file>`. If its result is uncertain, inspect the shop before asking the person how to proceed.

## Reviewed task authoring on staging

When the user requests the staging pilot, read [the staging workflow](references/stateless-task-authoring.md) before using Ask Mechanic, the CLI or MCP. Send the complete task and synthetic examples on each preview. Check the shop and target, preserve every expectation during repairs and leave confirmation to the person. Keep the review token out of chat. If the pilot is unavailable, stop before saving.

## Task workflow

First check whether the repo is initialized.

If `mechanic.json` is missing:

```bash
mechanic init --shop <shop.myshopify.com>
mechanic tasks status
```

The user needs a Mechanic API token before authenticated commands can pull,
preview remote tasks, or publish. They create it in Mechanic Settings -> API
tokens. Paste it during `mechanic init`, or run `mechanic auth login` after
init. Never print the token, commit it, or store it in repo files.

Ask whether the user wants to bring existing Mechanic tasks into the repo or start from a
new local task. If they want existing tasks and they are comfortable pulling every task for
the shop, run:

```bash
mechanic tasks pull
```

If they only want one existing task in a fresh repo, run `mechanic tasks list --verbose` and
use the remote task ID with `mechanic tasks pull <remote-task-id>`.

If the user wants to start from scratch instead of pulling an existing task:

```bash
mechanic tasks new <task-slug>
mechanic tasks status <task-slug>
```

`mechanic tasks new` creates a local starter JSON file and matching helper directory only.
It does not create anything in Mechanic until the task is published.

If `mechanic.json` exists, start by understanding the repo state:

```bash
mechanic doctor
mechanic tasks status
mechanic shop status
```

After editing one task:

```bash
mechanic tasks status <task>
mechanic tasks preview <task>
mechanic tasks diff <task>
mechanic tasks publish <task> --dry-run
mechanic tasks publish <task>
```

Only run the final publish command when the user has explicitly asked to publish or has
confirmed after seeing preview/diff/dry-run output.

## Editing Task Files

Mechanic CLI repos use canonical JSON files under `tasks/`. A task may also be unbundled into
a helper directory for editing long fields:

```bash
mechanic tasks unbundle tasks/example-task.json
mechanic tasks bundle tasks/example-task
```

Most task commands accept a task selector. Prefer the shortest clear selector for conversation,
usually the unique local slug. Use the full file path only when there is ambiguity. A selector
can be a unique local slug, a JSON file, a helper directory, or a linked remote task ID:

```bash
mechanic tasks preview example-task
mechanic tasks preview tasks/example-task
mechanic tasks preview tasks/example-task.json
mechanic tasks preview <remote-task-id>
```

When a helper directory exists and has changed, bundle it before previewing or publishing the
canonical JSON file. If the CLI says the helper is stale, do exactly what it says and bundle
the helper directory.

When a task has `subscriptions_template`, treat `subscriptions` as generated state. Edit the
template/helper file, not the rendered `subscriptions` array.

Use `mechanic tasks list --verbose` when you need to see remote IDs, linked local files, and
hashes. Use `mechanic tasks open <task>` when the user wants to jump from a local file, helper
directory, slug, or remote ID to the task in the Mechanic app.

## Preview

Preview is the confidence check before publish:

```bash
mechanic tasks preview example-task
```

Use `--verbose` when the user needs terminal-readable event, task run, and action run details:

```bash
mechanic tasks preview example-task --verbose
```

Use `--remote` to preview the task currently saved in Mechanic:

```bash
mechanic tasks preview example-task --remote
```

Use `--json` when another agent, script, or CI job needs structured output:

```bash
mechanic tasks preview example-task --json
```

Preview reports sample event results, action failures, validation errors, and Shopify
permissions detected by the previewed code paths. Missing Shopify permissions cannot be
approved through the API; they are approved in Mechanic after the task is published or enabled.

CLI previews use supplied events or topic samples. The editor can also use shop events.
Keep verbose and JSON output private. Check every expected outcome, including cases where
the task should do nothing. A failed check can occur with zero failed runs.

## Shop Status

Use `mechanic shop status` as a quick operational check for the configured shop. It reports
running runs, waiting runs, queue lag, and top backlog groups. This is useful before publishing
a risky task, debugging a shop that feels slow, or answering "is Mechanic backed up for this
shop?".

Use `mechanic shop status --json` for agents, dashboards, or scripts.

## Safety Rules

- Never run `mechanic tasks publish --all` unless the user explicitly asks to publish every task.
- Prefer one-file commands while users are learning or testing.
- Prefer task slugs in examples and user-facing instructions; use paths or remote IDs only when
  needed to resolve ambiguity.
- Remember that `mechanic tasks pull` without an argument pulls every remote task. In a fresh
  repo, use `mechanic tasks list --verbose` and then `mechanic tasks pull <remote-task-id>`
  when the user only wants one existing task. In an already linked repo, a local task slug is
  usually fine.
- Do not publish when `mechanic tasks status` says a helper needs bundling.
- Do not ignore token/shop mismatch errors; they mean the API token is not valid for the
  configured shop. Do not try to discover or print which other shop a token belongs to.
- Treat `mechanic tasks diff` differences as information, not a failure. Use `--exit-code` only when CI or the user explicitly wants differences to fail.
- When `mechanic tasks diff` says Mechanic changed since the file was last synced, read whether
  the local file also has unsynced changes. If only Mechanic changed, pull the task normally.
  If both sides changed, help the user reconcile or merge the changes first. Use `--force`
  only after the user confirms the direction: `mechanic tasks pull <remote-task-id> --force`
  keeps the current Mechanic version, and `mechanic tasks publish <task> --force` keeps the
  local file. Run a publish dry-run before force-publishing when possible.
- New tasks created by publish are disabled. Leave them disabled unless the user separately requests activation.
- Publishing local task JSON does not enable or disable existing tasks.
- Repo-wide `mechanic tasks status` checks remote state only for small projects. In large repos,
  it skips remote checks by design; use `mechanic tasks status <task>` for one task.
- Do not expose or log API tokens.
- For custom API hosts, only use `MECHANIC_TRUST_API_BASE_URL=1` when the user is intentionally
  testing against a Mechanic API host they control. Do not set it globally in examples.

## GitHub Sync

GitHub Actions are optional automation, not the first workflow users need to understand.

Use this only when the user asks for GitHub sync, PR validation, pull-back PRs, or deploy
from GitHub:

```bash
mechanic github init
```

The generated workflows are for one shop. Users configure `MECHANIC_API_TOKEN` as a GitHub
secret. Prefer an interactive secret prompt such as `gh secret set MECHANIC_API_TOKEN`; do
not put token values directly in shell commands, scripts, commits, logs, or chat. Keep the
mental model simple:

- PR validation checks task files.
- Manual deploy always dry-runs first, then publishes only when `mode=deploy`.
- Sync-from-app is manual by default and pulls Mechanic changes into a PR instead of committing directly to `main`.
- After deploy, the workflow opens or updates a sync-state PR so `.mechanic/links.json` and
  task hashes stay current.
- Sync-from-app is update-only in V1; it does not prune local files for tasks deleted in Mechanic.

Do not introduce GitHub Actions into the basic path unless the user asks for Git sync,
deployment from GitHub, or automated pull-back PRs.

## Hand Off To Task Writing

If the user asks to design, write, or debug the Liquid automation logic itself, use the
`mechanic-task-writer` skill for that work. After the task file or helper directory is edited,
return to this workflow for bundle, preview, diff, dry-run, and publish.
