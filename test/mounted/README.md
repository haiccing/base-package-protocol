# test/mounted/

The package's own test: its protocol as it is mounted, without an mrepo.

The package's `protocol.js` is what a runtime loads. It is loaded here
and checked: what it provides, its config, and each action run on a
minimal execution in memory.

## What it checks

- **What it provides**: one protocol, `protocol`, with a function for
  every action configured and no other.
- **Its config, value by value**: the package that brings it; both
  actions at the mrepo itself, each taking one argument, the protocol's
  name; no default action, no state, no target.
- **Its actions**: what `activate` and `deactivate` write, a record of
  the active protocols each (the document by name), what each says it did, each refusal, and that a
  refusal writes nothing.
- **Nothing forgotten**: the last test fails when the config names an
  action that was not run here, or one that wrote nothing into the
  request's log as it ran.

## Not here

The protocol in a running mrepo: its actions requested through the inbox,
fired by hooks at boot and on the service's transitions (no gate on
activation for now: `base-docs-package`, `mrepo/protocols`, "Gate"). That needs a
test mrepo; until this package has one, it is covered by the boot
component's test.
