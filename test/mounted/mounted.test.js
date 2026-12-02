// The package's protocol as it is mounted: its protocol.js, what a runtime
// loads through the dispatcher's /protocol entry (imported here directly:
// this test is itself run by the dispatcher), its config value by value,
// each action run on a minimal execution, in memory: what it reads and
// writes. No mrepo is built. Every action the config names must be run
// here: the last test fails when one was left out.
import test from '../../modules/node_modules/brittle/index.js'
import * as mounted from '../../protocol.js'

// An execution as an action sees it: the protocols its runtime loaded, the
// files it reads by URI (a topic's records selected), its writes kept in
// order.
function execution (protocols = {}, files = {}) {
  const writes = []
  const exec = {
    runtime: { protocols },
    // a URI read logically, as exec.xpath answers (its XPathRequest): a
    // topic's records from the latest back, each its contents on content()
    xpath: async uri => {
      const topic = `/${uri.slice(0, -2)}`
      const names = Object.keys(files).filter(p => p.startsWith(`${topic}/`) && /^\d{13}\.json$/.test(p.slice(topic.length + 1))).sort().reverse()
      return { metadata: () => ({ logical: { mode: 'logical' } }), take: async n => names.slice(0, n).map(p => ({ at: p, kind: 'file', content: async () => JSON.parse(files[p].toString()) })) }
    },
    select: async u => Object.keys(files).filter(p => p.startsWith(u.slice(0, -1)) && !p.slice(u.length - 1).includes('/')).map(p => [p, {}]),
    read: async uri => { if (!(uri in files)) throw new Error(`nothing at ${uri}`); return files[uri] },
    // the rest of an execution context, standing in: a file that may not
    // be there, the log (kept: entries, a line each), a step run as it is
    find: async function (p) { try { return await this.read(p) } catch { return null } },
    log: function (level, event, line) { if (typeof line !== 'string') throw new Error('not a log entry: a line'); (this.entries ??= []).push({ level, event, line }) },
    step: async function (event, line, fn, level = 'verbose') { const r = await fn(); (this.entries ??= []).push({ level, event, line: typeof line === 'function' ? line(r) : line }); return r },
    put: (uri, bytes) => { writes.push(['put', uri, JSON.parse(bytes.toString())]); files[uri] = Buffer.from(bytes) },
    remove: uri => { writes.push(['remove', uri]); delete files[uri] }
  }
  return { exec, writes, files }
}
const INFO = { package: 'org/info', description: 'Info.', actions: { get: { uris: ['**'] } } }
const ran = new Set()
// an action that wrote into the execution's log as it ran: every one must
const logged = new Set()
const act = async (name, exec, form) => {
  ran.add(name)
  const before = exec.entries?.length ?? 0
  // (one refused has logged too, before it threw)
  try { return await mounted.actions.protocol[name](exec, form) } finally { if ((exec.entries?.length ?? 0) > before) logged.add(name) }
}

test('loaded as a runtime loads it: one protocol, protocol, its config and its actions', (t) => {
  t.alike(Object.keys(mounted.protocols), ['protocol'], 'the package provides the protocol protocol, and no other')
  t.alike(Object.keys(mounted.actions), ['protocol'])
  t.alike(Object.keys(mounted.actions.protocol).sort(), Object.keys(mounted.protocols.protocol.actions).sort(), 'a function for every action configured, and no other')
})

test('its config, value by value', (t) => {
  const cfg = mounted.protocols.protocol
  t.is(cfg.package, 'haiccing/base-package-protocol', 'the package that brings it')
  t.ok(cfg.description, 'its description')
  t.alike(Object.keys(cfg).sort(), ['actions', 'description', 'package'], 'nothing else: no default action, not behind a state')
  t.alike(Object.keys(cfg.actions).sort(), ['activate', 'deactivate'])
  for (const [name, a] of Object.entries(cfg.actions)) {
    t.alike(a.uris, ['.'], `${name}: at the mrepo itself, nowhere else`)
    t.alike(a.args, ['protocol'], `${name}: one argument, required: the protocol's name`)
    t.ok(a.description, `${name}: its description`)
    t.alike(Object.keys(a).sort(), ['args', 'description', 'uris'], `${name}: nothing else: no target, no states`)
  }
})

// the active protocols' document, each write's
const documentOf = w => (w[0] === 'put' && /^\/protocols\/\d{13}\.json$/.test(w[1]) ? w[2].value.protocols : null)

test('activate: the loaded protocol\'s config recorded in the active protocols, a record', async (t) => {
  const { exec, writes } = execution({ info: INFO, boot: {} })
  t.alike(await act('activate', exec, { uri: ['.'], args: ['info'] }), 'Activated info: recorded in the active protocols.', 'what it says it did')
  t.alike([writes.length, documentOf(writes[0]), writes[0][2].headers.valueType], [1, { info: INFO }, 'haiccing/base-package-protocol/active-protocols'], 'one write: a record of the protocols layer\'s topic, the document by name, its config as the runtime loaded it')
  t.alike(await act('activate', exec, { uri: ['.'], args: ['info'] }), 'Activated info: recorded in the active protocols.', 'active already: the same answer')
  t.alike([writes.length, documentOf(writes[1])], [2, { info: INFO }], 'a record again, the same document')
  await t.exception(act('activate', exec, { uri: ['.'], args: ['rest'] }), /no protocol: rest \(boot, info\)/, 'a protocol that is not loaded: refused, those that are named')
  await t.exception(act('activate', exec, { uri: ['.'] }), /missing argument: protocol/, 'no name: said')
  t.is(writes.length, 2, 'a refusal writes nothing')
})

test('deactivate: out of the active protocols, a record', async (t) => {
  const { exec, writes } = execution({ info: INFO, boot: {} })
  await act('activate', exec, { uri: ['.'], args: ['info'] })
  await act('activate', exec, { uri: ['.'], args: ['boot'] })
  t.alike(await act('deactivate', exec, { uri: ['.'], args: ['info'] }), 'Deactivated info: out of the active protocols.', 'what it says it did')
  t.alike([writes.length, documentOf(writes[2])], [3, { boot: {} }], 'one write: the document without it')
  await t.exception(act('deactivate', exec, { uri: ['.'], args: ['info'] }), /not active: info/, 'not active: refused')
  await t.exception(act('deactivate', exec, { uri: ['.'] }), /missing argument: protocol/, 'no name: said')
  t.is(writes.length, 3, 'a refusal writes nothing')
})

test('activate, then deactivate: none active', async (t) => {
  const { exec, writes } = execution({ info: INFO })
  await act('activate', exec, { uri: ['.'], args: ['info'] })
  await act('deactivate', exec, { uri: ['.'], args: ['info'] })
  t.alike(documentOf(writes.at(-1)), {}, 'the latest: an empty document')
})

test('every action the config names was run here', (t) => {
  t.alike([...ran].sort(), Object.keys(mounted.protocols.protocol.actions).sort(), 'none left out: an action added without its test fails this')
  t.alike([...logged].sort(), Object.keys(mounted.protocols.protocol.actions).sort(), 'and each wrote into the request\'s log as it ran: an action that logs nothing fails this')
})
