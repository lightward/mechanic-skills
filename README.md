# Mechanic Skills

Agent skills for [Mechanic](https://mechanic.dev), the Liquid-based automation platform for Shopify, built by [Lightward](https://lightward.com).

These skills work with any coding agent that supports the [Agent Skills](https://skills.sh) standard, including Claude Code, OpenAI Codex, Gemini CLI, Cursor, GitHub Copilot, and others.

## Available Skills

| Skill | Description |
|-------|-------------|
| [mechanic-task-writer](./mechanic-task-writer/) | Write, edit, debug, and optimize Mechanic tasks with production-ready patterns, GraphQL queries, and bulk operations |
| [mechanic-cli](./mechanic-cli/) | Manage local Tasks, Forms and Function drafts, preview changes, and sync with a Mechanic shop |
| [mechanic-form-writer](mechanic-form-writer/SKILL.md) | Write a portable Form and check synthetic answers, conditional fields and submitted keys. |
| [mechanic-function-writer](mechanic-function-writer/SKILL.md) | Write a discount, bundle, checkout validation, delivery or payment rule and test it with sample carts. |

## Choose the right access

Use [owner-approved summaries](mechanic-cli/references/automation-summaries.md) for a named automation. The opt-in controls these read-only tools separately from the permissions of an ordinary shop token. Keep production lookups separate from staging reviews. For [product and variant metafields, batch dates and inline links](mechanic-form-writer/references/gift-batch.json), use CLI 0.3.1+ or MCP 0.2.1+.

## Local authoring checks

Use matching builds for the staging pilot. Read the [Task review](mechanic-cli/references/stateless-task-authoring.md) and [Form and Function review](mechanic-cli/references/reviewed-builder-creation.md) instructions first. Staging saves require human confirmation. A separate, optional [live change review](mechanic-cli/references/reviewed-live-changes.md) covers enabling and disabling Tasks, publishing and unpublishing Forms, and activating and deactivating Functions. Each action needs fresh confirmation and can affect a real shop. Installing the released skills does not enable shop access or activate an assistant.

Shopify watches use the Mechanic API’s launch topics and editor field choices. The Task writer ships the versioned catalog in `shopify-watch-fields.md`, loaded on demand. The Learn reference and the CLI validator use the same source. The app checks shop availability separately.

To check these files, use a local fish terminal in the Mechanic API checkout with the other repositories as siblings. Omit the docs argument to check the skill alone.

```fish
set -lx PATH $HOME/.rbenv/shims $PATH
bin/rails runner ../mechanic-skills/scripts/sync-shopify-watch-fields.rb --check ../mechanic-docs
bin/rails runner ../mechanic-cli/scripts/sync-shopify-event-fields.rb --check
```

For a change, rerun both commands without `--check` before syncing the Task guide below. Review new paths against the API, bump the Task writer version and run the cross-client checks. Update the Learn page in the same release.

The skill folders own the writing instructions. The UI supplies Form templates, portable schemas and the builders used to check examples. The sync scripts regenerate the clients’ pinned copies. The API verifies the digest and uses the guide selected in the saved tool call. Form cases travel separately from the definition. Function test carts stay inside it.

In a local fish terminal from mechanic-skills, with sibling checkouts, Node 22 and dependencies installed, run the following. Adjust the four paths for separate worktrees.

```fish
set -l ui (realpath ../mechanic-ui)
set -l api (realpath ../mechanic-api)
set -l cli (realpath ../mechanic-cli)
set -l mcp (realpath ../mechanic-mcp)
node --test scripts/*.test.mjs
node scripts/sync-task-writer.mjs --check $api $mcp $cli
node $ui/utils/syncPortableWriters.mjs --check (pwd) $api $cli $mcp
npm --prefix $cli run build
npm --prefix $mcp run build
node scripts/check-portable-writers.mjs $ui $api $cli $mcp
```

For an intentional update, bump the affected skill version and rerun the relevant sync command without `--check`. Review generated changes, rebuild and repeat the checks. The parity test uses the UI tool dispatcher, pinned Rails guide, built CLI and MCP over stdio. It checks a POS Form and a payment rule with both correct examples and deliberate mistakes. No model or shop credentials are needed.

## Installation

In your local fish terminal, install all published skills or choose an individual one using `--skill`.

```fish
npx skills add lightward/mechanic-skills
```

For individual installs, choose one of the following in your local fish terminal.

```fish
npx skills add lightward/mechanic-skills --skill mechanic-task-writer
npx skills add lightward/mechanic-skills --skill mechanic-form-writer
npx skills add lightward/mechanic-skills --skill mechanic-function-writer
npx skills add lightward/mechanic-skills --skill mechanic-cli
```

You can also copy a skill folder to your agent's skills directory.

| Agent | Location |
|-------|----------|
| Claude Code | `~/.claude/skills/` |
| Codex | `~/.codex/skills/` |
| Gemini CLI | `~/.gemini/skills/` or `~/.agents/skills/` |
| Cursor | `.cursor/skills/` (project) or `~/.cursor/skills/` (global) |

## What is Mechanic?

Mechanic is an automation platform for Shopify stores. It uses Liquid templates, GraphQL queries, and event subscriptions to automate tasks like tagging orders, sending emails, managing inventory, and syncing data. Learn more at [learn.mechanic.dev](https://learn.mechanic.dev).

## MCP Server

Mechanic has a public MCP server that provides access to the task library and documentation. If your agent supports MCP, you can connect it for enhanced task search and doc lookups. See [learn.mechanic.dev/resources/mcp](https://learn.mechanic.dev/resources/mcp) for setup instructions.

## Resources

- [Mechanic](https://mechanic.dev/) — install from the [Shopify App Store](https://apps.shopify.com/mechanic)
- [Mechanic Task Library](https://tasks.mechanic.dev) — 359+ production-ready tasks
- [Mechanic Documentation](https://learn.mechanic.dev)
- [Mechanic Tasks GitHub](https://github.com/lightward/mechanic-tasks)
- [Shopify GraphQL API](https://shopify.dev/docs/api/admin-graphql)
- [Shopify Dev MCP](https://shopify.dev/docs/apps/build/devmcp)

## License

MIT

## Maintaining the authoring contract

A change to a builder, a Task preview rule, a guide or a reference needs review across clients. The public lock records SHA-256 fingerprints only. Each repository checks its own sources and generated files against the same pinned skills commit. UI CI also rebuilds the API guides and both engines from its own source. Package checks run against an offline installation of the archive. A scheduled comparison with the public default branch detects clients left behind after a skills update.

For a coordinated change, use the intended release revisions in sibling checkouts. Verify the Forms features in the release before updating the lock. In a local fish terminal from mechanic-skills, regenerate the outputs, run the cross-client checks above and then record the reviewed result.

```fish
node scripts/sync-task-writer.mjs ../mechanic-api ../mechanic-cli ../mechanic-mcp
node ../mechanic-ui/utils/syncPortableWriters.mjs . ../mechanic-api ../mechanic-cli ../mechanic-mcp
node scripts/check-portable-writers.mjs ../mechanic-ui ../mechanic-api ../mechanic-cli ../mechanic-mcp
node scripts/verify-authoring.mjs --record ../mechanic-ui ../mechanic-api ../mechanic-cli ../mechanic-mcp
node --test scripts/*.test.mjs
```

Review the changed fingerprints with the source diffs. Pin the resulting skills commit in each companion authoring workflow. If a client fails, fix the source or regenerate from the reviewed release before publishing. Never pull live shop data for these tests.


### Shop event guidance

Use [shop-events.md](mechanic-task-writer/references/shop-events.md) for ShopifyQL events, incoming Mechanic webhooks and filtered Shopify webhooks. Each JSON block is a complete synthetic Task checked through the in-app Ask reviewer. Keep the setup instructions and examples together. The CLI and MCP use the same section name. The public Learn assistant uses the published docs separately.

When the editor picker, webhook setup, or ShopifyQL trigger and payload change, review the shared core and these examples before refreshing the fingerprints. Run the API Task Writer specs and the cross-client check above. The lock checks the listed files only. Add new source paths when moving this behavior or adding another source type. A green source check cannot verify a published package or a running app.
