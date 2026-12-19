# Review a live change on staging

**Staging can affect a real shop.** Treat a live change as a separate request after the resource is saved. Never infer approval from the initial brief, a passing preview, a save, a chat message saying “yes” or a previous confirmation. Never grant permissions, choose a destination or modify a saved definition as part of activation.

First identify the intended shop, saved item and exact action. If any are ambiguous, clarify before proceeding. A saved Task must be disabled, a Form unpublished and a Function inactive before going live. To turn one off, review the currently live version, which may differ from an unpublished edit. An already live item cannot be replaced through this flow.

## Choose one action

| Resource | Ask Mechanic | CLI | MCP |
| --- | --- | --- | --- |
| Task | Enable task | `mechanic tasks enable ID` | `enable_task` |
| Task | Disable task | `mechanic tasks disable ID` | `disable_task` |
| Form | Publish form | `mechanic forms publish ID` | `publish_form` |
| Form | Unpublish form | `mechanic forms unpublish ID` | `unpublish_form` |
| Function | Activate function | `mechanic functions activate ID` | `activate_function` |
| Function | Deactivate function | `mechanic functions deactivate ID` | `deactivate_function` |

Use the saved resource UUID for `ID`. Keep the full review, private settings, credentials and single-use review token out of chat and logs. The token expires after five minutes. It is separate from the 15-minute save review. A new shop, user, target, version, permission change, refusal or expired review requires a fresh review and human decision.

## Explain the effects

- **Task**. Explain which events can trigger real actions, required permissions and what happens to customers, orders or external systems. Preview checks cover examples. Disabling cannot recall sent messages or reverse earlier changes. Queued work can still finish.
- **Form**. Identify the surface, intended audience and submission destination. A submission may trigger Tasks. Publishing alone does not install a placement or configure a missing connection. Unpublishing cannot undo previous submissions or their effects.
- **Function**. Explain which carts or checkouts qualify and what changes for buyers, including prices, checkout validation, delivery, payment options or bundles. Imported example carts do not verify live behavior. Deactivation does not change completed orders.

## Confirm separately

**Ask Mechanic** offers **Review a live change**. Choose the saved item and intended action. A disabled Task save also offers **Review before enabling**. Check the shop, ID, version, definition and warnings. The person must acknowledge the effects and select the action by name.

**CLI and MCP** require an eligible staging shop, the existing `MECHANIC_TASK_AUTHORING=staging` setup, an exact `MECHANIC_SHOP_DOMAIN`, a private owner-only absolute `MECHANIC_API_TOKEN_FILE` and separate `MECHANIC_ACTIVATION=staging` opt-in. Function activation over the public API requires additional shop approval. If unavailable, stop. Never fall back to ordinary `tasks publish`, `functions publish` or a different API.

**CLI** accepts `--dry-run --json` for review only. Keep private results local. In a local fish terminal, this example uses a synthetic saved ID.

```fish
mechanic tasks enable 00000000-0000-4000-8000-000000000001 --dry-run --json
```

The person must run the desired command interactively for a fresh review and enter confirmation themselves. Never supply the confirmation, pipe input, wrap the command in a retry or include it in a save script.

**MCP** takes only `{ "id": "saved-resource-uuid" }`. Call the specific tool only after the user requests that separate change. Require a trusted client that displays the complete review and asks the person to confirm. Stop if it cannot present a human form. Never simulate acceptance or pass approval as a tool argument.

## Verify the outcome

Report a live change only when the response confirms the intended action, ID and resulting state. A pending response means the state is unknown. On an interrupted request, HTTP 503 or any ambiguous result, inspect the item in Mechanic before doing anything else. On 403, check permissions and prerequisites. On 409, recheck the current saved or live version. On 429, wait for `Retry-After`. Never retry a write automatically. Turning a resource off also requires a new review and separate approval.
