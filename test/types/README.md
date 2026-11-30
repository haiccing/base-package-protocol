# test/types/

The package's core types checked with the engine, and what its protocol writes against them.

The types are in [types/](../../types/): `protocol-config`,
`active-protocols`. No mrepo is built: what the module writes is checked
against the types at build time, by compatibility (`base-docs-avro`,
"Build time and runtime apart").

## What it checks

- **The types**: valid schemas, named by the package, their names their
  URIs, a `doc` on each and on every field, each field's reader named;
  the active protocols a named record of one field, the map.
- **A protocol's config**, as a package gives it: this package's own,
  compatible with `protocol-config`; examples of every field an action
  names (a default action and a command, states, a target), valid.
- **What `activate` and `deactivate` write** (`mrepo-base-protocol`),
  through the package's own actions: the record's value compatible with
  `active-protocols`; the record whole against
  `active-protocols/record`, composed from the runtime package's
  `record` read from its bundle in the sources (skipped without them).
