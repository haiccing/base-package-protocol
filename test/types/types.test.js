// The package's core types, as it declares them (types/<name>.avsc),
// checked with the engine: each a valid schema, named by its package,
// documented throughout, each field's reader named; its own config and
// examples of every field an action names, each a protocol-config; what activate and deactivate write, each compatible
// with active-protocols, and the record whole against
// active-protocols/record, composed from the runtime package's record
// (read from its bundle in the sources; skipped without them). No mrepo
// is built (base-docs-avro, "Build time and runtime apart").
import test from '../../modules/node_modules/brittle/index.js'
import process from '../../modules/node_modules/bare-process/index.js'
import { readFileSync, existsSync } from '../../modules/node_modules/bare-fs/index.js'
import { join, dirname, resolve } from '../../modules/node_modules/bare-path/index.js'
import { fileURLToPath } from '../../modules/node_modules/bare-url/index.js'
import Bundle from '../../modules/node_modules/bare-bundle/index.js'
import { typeOf, valid, compatible, uriOf, partsOf } from '../../modules/pear-full-square/mycelium-avro/index.js'
import { latest } from '../../modules/pear-full-square/mycelium-topic-folder/index.js'
import { ACTIVE } from '../../modules/pear-full-square/mrepo-base-protocol/index.js'
import * as mounted from '../../protocol.js'

const pkg = join(dirname(fileURLToPath(import.meta.url)), '..', '..')
const json = (...p) => JSON.parse(readFileSync(join(pkg, ...p), 'utf8'))
const CONFIG = json('types', 'protocol-config.avsc')
const ACTIVE_PROTOCOLS = json('types', 'active-protocols.avsc')
const named = {}
const config = typeOf(CONFIG, named)
const active = typeOf(ACTIVE_PROTOCOLS, named)
const SOURCES = resolve(process.env.SOURCES || join(pkg, '..', '..', 'sources'))
const RUNTIME = join(SOURCES, 'haiccing', 'base-package-runtime.bundle')
const have = existsSync(RUNTIME)
// a doc on a type and on every field, all the way down
const documented = s => {
  if (Array.isArray(s)) return s.every(documented)
  if (!s || typeof s !== 'object') return true
  if (s.type === 'array') return documented(s.items)
  if (s.type === 'map') return documented(s.values)
  if (s.type !== 'record') return true
  return Boolean(s.doc) && s.fields.every(f => Boolean(f.doc) && documented(f.type))
}
// An execution as activate sees it: the protocols its runtime loaded, the
// protocols layer's records by URI.
function execution (protocols) {
  const files = {}
  return {
    files,
    runtime: { protocols },
    // a URI read logically, as exec.xpath answers (its XPathRequest): a
    // topic's records from the latest back, each its contents on content()
    xpath: async uri => {
      const topic = `/${uri.slice(0, -2)}`
      const names = Object.keys(files).filter(p => p.startsWith(`${topic}/`) && /^\d{13}\.json$/.test(p.slice(topic.length + 1))).sort().reverse()
      return { metadata: () => ({ logical: { mode: 'logical' } }), take: async n => names.slice(0, n).map(p => ({ at: p, kind: 'file', content: async () => JSON.parse(files[p].toString()) })) }
    },
    select: async u => Object.keys(files).filter(p => p.startsWith(u.slice(0, -1))).map(p => [p, {}]),
    read: async uri => { if (!(uri in files)) throw new Error(`nothing at ${uri}`); return files[uri] },
    log: () => {},
    put: (uri, bytes) => { files[uri] = Buffer.from(bytes) }
  }
}

test('its types: valid schemas, named by the package, documented throughout, each field\'s reader named', (t) => {
  t.alike([config.name, active.name], ['haiccing.basePackageProtocol.protocolConfig', 'haiccing.basePackageProtocol.activeProtocols'], 'named by its organisation, its package, its name')
  t.alike([uriOf(CONFIG.name), uriOf(ACTIVE_PROTOCOLS.name)], ['haiccing/base-package-protocol/protocol-config', 'haiccing/base-package-protocol/active-protocols'], 'its name its URI')
  t.ok(documented(CONFIG) && documented(ACTIVE_PROTOCOLS), 'a doc on each and on every field, all the way down')
  const action = CONFIG.fields.find(f => f.name === 'actions').type.values
  t.ok([...CONFIG.fields, ...action.fields].every(f => /Read by /.test(f.doc)), 'each field\'s reader named (or none yet)')
  t.alike(ACTIVE_PROTOCOLS.fields.map(f => f.name), ['protocols'], 'the active protocols: a named record of one field, the map')
})

test('a protocol\'s config, as a package gives it: its own, and examples of every field an action names; each a protocol-config', (t) => {
  t.alike(compatible(config, mounted.protocols.protocol), { valid: true }, 'its own, protocol')
  // as the working set's packages give theirs: a default action and a command (haicc), states (service), a target (boot)
  const haicc = { package: 'haiccing/base-package-haicc', description: 'A command executed at the positions a URI selects.', default: 'goto', actions: { goto: { uris: ['**'], args: ['command'], command: true, description: 'Go there.' } } }
  const service = { package: 'haiccing/base-package-service', description: 'The service.', actions: { start: { uris: ['.'], states: ['initialised', 'started'], description: 'Started.' } } }
  const boot = { package: 'haiccing/base-package-boot', description: 'Deploy.', actions: { deploy: { uris: ['<name>', '**'], target: true, args: ['package'], description: 'Deployed.' } } }
  for (const [name, cfg] of [['haicc', haicc], ['service', service], ['boot', boot]]) t.alike(valid(config, cfg), { valid: true }, `${name}: a protocol-config`)
  t.absent(valid(config, { ...boot, actions: { deploy: { ...boot.actions.deploy, uris: '**' } } }).valid, 'uris not a list: not one')
})

test('what activate and deactivate write: the record\'s value an active-protocols; the record whole against active-protocols/record', async (t) => {
  const exec = execution({ protocol: mounted.protocols.protocol })
  await mounted.actions.protocol.activate(exec, { uri: ['.'], args: ['protocol'] })
  const rec = await latest(exec, ACTIVE)
  t.alike([rec.topic, rec.headers.valueType], ['/protocols', uriOf(ACTIVE_PROTOCOLS.name)], 'its topic, its value\'s type this one by URI')
  t.alike(compatible(active, rec.value), { valid: true }, 'its value: compatible with active-protocols')
  await mounted.actions.protocol.deactivate(exec, { uri: ['.'], args: ['protocol'] })
  t.alike(compatible(active, (await latest(exec, ACTIVE)).value), { valid: true }, 'out again: an empty document, compatible')
  if (!have) return
  const b = Bundle.from(readFileSync(RUNTIME))
  const of = name => JSON.parse(b.read(`/types/${name}.avsc`).toString())
  const all = { ...named }
  typeOf(of('json'), all)
  const RECORD = of('record')
  const whole = typeOf({ ...RECORD, name: `${ACTIVE_PROTOCOLS.name}.${partsOf(RECORD.name).type}`, fields: [...RECORD.fields, { name: 'value', type: ['null', ACTIVE_PROTOCOLS.name], default: null, doc: 'its value' }] }, all)
  t.alike(compatible(whole, rec), { valid: true }, 'the record whole: compatible with active-protocols/record')
})
