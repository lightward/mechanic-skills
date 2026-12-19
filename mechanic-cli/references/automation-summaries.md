# Inspect one saved automation

For [CLI](https://learn.mechanic.dev/resources/mechanic-cli) 0.3.0+ or [MCP](https://learn.mechanic.dev/resources/mcp) 0.2.0+, the shop owner must first opt in under Settings → General → Ask Mechanic. Access starts off. After reinstall, check again. Owners can revoke access. Revocation blocks future lookups and cannot remove results already shared with another client.

Use a dedicated process with `MECHANIC_AI_ACCESS=production`, `MECHANIC_SHOP_DOMAIN` set to the exact myshopify.com domain and `MECHANIC_API_TOKEN_FILE` pointing to an absolute private owner-only file outside the project. Do not combine staging or endpoint overrides. Never paste credentials or forward raw token contents. Stop on a mismatch or denial. Unset the opt-in and restart to remove the tools.

In a local fish terminal after approved setup, check the setting and run only the requested lookup with the exact saved name.

```fish
mechanic ai access --json
mechanic ai access --kind task --name 'Example reminder' --json
mechanic ai access --kind form --name 'Repair request' --json
mechanic ai access --kind function --name 'Weekend discount' --json
```

In MCP, call `get_automation_access` with `{}` then `inspect_shop_automation` with e.g. `{"kind":"form","name":"Repair request"}`. Avoid guessing names. These tools cannot grant access or change the shop. They exclude code, values, submissions, events and runs. The underlying API token can have broader permissions.

Local writing guides and synthetic Form and Function checks need no shop. Task previews use the Mechanic API. Reviewed saves require an eligible staging shop, `MECHANIC_TASK_AUTHORING=staging` and separate confirmation. Activation or reversal also requires `MECHANIC_ACTIVATION=staging`, an enabled shop and a new confirmation. Function activation needs publication access. Never carry a review between shops or clients.
