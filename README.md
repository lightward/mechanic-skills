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

## Start with Claude Code or Codex

Already using a shop token? Keep your project, environment and token in place. Ask “Why has my Task been failing this week?” and include the exact Task name. For one event in a project, give its ID and ask what happened.

For connected Task work, ask the assistant to run `mechanic start --shop example.myshopify.com --json` with your shop domain. Approve personal access in Shopify only if you trust that tool with private event history and direct Task publishing. Tell the assistant when you approve. It repeats the command to finish and can reuse that connection for up to 24 hours. No shop token or MCP setup is required.

For a single failure, use **Copy prompt for Claude Code or Codex** on the event in Mechanic. Open the named link in Shopify and confirm the shop and requested access. The copied prompt uses Node.js 22+ and `npx` with CLI 0.4.0. It can explain an event without installing skills, setting up a project or granting publishing access. Reply “approved” in the same tool. When a session expires, paste the event prompt again. For ongoing work, [install](#installation) both `mechanic-cli` and `mechanic-task-writer`. Start a new conversation in a private shop project. [See how to debug, fix and build Tasks with the CLI](mechanic-cli/SKILL.md).

Installing skills adds instructions. It doesn’t install the CLI or grant shop access. Claude Code and Codex keep separate Shopify approvals. Testing a fix leaves the Task unchanged. When asked to save, the assistant sends a second Shopify link for the exact change to the existing Task. New Tasks carry their own Preview Events and Expected Outcomes. The [CLI skill](mechanic-cli/SKILL.md) explains how to run them, compare edits and request Shopify reads only when needed. Forms use separate submission cases, and Functions keep their test carts in the definition. When the outcome depends on multiple events, also test the sequence. The CLI supports a customer account Form, its receiving Task and that Task’s own callbacks and scheduled events.

## Choose the right access

Use [owner-approved summaries](mechanic-cli/references/automation-summaries.md) for a named automation. The opt-in controls these read-only tools separately from the permissions of an ordinary shop token. Keep read-only lookups separate from requests to save or activate changes. For [product and variant metafields, batch dates and inline links](mechanic-form-writer/references/gift-batch.json), use CLI 0.3.1+ or MCP 0.2.1+.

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

Mechanic Skills is released into the public domain under [the Unlicense](./UNLICENSE).

## Maintaining the authoring contract

A change to a builder, a Task preview rule, a guide or a reference needs review across clients. The public lock records SHA-256 fingerprints only. Each repository checks its own sources and generated files against the same pinned skills commit. UI CI also rebuilds the API guides and both engines from its own source. Package checks run against an offline installation of the archive. A scheduled comparison with the public default branch detects clients left behind after a skills update.

To check the examples and the current guide in a local fish terminal, run these commands from the repository root with Node.js 22 or newer.

```fish
node --test scripts/*.test.mjs
node scripts/verify-authoring.mjs skills .
```

### Shop event guidance

Use [shop-events.md](mechanic-task-writer/references/shop-events.md) for ShopifyQL events, incoming Mechanic webhooks and filtered Shopify webhooks. Each JSON block is a complete synthetic Task checked through the in-app Ask reviewer. Keep the setup instructions and examples together. The CLI and MCP use the same section name. The public Learn assistant uses the published docs separately.

When the editor picker, webhook setup, or ShopifyQL trigger and payload change, review the shared core and these examples before refreshing the fingerprints. Run the API Task Writer specs and the cross-client check above. The lock checks the listed files only. Add new source paths when moving this behavior or adding another source type. A green source check cannot verify a published package or a running app.

### Task guide refresh

Treat an edit to the current references or core as a content patch. Bump the Task Writer patch version for changed content and run the checks above. Keep the same reference filenames and major and minor version. Adding a section or changing the feature set needs coordinated client updates. Check the archive against the installed readers before making it public.

Test an upgrade with the previous cache, a newer compatible patch, a rollback and an incompatible archive. The same version must never identify two different guides. Confirm that a failed refresh preserves the last verified guide and that a clean offline installation reads the bundled copy. Roll back published guidance with a newer corrected patch so clients that have already accepted it can recover.
