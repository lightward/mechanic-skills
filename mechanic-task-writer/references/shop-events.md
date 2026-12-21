# Shop events in Task drafts

Choose what produces the event before writing Liquid. In **Add subscription**, pick an existing source only after confirming its topic, behavior and subscribers in the shop. Several webhooks can feed one topic. A Task subscribed once can receive all those deliveries. Never infer the source or an unused topic from its name, a search result or a preview.

For a new source choose **New** in the appropriate group, give it a name and an unused topic like `user/sales/daily_goal` (two parts after `user/`, lowercase letters, digits and underscores). Choose **Add to task**. Saving the Task creates the staged source in Settings. Discarding or previewing creates nothing. If the draft already contains the proposed topic and the editor marks it taken, check existing sources and subscribers first. For a genuinely new source remove the placeholder line from the draft before adding it through the picker.

Each example below is a separate ordinary Task. Substitute the confirmed topic in subscriptions, literal Liquid comparisons and preview topics together. Keep setup steps in the Task's docs. Do not put pending editor state, shop IDs, secret URLs or installation metadata into a Task draft. The Library has a separate installation flow for templates with `shopifyql_events`. Review the existing threshold and deadline before reusing a report there.

Review shared changes with the merchant. Editing a shared source affects other Tasks. Removing a subscription leaves the source in place. Keep permission approval, saving, enabling and testing a live delivery separate. Replace the synthetic recipient before use.

## A daily Shopify Analytics goal

Choose **ShopifyQL events** for a numeric condition on a report. Set `FROM sales SHOW total_sales DURING today`, metric `total_sales`, **Reaches or exceeds** 5000, **Once per period** and **Day**. Expect exactly one row with a numeric metric. Check access to reports (`read_reports`) and the last reading in Settings. With an enabled subscriber, Mechanic normally checks every ten minutes. Analytics can lag and short-lived changes may be missed.

Choose the condition that matches your threshold. For example, use **Reaches or exceeds** for at least 5000, **Rises above** for more than 5000, **Reaches or falls below** for at most 5000, or **Falls below** for less than 5000. For a drop from one period to another, first decide which periods to compare. A fixed threshold on today's sales can match just after midnight when the daily total resets.

- **Once** needs an end time. Set any deadline within the next 30 days. The first successful reading establishes a baseline. One false-to-true crossing ends checks.
- **Every time the condition becomes true** also starts with a baseline. Another crossing needs a nonmatching reading first.
- **Once per period** can fire on the first reading. After a match it pauses until the next shop-local day, Monday or first of the month. The query determines the measurement window. A reset never reverses a Task's actions.

The source evaluates the goal. The Task receives the trigger, not every reading. Values and thresholds are decimal strings. Use `event.data.value | times: 1.0` for arithmetic. The previous value can be nil. A first reading at the target can trigger a daily event. Disabling the last active subscriber pauses checks. The negative case simulates an unrelated payload on the topic. In this daily goal example, a reading below 5000 does not trigger a delivery.

```json
{
  "name": "Notify the team of a daily sales goal",
  "docs": "Choose or create the daily ShopifyQL event for total_sales today reaching 5000. Check read_reports and replace the example recipient before enabling.",
  "subscriptions": [
    "user/sales/daily_goal"
  ],
  "subscriptions_template": "user/sales/daily_goal",
  "options": {},
  "script": "{% if event.data.metric == 'total_sales' and event.data.value != blank %}\n  {% action \"email\" %}\n    {\"to\":\"team@example.com\",\"subject\":\"Daily sales goal\",\"body\":\"The daily sales goal was reached.\"}\n  {% endaction %}\n{% endif %}",
  "preview_event_definitions": [
    {
      "description": "First reading exactly at the daily goal",
      "event_attributes": {
        "topic": "user/sales/daily_goal",
        "data": {
          "name": "Daily sales goal",
          "metric": "total_sales",
          "operator": "gte",
          "threshold": "5000",
          "previous_value": null,
          "value": "5000",
          "checked_at": "2026-12-01T14:00:00Z"
        }
      },
      "expected_actions": {
        "email": {
          "count": 1,
          "fields": {
            "to": "team@example.com",
            "subject": "Daily sales goal"
          }
        }
      }
    },
    {
      "description": "Ignore unrelated data without a sales metric",
      "event_attributes": {
        "topic": "user/sales/daily_goal",
        "data": {
          "status": "ready"
        }
      },
      "expected_actions": {}
    }
  ]
}
```

