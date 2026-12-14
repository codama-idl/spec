# Migration guides

## From 1.x to 2.0

Codama spec v2 is a new major version of the IDL standard. It keeps identifiers in their original casing, flattens nested type wrappers, gives instructions a proper `data` type and much more, all detailed below. The good news is that your existing v1 IDLs don't need rewriting by hand: [`@codama/upgrade`](https://github.com/codama-idl/codama/tree/main/packages/upgrade) converts them to v2 for you. You can upgrade an IDL once with the `codama upgrade` command, or on the fly by adding `@codama/upgrade` as a `before` visitor of your Codama configuration:

```json
{
    "idl": "program/idl.json",
    "before": ["@codama/upgrade"]
}
```

Either way, your IDL ends up declaring a 2.x `version` on its `rootNode`. Codama tooling checks this version and rejects IDLs whose major doesn't match its own, which is why the upgrade step matters. Note that `codama run` won't upgrade your IDL by itself, so pick one of the two options above. In scripts, call `upgrade` or `upgradeFromJson` from `@codama/upgrade` before using the IDL.

### Where to start

Every Codama library ships a new major version for spec v2, each with its own guide for the changes in your code. Which ones you need depends on how you use Codama:

- **You generate clients with the Codama CLI:** start with the quick migration of the [codama guide](https://github.com/codama-idl/codama/blob/main/MIGRATION.md#from-1x-to-20), then read the guide of each renderer you use.
- **You derive IDLs from Rust code with the Codama macros:** read the [codama-rs guide](https://github.com/codama-idl/codama-rs/blob/main/MIGRATION.md#from-1x-to-20).
- **You write, generate or read IDLs yourself:** the rest of this page is for you, as it goes through every change to the IDL itself.

Here is the full list of guides:

| Repository                                                                                | Major     | Guide                                                                                             |
| ----------------------------------------------------------------------------------------- | --------- | ------------------------------------------------------------------------------------------------- |
| [codama](https://github.com/codama-idl/codama) (npm `codama`, `@codama/*`)                | 1.x → 2.0 | [MIGRATION.md](https://github.com/codama-idl/codama/blob/main/MIGRATION.md#from-1x-to-20)         |
| [codama-rs](https://github.com/codama-idl/codama-rs) (crates `codama`, `codama-*`)        | 1.x → 2.0 | [MIGRATION.md](https://github.com/codama-idl/codama-rs/blob/main/MIGRATION.md#from-1x-to-20)      |
| [renderers-js](https://github.com/codama-idl/renderers-js) (`@codama/renderers-js`)       | 2.x → 3.0 | [MIGRATION.md](https://github.com/codama-idl/renderers-js/blob/main/MIGRATION.md#from-2x-to-30)   |
| [renderers-rust](https://github.com/codama-idl/renderers-rust) (`@codama/renderers-rust`) | 3.x → 4.0 | [MIGRATION.md](https://github.com/codama-idl/renderers-rust/blob/main/MIGRATION.md#from-3x-to-40) |
| [renderers-go](https://github.com/codama-idl/renderers-go) (`@codama/renderers-go`)       | 2.x → 3.0 | [MIGRATION.md](https://github.com/codama-idl/renderers-go/blob/main/MIGRATION.md#from-2x-to-30)   |
| [renderers-demo](https://github.com/codama-idl/renderers-demo) (`@codama/renderers-demo`) | 1.x → 2.0 | [MIGRATION.md](https://github.com/codama-idl/renderers-demo/blob/main/MIGRATION.md#from-1x-to-20) |

### Breaking changes

Let's start with the changes that affect existing IDLs. `@codama/upgrade` converts these for you, but knowing what moved helps when reading or writing v2 IDLs.

#### `name` becomes `identifier`

Every `name` attribute becomes `identifier`, except on `pluginNode` where it becomes `namespace`, a dot-separated chain of identifiers such as `i18n.es`. In other words, no v2 node has a `name` attribute anymore.

```jsonc
// 1.x
{ "kind": "instructionNode", "name": "transferTokens" }
{ "kind": "pluginNode", "name": "anchor" }

// 2.0
{ "kind": "instructionNode", "identifier": "transferTokens" }
{ "kind": "pluginNode", "namespace": "anchor" }
```

Identifiers also no longer have to be camelCase. Any `[A-Za-z_][A-Za-z0-9_]*` string is valid, so `transfer_tokens` and `TransferTokens` are fine too, and renderers convert them to the conventions of their language. Identifiers sharing a scope must not have the same camelCase form, so `fooBar` and `foo_bar`, or `getURL` and `get_url`, cannot coexist. Rest assured, every v1 name is a valid v2 identifier.

#### Wrapper type nodes become `transforms`

The seven wrapper type nodes are replaced by transform nodes, listed in a flat `transforms` array that every type node, links included, may carry. Transforms apply in order, the first being the innermost. A nice side effect is that the `kind` of a type no longer changes when you modify it.

| 1.x                    | 2.0                         |
| ---------------------- | --------------------------- |
| `fixedSizeTypeNode`    | `fixedSizeTransformNode`    |
| `sizePrefixTypeNode`   | `sizePrefixTransformNode`   |
| `preOffsetTypeNode`    | `preOffsetTransformNode`    |
| `postOffsetTypeNode`   | `postOffsetTransformNode`   |
| `sentinelTypeNode`     | `sentinelTransformNode`     |
| `hiddenPrefixTypeNode` | `hiddenPrefixTransformNode` |
| `hiddenSuffixTypeNode` | `hiddenSuffixTransformNode` |

```jsonc
// 1.x
{
    "kind": "fixedSizeTypeNode",
    "size": 36,
    "type": {
        "kind": "sizePrefixTypeNode",
        "type": { "kind": "stringTypeNode", "encoding": "utf8" },
        "prefix": { "kind": "numberTypeNode", "format": "u32", "endian": "le" }
    }
}

// 2.0
{
    "kind": "stringTypeNode",
    "encoding": "utf8",
    "transforms": [
        { "kind": "sizePrefixTransformNode", "prefix": { "kind": "integerTypeNode", "format": "u32" } },
        { "kind": "fixedSizeTransformNode", "size": 36 }
    ]
}
```

#### Numbers split into integers and floats

`numberTypeNode` splits into `integerTypeNode` (`format`: `u8` to `u128`, `i8` to `i128`, `shortU16`) and `floatTypeNode` (`format`: `f32`, `f64`). Their `endian` is now optional and defaults to `le`, and both accept an optional `unit` naming the quantity they denote. Note that positions that only make sense as integers, such as size and count prefixes, now require an `integerTypeNode`.

```jsonc
// 1.x
{ "kind": "numberTypeNode", "format": "u64", "endian": "le" }
{ "kind": "numberTypeNode", "format": "f64", "endian": "be" }

// 2.0
{ "kind": "integerTypeNode", "format": "u64" }
{ "kind": "floatTypeNode", "format": "f64", "endian": "be" }
```

Values follow the same split: `numberValueNode` becomes `integerValueNode` or `floatValueNode`, whose `value` is a string so that 64- and 128-bit values survive JSON parsing. Each number has exactly one spelling: integers match `0|-?[1-9][0-9]*` and floats use plain decimal notation without exponents or trailing zeros, plus `NaN`, `Infinity` and `-Infinity`. The `injectableNumberValueNode` union becomes `injectableIntegerValueNode`.

```jsonc
// 1.x
{ "kind": "numberValueNode", "number": 42 }
{ "kind": "numberValueNode", "number": 1.5e3 }

// 2.0
{ "kind": "integerValueNode", "value": "42" }
{ "kind": "floatValueNode", "value": "1500" }
```

#### Amounts, dates and durations are types

`amountTypeNode` and `solAmountTypeNode` are replaced by `fixedPointTypeNode`, a quantity worth `raw / base^scale`, with a non-zero `scale`, an optional `base` of `2` or `10` (default `10`) and an optional `unit`. An unscaled quantity is an `integerTypeNode` with a `unit`.

| 1.x                                 | 2.0                                                    |
| ----------------------------------- | ------------------------------------------------------ |
| `amountTypeNode` with `decimals: 6` | `fixedPointTypeNode` with `scale: 6`                   |
| `solAmountTypeNode`                 | `fixedPointTypeNode` with `scale: 9` and `unit: "SOL"` |
| `amountTypeNode` with `decimals: 0` | `integerTypeNode` with a `unit`                        |

```jsonc
// 1.x
{
    "kind": "amountTypeNode",
    "decimals": 6,
    "unit": "USDC",
    "number": { "kind": "numberTypeNode", "format": "u64", "endian": "le" }
}

// 2.0
{
    "kind": "fixedPointTypeNode",
    "scale": 6,
    "unit": "USDC",
    "number": { "kind": "integerTypeNode", "format": "u64" }
}
```

Dates and durations get a similar treatment. `dateTimeNumberDisplayNode` and `durationNumberDisplayNode` move from the display layer to the type layer, since their `ticksPerSecond` changes what a value means. `dateTimeTypeNode` gains `ticksPerSecond` (default `1`) and the new `durationTypeNode` joins it, both wrapping an `integerTypeNode`.

```jsonc
// 1.x
{
    "kind": "numberTypeNode",
    "format": "i64",
    "endian": "le",
    "display": { "kind": "dateTimeNumberDisplayNode", "ticksPerSecond": 1000 }
}

// 2.0
{ "kind": "dateTimeTypeNode", "ticksPerSecond": 1000, "number": { "kind": "integerTypeNode", "format": "i64" } }
```

The remaining number displays are `amountNumberDisplayNode`, whose `decimals` is now required, and the new `unitNumberDisplayNode`, which labels a number with a unit without scaling it. An `amountNumberDisplayNode` without `decimals` becomes a `unitNumberDisplayNode`, which is also the only display floats and fixed points accept.

```jsonc
// 1.x
{ "kind": "amountNumberDisplayNode", "unit": { "kind": "injectedValueNode", "key": "symbol" } }

// 2.0
{ "kind": "unitNumberDisplayNode", "unit": { "kind": "injectedValueNode", "key": "symbol" } }
```

#### A single `enumVariantTypeNode`

`enumEmptyVariantTypeNode`, `enumStructVariantTypeNode` and `enumTupleVariantTypeNode` are replaced by `enumVariantTypeNode`, with an optional `data` type node: none for a unit variant, a struct for named fields, a tuple for positional fields, or any other type node carried as-is. A v1 tuple variant holding a single item, which was the only way to spell a single-type payload, may carry that type directly.

```jsonc
// 1.x
{ "kind": "enumEmptyVariantTypeNode", "name": "flip" }
{
    "kind": "enumTupleVariantTypeNode",
    "name": "rotate",
    "tuple": { "kind": "tupleTypeNode", "items": [{ "kind": "numberTypeNode", "format": "u32", "endian": "le" }] }
}

// 2.0
{ "kind": "enumVariantTypeNode", "identifier": "flip" }
{ "kind": "enumVariantTypeNode", "identifier": "rotate", "data": { "kind": "integerTypeNode", "format": "u32" } }
```

Accordingly, `enumValueNode.value` accepts any value node matching the variant's `data`, and the `enumValuePayload` union is removed. Enum variants also gain an optional `docs` attribute.

#### Instructions describe their payload with `data`

`instructionNode.arguments` becomes an optional `data` type node, describing the instruction data like `accountNode.data` and `eventNode.data` do, and `instructionArgumentNode` is removed. Arguments map one-to-one to struct fields, and an absent `data` means the instruction serialises no data.

Since struct field defaults only accept value nodes, a contextual default such as an account bump moves to the instruction's `provides` and is injected into the field with an `injectedValueNode`. Here's what that looks like for an instruction with a `bump` argument.

```jsonc
// 1.x
{
    "kind": "instructionNode",
    "name": "createAccount",
    "accounts": [/* ... */],
    "arguments": [
        {
            "kind": "instructionArgumentNode",
            "name": "bump",
            "type": { "kind": "numberTypeNode", "format": "u8", "endian": "le" },
            "defaultValue": { "kind": "accountBumpValueNode", "name": "newAccount" }
        }
    ]
}

// 2.0
{
    "kind": "instructionNode",
    "identifier": "createAccount",
    "accounts": [/* ... */],
    "data": {
        "kind": "structTypeNode",
        "fields": [
            {
                "kind": "structFieldTypeNode",
                "identifier": "bump",
                "type": { "kind": "integerTypeNode", "format": "u8" },
                "defaultValue": { "kind": "injectedValueNode", "key": "bump" }
            }
        ]
    },
    "provides": [
        {
            "kind": "providedNode",
            "identifier": "bump",
            "node": { "kind": "accountBumpValueNode", "identifier": "newAccount" }
        }
    ]
}
```

With arguments gone, the nodes that referred to them are renamed or removed:

| 1.x                           | 2.0                                    |
| ----------------------------- | -------------------------------------- |
| `argumentValueNode`           | `dataValueNode`                        |
| `accountFieldValueNode`       | `accountDataValueNode`                 |
| `instructionArgumentLinkNode` | Removed, use a path expression instead |

#### Resolvers and extra arguments become plugins

`resolverValueNode` and `instructionNode.extraArguments` are removed, as renderer-specific resolution now lives in two official plugins attached to the node that owns the concern. `codama.resolver` marks a node whose value is resolved by custom code, with a `{ name, dependsOn?, docs? }` payload where dependencies are `accounts.<identifier>` or `data.<path>` strings. `codama.extraArgument` declares, on an instruction, a client input that is not serialised in its data, with an `{ identifier, type, defaultValue?, defaultValueStrategy?, docs? }` payload.

```jsonc
// 1.x
{
    "kind": "instructionAccountNode",
    "name": "destination",
    "isWritable": true,
    "isSigner": false,
    "defaultValue": {
        "kind": "resolverValueNode",
        "name": "resolveDestination",
        "dependsOn": [{ "kind": "accountValueNode", "name": "owner" }]
    }
}

// 2.0
{
    "kind": "instructionAccountNode",
    "identifier": "destination",
    "isWritable": true,
    "isSigner": false,
    "plugins": [
        {
            "kind": "pluginNode",
            "namespace": "codama.resolver",
            "payload": { "name": "resolveDestination", "dependsOn": ["accounts.owner"] }
        }
    ]
}
```

`instructionRemainingAccountsNode` loses its `value` and declares an `identifier` instead, naming the list of accounts callers provide. The `instructionRemainingAccountsValue` and `resolverDependency` unions are removed, and `instructionByteDeltaValue` and `conditionalValueCondition` lose their resolver members.

```jsonc
// 1.x
{ "kind": "instructionRemainingAccountsNode", "isSigner": true, "value": { "kind": "argumentValueNode", "name": "signers" } }

// 2.0
{ "kind": "instructionRemainingAccountsNode", "identifier": "signers", "isSigner": true }
```

#### References are path expressions

Attributes that referred to a single field now accept a path expression, which can reach into nested data, such as `amount`, `config.fees[0]` or `[0].banana` against tuple data. Every v1 name is a valid path, so existing values carry over unchanged.

| 1.x                           | 2.0                           |
| ----------------------------- | ----------------------------- |
| `argumentValueNode.name`      | `dataValueNode.path`          |
| `fieldDiscriminatorNode.name` | `fieldDiscriminatorNode.path` |
| `accountFieldValueNode.path`  | `accountDataValueNode.path`   |

```jsonc
// 1.x
{ "kind": "argumentValueNode", "name": "amount" }

// 2.0
{ "kind": "dataValueNode", "path": "amount" }
{ "kind": "dataValueNode", "path": "config.fees[0]" }
```

The `${data…}` and `${accounts…}` placeholders of `instructionDisplayNode.interpolatedIntent` accept the same grammar after their root. After an account identifier, `.data` continues into the account's decoded data, e.g. `${accounts.destination.data.owner}`.

#### Human-facing text

`docs` becomes a single text value, with `\n` between lines, rather than an array of lines.

```jsonc
// 1.x
"docs": ["Transfers tokens.", "Fails when the account is frozen."]

// 2.0
"docs": "Transfers tokens.\nFails when the account is frozen."
```

`docs`, `errorNode.message`, `instructionStatusNode.message`, the intents of `instructionDisplayNode`, display labels and `flattenPrefix` accept either a plain string or the new `textNode`, which pairs that `content` with plugins such as translations. That being said, plain strings remain the common spelling.

```json
{
    "kind": "textNode",
    "content": "Transfer",
    "plugins": [{ "kind": "pluginNode", "namespace": "i18n.es", "payload": "Transferir" }]
}
```

#### Account data accepts any type node

`accountNode.data` accepts any type node rather than a struct, as `eventNode.data` does, so accounts can be non-structs or link to a shared defined type. This means consumers can no longer assume account data is a struct.

```jsonc
// 1.x
{ "kind": "accountNode", "name": "mint", "data": { "kind": "structTypeNode", "fields": [/* copied from mintState */] } }

// 2.0
{ "kind": "accountNode", "identifier": "mint", "data": { "kind": "definedTypeLinkNode", "identifier": "mintState" } }
```

#### `programNode.origin` is removed

`programNode.origin` and the `programOrigin` enumeration are removed, and `@codama/upgrade` drops them. Tools that need provenance metadata can attach it with a plugin instead, as shown below.

```jsonc
// 1.x
{ "kind": "programNode", "name": "myProgram", "origin": "anchor" }

// 2.0
{ "kind": "programNode", "identifier": "myProgram", "plugins": [{ "kind": "pluginNode", "namespace": "anchor" }] }
```

### New features

Now for the fun part. These additions are all optional, so upgraded IDLs work without them, but they let IDLs describe a lot more than before.

#### Plugins on every node

Every node accepts an optional `plugins` array of `pluginNode`s, whereas only `instructionNode` did in 1.x. Plugins annotate a node with namespaced data and never change its meaning, so consumers can safely ignore namespaces they don't recognise. The `codama.*` namespace is reserved for official plugins.

```json
{
    "kind": "errorNode",
    "identifier": "insufficientFunds",
    "code": 6000,
    "message": "Insufficient funds",
    "plugins": [{ "kind": "pluginNode", "namespace": "explorerHints", "payload": { "severity": "warning" } }]
}
```

#### Instruction return data

`instructionNode` gains an optional `returnData` type node describing the data an instruction returns to its caller via `set_return_data`.

```json
{
    "kind": "instructionNode",
    "identifier": "getPrice",
    "accounts": [],
    "returnData": { "kind": "integerTypeNode", "format": "u64" }
}
```

#### Sentinel-terminated collections

`sentinelCountNode` ends a collection when the bytes at the next item position match a constant sentinel. Unlike `sentinelTransformNode`, it only compares the sentinel at item boundaries, so the sentinel may occur inside an item. Its optional `strategy` (`required` by default, `optional` or `omitted`) controls whether the sentinel is written when encoding and required when decoding.

```json
{
    "kind": "arrayTypeNode",
    "item": { "kind": "publicKeyTypeNode" },
    "count": {
        "kind": "sentinelCountNode",
        "sentinel": {
            "kind": "constantValueNode",
            "type": { "kind": "publicKeyTypeNode" },
            "value": { "kind": "publicKeyValueNode", "publicKey": "11111111111111111111111111111111" }
        }
    }
}
```

#### Public keys linking to accounts

`publicKeyTypeNode` gains an optional `accountLink` naming the account it points to. A path reaching such a public key continues into the linked account's decoded data through a `.data` segment, so values a few accounts away become reachable, e.g. `mint.data.decimals` from a token account. Note that these paths require reading account state when the value is presented.

```jsonc
// The `mint` field of a token account...
{
    "kind": "structFieldTypeNode",
    "identifier": "mint",
    "type": { "kind": "publicKeyTypeNode", "accountLink": { "kind": "accountLinkNode", "identifier": "mint" } }
}

// ...lets an instruction read the decimals of that mint.
{
    "kind": "providedNode",
    "identifier": "decimals",
    "node": { "kind": "accountDataValueNode", "account": "inputTokenAccount", "path": "mint.data.decimals" }
}
```

#### Display units referencing an address

The `unit` of `amountNumberDisplayNode` and `unitNumberDisplayNode` accepts a `publicKeyValueNode`, or an injection resolving to one, on top of strings. Renderers present an address unit under the name they know for it, such as a token symbol for a mint, and as the address otherwise. The new `injectableUnitValueNode` union replaces `injectableStringValueNode`.

```json
{
    "kind": "amountNumberDisplayNode",
    "decimals": { "kind": "injectedValueNode", "key": "decimals" },
    "unit": { "kind": "injectedValueNode", "key": "mint" }
}
```

#### Value labels

`structFieldDisplayNode` gains an optional `valueLabels` list of `valueLabelDisplayNode`s, each pairing a value with the label renderers present instead of it. Values match the field's decoded value structurally, and the first matching label wins.

```json
{
    "kind": "structFieldDisplayNode",
    "label": "Amount",
    "valueLabels": [
        {
            "kind": "valueLabelDisplayNode",
            "label": "All",
            "value": { "kind": "integerValueNode", "value": "18446744073709551615" }
        }
    ]
}
```
