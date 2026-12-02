# types/

The core types the protocol package declares, an AVRO schema each.

| type | |
|---|---|
| `protocol-config.avsc` | `haiccing.basePackageProtocol.protocolConfig`. A protocol's config, as its package's `protocol.js` gives it and the runtime loads it: its `package`, its `description`, its `default` action, its `actions` by name, each an `actionConfig` (nested: `uris`, `target`, `args`, `states`, `command`, `description`). Each field's reader named in its doc. |
| `active-protocols.avsc` | `haiccing.basePackageProtocol.activeProtocols`. The active protocols, `{ protocols: { <name>: protocol-config } }`: the value of the `protocols` layer's one topic (`/protocols`), a named record of one field holding the map. |

Named by its URI in data names, a `doc` on it and on every field. A
record of the topic carrying it is a composition, named by the rule,
not declared: `haiccing/base-package-protocol/active-protocols/record`;
its variant laid by the runtime package in every mrepo
(`avro/variants/protocols`).

## Design

- **The type is the package's whose concern its content is**
  (`base-docs-avro`, "Core types"): a protocol's config is this
  package's, though the runtime loads it and the request module reads
  it.
- **Written with**: `mrepo-base-protocol`, `activate` and `deactivate`,
  by `updateOf` (`mrepo-base-request`'s: `mycelium-topic-folder`'s
  `merged` on the latest read through `exec.xpath`), by code
  made for it, no schema held at runtime. That what it writes is of
  this type is checked at build time, in this package's `types` test,
  by compatibility (`base-docs-avro`, "Build time and runtime apart").
