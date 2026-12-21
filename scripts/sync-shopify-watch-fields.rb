# frozen_string_literal: true

# Run with bin/rails runner in the target Mechanic API checkout. Use the
# editor's launch choices even when local development exposes extra topics.
check = ARGV.delete("--check")
abort "Expected [--check] [mechanic-docs checkout]" if ARGV.size > 1

version = Mechanic::ShopifyEvents::TriggerCatalog::VERSION
topics = Mechanic::ShopifyEvents::LAUNCH_TOPICS.transform_values(&:watch_choices)
catalog = JSON.pretty_generate({ version: version, topics: topics })
reference = File.expand_path("../mechanic-task-writer/references/shopify-watch-fields.md", __dir__)
files = {}
files[reference] = <<~MARKDOWN
  # Shopify field watches

  Check **Add subscription** on the target shop first. If these topics are missing, keep existing subscriptions. Offline validation cannot establish shop access, scopes or delivery.

  Put the subscription directly in the Task. No shared event or `user/...` topic is needed.

  ```text
  shopify/variants/change watch:price,compareAtPrice
  ```

  - Each `/change` line needs at least one path from its topic below. Copy the exact case. For a delay, use `shopify/variants/change+5.minutes watch:price`. One matching line runs once per delivery if **any** listed path changes. Two matching lines can run twice.
  - Choose `options.name` for product option renames or `options.*` for the supported group. Use `inventoryPolicy` on variants and `sku,tracked` on inventory items. Keep inventory level webhooks for stock quantities.
  - Where listed, replace `metafield.namespace.key` with a specific path like `metafield.custom.rating` (namespace 3–255 and key 2–64 letters, digits, underscores or hyphens). For a filtered metaobject update use a Custom Shopify webhook. See [shop events](shop-events.md).
  - Empty lists mean use the topic alone, without `watch:`. Variant creation and deletion on an existing product are separate from a price change.
  - In Liquid and preview events, use the bare topic (e.g. `shopify/variants/change`). Inspect `event.data.changed_fields` for changed paths. A watch does not add values or prior state to the payload. Use `variant.compare_at_price` in Liquid for `compareAtPrice`. Query by ID for other current values. A deleted variant has only identifiers.
  - For a preview, use a matching path in `changed_fields` and put the resource values directly in `data`. For example, use this `event_attributes` object for a variant watch and check `variant.compare_at_price` in the script.

    `{"topic":"shopify/variants/change","data":{"changed_fields":["compareAtPrice"],"compare_at_price":"20.00"}}`

  - Check literal subscriptions offline with `mechanic tasks validate tasks/prices.json --json` if available. Preview Liquid-generated subscriptions in the target editor. Preview can check synthetic field matching and the Task script. It cannot prove Shopify delivery.

  ## Topic and field catalog

  ```json
  #{catalog}
  ```
MARKDOWN

if ARGV.first
  docs = File.join(ARGV.first, "platform/events/shopify-watch-fields.md")
  sections = topics.map do |topic, fields|
    choices = fields.sort.map { |field| "* `#{field}`" }.join("\n")
    choices = "Use this topic without `watch:`." if fields.empty?
    "## `#{topic}`\n\n#{choices}"
  end
  files[docs] = <<~MARKDOWN
    # Shopify watch fields by topic

    Use these names in [Shopify field watches](shopify-field-watches.md) on shops with preview access. This list follows the #{version} Shopify Events catalog used by Mechanic.

    Copy the exact spelling from the topic you want. For example, `shopify/variants/change watch:price,compareAtPrice` runs when either price changes. The fields you choose control when the task runs. [Check the event data](shopify-field-watches.md#read-the-event-in-liquid) before using a value in Liquid.

    Where you see `metafield.namespace.key`, replace the namespace and key with your own, as in `metafield.custom.rating`. A path ending in `.*` covers the supported changes in that group.

    #{sections.join("\n\n")}
  MARKDOWN
end

files.each do |path, contents|
  next if File.exist?(path) && File.read(path) == contents

  abort "Out of sync: #{path}" if check
  File.write(path, contents)
end
