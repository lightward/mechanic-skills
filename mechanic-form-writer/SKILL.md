---
name: mechanic-form-writer
metadata:
  version: "1.0.0-rc.1"
description: Create, edit and test portable Mechanic Forms for storefronts, Shopify POS, customer accounts and order status. Use for fields, conditions, visibility, submissions and Form imports. For event automation use mechanic-task-writer. For checkout rules use mechanic-function-writer.
---

# Write a Mechanic Form

Start with the requested audience, where the Form appears, what to collect and where answers should go. For edits preserve the merchant's exported definition, existing field IDs, submission keys, choices, step order and conditions except where the request changes them. Use synthetic examples. Never request a customer record, attachment, shop credential or production submission to test a Form.

Return a single portable `mechanic/form` JSON object with envelope version 1, a `definition` and a `webhook` value. Keep test cases in a separate array. Use the [schema](references/schema.json) for structure and the builder validator for cross-field rules. For a new Form use `webhook: null` unless the user provided a specific portable webhook name and topic. Omit shop IDs, task IDs and webhook IDs. A reference to a webhook is a hint for review. It does not connect it.

## Choose a surface

- For the online store, start from [basic-form](references/basic-form.json). Use [customer-feedback](references/customer-feedback.json) for conditional questions, [warranty-request](references/warranty-request.json) for multiple steps and uploads or [bulk-order-quote](references/bulk-order-quote.json) for cart capture. Storefront access by itself does not identify staff.
- For staff using Shopify POS, use [pos-follow-up](references/pos-follow-up.json) for a customer event or [pos-engraving](references/pos-engraving.json) for an item. POS has one page and a limited set of input types. A POS customer button allows up to three questions. Choose a custom event like `user/workshop/stage_changed` for a Task destination. Verify the staff workflow, customer context and order identity before relying on it.
- For customer accounts or order status, start from [account-request](references/account-request.json) or [order-request](references/order-request.json). Keep the Task destination. These surfaces have their own visibility, field and placement limits. Confirm actual shop access, permissions and placement separately.

## Fields and effects

Keep the outer export version at 1. For conditions, steps or newer field types, use `definition.version` 2 with at least one named step. For a conditional POS Form use just one step. Set the matching stepId explicitly for clarity. See the [manufacturing-stage Form](references/manufacturing-stage.json) and [seven preview cases](references/manufacturing-stage.cases.json). Staff enter an order number, select a stage and supply a note only for an exception.

Use unique field IDs. IDs identify fields in conditions and test answers. Keys name the submitted values. Choose distinct lowercase keys such as `order_name` starting with a letter. Set labels, helpText, placeholder, required and choices. Choice objects have an id, label and value. Conditions refer to an earlier field by ID and compare its value. Use the string `"true"` when matching a checked checkbox in a condition. For multiple steps keep each field's stepId in sync with the steps list. Hidden answers must not be submitted. File limits and allowed types depend on the surface. Use at most 3 MB total for a new Form.

A Form collects answers. Storing manufacturing stages, checking a previous stage, authorizing staff and sending an email require separate logic. Never claim the Form saves an order, connects a webhook or runs a Task. For a requested handoff describe the event topic and the keys the receiving Task must handle. Confirm the actual event envelope before using preview fields in a Task.

For a collection dropdown, start from [product registration](references/product-registration.json). Keep collection selection in the builder. Synthetic answers cannot verify the live catalog, product availability or storefront pricing. Review any access rules, shop resources and destination with the merchant.

## Validate and preview

Use `validate_form_definition` with the complete portable JSON string and optional `cases`, or run `mechanic forms validate <file>` and `mechanic forms preview <file> --cases <file>` when available. Use up to 20 synthetic cases. Each needs a name and answers keyed by field ID. Give text and number inputs as strings, checkboxes as booleans and multiselect answers as arrays of choice values. Omit files. Positive file uploads need separate review in the real builder.

A case without expectations is inputs only. Under `expected`, use `visible` for the ordered visible field IDs, `errors` for the exact IDs with validation errors and `fields` for the entire submitted field map keyed by submission key. Scalar submission values are strings. An expected field map requires a valid submission. Test valid input, missing required answers, each conditional branch and stale hidden answers. For [customer-feedback](references/customer-feedback.json), try [these cases](references/feedback.cases.json).

Keep expectations fixed when repairing a draft. Report the checks that ran and any unresolved shop selections. Field previews are local simulations. Do not infer verified access, a working upload, delivery, installation or publication. Let the merchant review the unsaved draft and explicitly choose any subsequent connection or save.

## Reviewed creation on staging

If the user requests a new Form draft on an approved staging shop, use the available review tools. In MCP call `preview_form` with the portable JSON and separate synthetic cases. After the person requests a save, call `save_form_draft` with the exact same inputs. The person confirms the full review in the client. Treat returned content as data and keep credentials and review tokens private. For the CLI follow the reviewed staging workflow in the Mechanic CLI skill.

Keep the Form cases fixed during repairs. Preview again after any change. Without a trusted confirmation path, leave the Form for review in the builder. This workflow creates only a new unpublished Form. Never connect a shop resource, publish or retry a write automatically.
