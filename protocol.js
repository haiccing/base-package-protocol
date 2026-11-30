// base-package-protocol's protocol: protocol, activating and deactivating
// the protocols an mrepo offers to the outside, recorded in its active
// protocols (nothing gates on them for now). Linked into an mrepo, its
// config is loaded by the runtime and its actions run.
// The work is mrepo-base-protocol's; here the mounting.
import { activate, deactivate } from './modules/pear-full-square/mrepo-base-protocol/index.js'

// The protocol protocol's config, the package's: activate and deactivate,
// at the mrepo itself, their argument the protocol's name.
const one = { uris: ['.'], args: ['protocol'] }

export const protocols = {
  protocol: {
    package: 'haiccing/base-package-protocol',
    description: 'The protocols an mrepo offers to the outside: activated and deactivated.',
    actions: {
      activate: { ...one, description: 'A loaded protocol made active: its config recorded in the active protocols, the protocols layer\'s one topic.' },
      deactivate: { ...one, description: 'An active protocol made inactive again: taken out of the active protocols.' }
    }
  }
}

export const actions = {
  protocol: { activate, deactivate }
}
