# Create a reviewed Form or Function on staging

Start with a new portable definition. Preserve existing IDs when the request is an edit and stop before creation. This pilot only creates new Forms and Functions. Use [Task review](stateless-task-authoring.md) for Liquid automations.

## Check locally

In a local fish terminal with the matching CLI, choose the commands for the requested resource. The guides and local previews need no shop credentials.

```fish
mechanic forms guide --family manufacturing-stage --example
mechanic forms validate form.json
and mechanic forms preview form.json --cases cases.json

mechanic functions guide --family payment --json
mechanic functions validate function.json
and mechanic functions preview function.json
```

- Keep 1 to 20 synthetic Form cases in a separate file. Specify what is visible, which answers are invalid or the exact submitted fields. Check at least one success and the boundary conditions. Every case must report `Passed`.
- Keep test carts and expected outcomes in the Function. Compare qualifying and excluded carts and exact thresholds. Every cart needs a checked expectation. An imported example that matches can be saved inactive. Explain that the shop’s products and checkout still need verification.
- Resolve failed, pending, estimated and inputs-only cases before asking for review. Preserve the original tests during repairs. Leave webhook connections and shop selections to the merchant. Never remove a required connection or discard a linked record’s identity to make a check pass.

## Review in one client

For CLI and MCP, confirm the user requested staging. Require `MECHANIC_TASK_AUTHORING=staging`, `MECHANIC_SHOP_DOMAIN` and a private, owner-only absolute `MECHANIC_API_TOKEN_FILE`. Never request or display the token. Only use the pinned staging API with a verified, eligible shop and the corresponding feature enabled. These clients do not invoke the assistant. An MCP host may bill separately. The in-app Claude pilot has separate shop eligibility and one cumulative $10 staging budget.

**CLI**. Confirm that `save-draft --help` includes `--review`. In a local fish terminal, the following commands request a staging review without saving. Send only the relevant definition.

```fish
mechanic forms save-draft form.json --cases cases.json --review --dry-run --json
mechanic functions save-draft function.json --review --dry-run --json
```

Explain the shop, the complete normalized definition and what the tests established. If the user wants to save, the person runs the reviewed command interactively without `--dry-run --json`, verifies the new review and enters confirmation themselves. Keep `--review`. Never fall back to ordinary Function save or publication.

**MCP**. Call `preview_form` with `{json, cases}` or `preview_function` with `{json}`. After an explicit save request, call `save_form_draft` or `save_function_draft` with exactly the same arguments. A person must confirm in the trusted client form. If unavailable, leave the definition local.

**Ask Mechanic**. Choose **Open in builder** on the completed, validated answer. Inspect the unsaved definition, selections and test results before separately saving in the editor. Do not publish, enable, submit or connect anything during authoring.

## Confirm the result

The CLI and MCP send the builder definition for review. Form answers stay local. Function carts are part of the definition. Keep the receipt private. After a change, expiry (15 minutes), refusal or HTTP 409, preview again. On 429 wait for `Retry-After`. A 422 capacity response requires checking the saved resource limit. Never delete resources to make room. If a write is uncertain, inspect Mechanic first. Never replay a save automatically. Report success only for the intended shop, returned ID and inactive state.

After the save, stop. For a subsequent, explicit request to go live or turn an item off, follow [reviewed live changes](reviewed-live-changes.md). The save review cannot authorize that change.
