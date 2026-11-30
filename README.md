# base-package-protocol

The protocol protocol: it activates and deactivates the protocols an mrepo offers to the outside.

Every protocol of the packages an mrepo links is loaded when its runtime
starts. Nothing is active by default. `protocol/activate` records one in
the active protocols, `protocol/deactivate` takes it out again. They are
run from the hooks of the mrepo's status transitions, laid by the
package that defines the mrepo. Nothing gates on activation for now:
every protocol loaded can be requested (`base-docs-package`,
`mrepo/protocols`, "Gate").

## Links

- [activate](modules/pear-full-square/mrepo-base-protocol/external/activate/)
- [deactivate](modules/pear-full-square/mrepo-base-protocol/external/deactivate/)
- [types](types/)
- [test](test/)
- [test-reports](test-reports/)
- [modules](modules/)

## Hooks

The protocols are opened and closed by the hooks' lines, a file a
transition in a package (`mrepo/runtime/hooks/<transition>.haicc`), one
record in an mrepo (the hooks topic, `/runtime/hooks`):

```
boot.haicc     protocol/activate . info
start.haicc    protocol/activate . boot
stop.haicc     protocol/deactivate . boot
```

- `boot`: what the mrepo always offers, run by the runtime as it starts.
- `start` and `stop`: what sits behind the service's door, run by the
  service.

## Active protocols

The active set is the `protocols` layer's one topic (`/protocols`):
its value an `active-protocols`, the document of the active protocols
by name, each its config as the runtime loaded it, a `protocol-config`
(this package's types, `types/`); a record a change, by the update
helper. The `protocol` protocol itself is activated by the runtime as
it starts, its own request. Read by what asks whether one is active
(`haicc/goto`'s dispatch).

## Config

The `protocol` protocol's, in `protocol.js`; no state.

| action | offered at | arguments |
|---|---|---|
| `activate` | `.`, the mrepo itself | the protocol's name |
| `deactivate` | `.`, the mrepo itself | the protocol's name |

## Package

- `protocol.js`: the `protocol` protocol, its config and its actions,
  from `mrepo-base-protocol`.
- `main.js`: the dispatcher, the bundle's main, generated.
- `types/`: `protocol-config` and `active-protocols`, checked in its
  `types` test.
- No structure of its own: the `protocols` layer is the runtime
  package's, its variant laid by it (`avro/variants/protocols`).