## A shipment from an external sender

Choose **Mechanic webhooks** for a system that posts to a URL. For a JSON body, **Automatic** exposes its keys directly in `event.data`. **Full request** puts them under `event.data.body`. This example requires Full request. Get the URL privately from Settings after saving. Treat it as a credential and the sender's data as untrusted. Check authenticity separately before sensitive work.

```json
{
  "name": "Notify the team when a shipment is ready",
  "docs": "Select or create a Mechanic webhook in Full request mode. The sender posts JSON with a status. Replace the example recipient before enabling.",
  "subscriptions": [
    "user/supplier/shipment"
  ],
  "subscriptions_template": "user/supplier/shipment",
  "options": {},
  "script": "{% if event.data.body.status == 'ready' %}\n  {% action \"email\" %}\n    {\"to\":\"team@example.com\",\"subject\":\"Shipment ready\",\"body\":\"Check the supplier portal.\"}\n  {% endaction %}\n{% endif %}",
  "preview_event_definitions": [
    {
      "description": "Ready shipment",
      "event_attributes": {
        "topic": "user/supplier/shipment",
        "data": {
          "body": {
            "status": "ready"
          }
        }
      },
      "expected_actions": {
        "email": {
          "count": 1,
          "fields": {
            "to": "team@example.com",
            "subject": "Shipment ready"
          }
        }
      }
    },
    {
      "description": "Pending shipment",
      "event_attributes": {
        "topic": "user/supplier/shipment",
        "data": {
          "body": {
            "status": "pending"
          }
        }
      },
      "expected_actions": {}
    }
  ]
}
```

## A filtered Shopify update

Use a native subscription like `shopify/products/update` for ordinary Shopify deliveries. Choose **Custom Shopify webhooks** when Shopify should filter or trim the payload before delivery. Select the Shopify topic, use filter `status:active` and include fields `id, status`. Include the fields needed by the filter and the Task. Check for existing overlapping routes. Subscribe to the chosen `user/...` topic. Adding the native topic too can duplicate processing.

On a live custom delivery, `event.shopify_topic` identifies the Shopify topic. Use the selected fields directly in `event.data` without a product wrapper. Never assume a trimmed delivery has a title or GraphQL ID. The synthetic cases exercise a defensive missing-field check. Neither case runs the Shopify filter.

```json
{
  "name": "Review active product updates",
  "docs": "Select or create a custom Shopify webhook on shopify/products/update with status:active and fields id, status. Replace the example recipient before enabling.",
  "subscriptions": [
    "user/catalog/active"
  ],
  "subscriptions_template": "user/catalog/active",
  "options": {},
  "script": "{% if event.data.status == 'active' and event.data.id != blank %}\n  {% action \"email\" %}\n    {\"to\":\"team@example.com\",\"subject\":\"Active product update\",\"body\":\"Review the updated product.\"}\n  {% endaction %}\n{% endif %}",
  "preview_event_definitions": [
    {
      "description": "Active product with ID",
      "event_attributes": {
        "topic": "user/catalog/active",
        "data": {
          "id": 42,
          "status": "active"
        }
      },
      "expected_actions": {
        "email": {
          "count": 1,
          "fields": {
            "to": "team@example.com",
            "subject": "Active product update"
          }
        }
      }
    },
    {
      "description": "Ignore incomplete data without an ID",
      "event_attributes": {
        "topic": "user/catalog/active",
        "data": {
          "status": "active"
        }
      },
      "expected_actions": {}
    }
  ]
}
```

These previews check proposed actions only. They cannot establish source creation, report access, trigger timing, Shopify delivery, sender authenticity or email delivery.
