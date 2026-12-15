# Build a Codama IDL by hand with display nodes

Use this guide to write the Codama IDL by hand.

See the full example in [`example/`](example/). It builds the IDL of a `payments` program with two instructions:

- `transfer_sol`: a title, a sentence with values, account labels and an amount in SOL
- `update_config`: a hidden field, and a struct field shown as one row per field of the struct

## 1. Required packages

- `codama@2.0.0-rc.1`: the node builders

## 2. Find where the display nodes go

An IDL is a tree of nodes. The instructions and the defined types go into a `programNode`, and the program goes into a `rootNode`. A display node goes into the `display` attribute of the node that it describes:

| Node                     | Display node                    | What it shows                                                           |
| ------------------------ | ------------------------------- | ----------------------------------------------------------------------- |
| `instructionNode`        | `instructionDisplayNode`        | The title and the sentence of the instruction                           |
| `instructionAccountNode` | `instructionAccountDisplayNode` | The label of the account. It can also hide the account                  |
| `structFieldTypeNode`    | `structFieldDisplayNode`        | The label of the field. It can also hide the field, or flatten a struct |

A `structFieldTypeNode` is a field of a struct, e.g. of the instruction data or of a defined type.

## 3. Describe an instruction

Build the instruction with `instructionNode`, and give each node that a person sees its display node. The example builds the `transfer_sol` instruction at the start of `build-idl.mjs`:

```js
import { writeFileSync } from 'node:fs';

import {
    createFromRoot,
    definedTypeLinkNode,
    definedTypeNode,
    fieldDiscriminatorNode,
    fixedPointTypeNode,
    instructionAccountDisplayNode,
    instructionAccountNode,
    instructionDisplayNode,
    instructionNode,
    integerTypeNode,
    integerValueNode,
    programNode,
    rootNode,
    structFieldDisplayNode,
    structFieldTypeNode,
    structTypeNode,
} from 'codama';

function discriminatorField(value) {
    return structFieldTypeNode({
        identifier: 'discriminator',
        type: integerTypeNode('u8'),
        defaultValue: integerValueNode(String(value)),
        defaultValueStrategy: 'omitted',
        display: structFieldDisplayNode({ skip: 'always' }),
    });
}

const transferSol = instructionNode({
    identifier: 'transfer_sol',
    accounts: [
        instructionAccountNode({
            identifier: 'source',
            isSigner: true,
            isWritable: true,
            display: instructionAccountDisplayNode({ label: 'From' }),
        }),
        instructionAccountNode({
            identifier: 'destination',
            isSigner: false,
            isWritable: true,
            display: instructionAccountDisplayNode({ label: 'To' }),
        }),
    ],
    data: structTypeNode([
        discriminatorField(0),
        structFieldTypeNode({
            identifier: 'amount',
            type: fixedPointTypeNode(integerTypeNode('u64'), { scale: 9, unit: 'SOL' }),
            display: structFieldDisplayNode({ label: 'Amount' }),
        }),
    ]),
    discriminators: [fieldDiscriminatorNode('discriminator')],
    display: instructionDisplayNode({
        intent: 'Transfer SOL',
        interpolatedIntent: 'Transfer ${data.amount} from ${accounts.source} to ${accounts.destination}',
    }),
});
```

| Node                                                                    | Effect                                                                                     |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `instructionDisplayNode({ intent })`                                    | The title of the instruction: "Transfer SOL"                                               |
| `instructionDisplayNode({ interpolatedIntent })`                        | The sentence. `${data.<field>}` and `${accounts.<account>}` take values of the instruction |
| `instructionAccountDisplayNode({ label })`                              | The label of the account in the fallback list: "From"                                      |
| `structFieldDisplayNode({ label })`                                     | The label of the field in the fallback list: "Amount"                                      |
| `fixedPointTypeNode(integerTypeNode('u64'), { scale: 9, unit: 'SOL' })` | The value divided by 10^9, with the unit: `1500000000` shows as "1.5 SOL"                  |

In the example, each instruction starts with a one-byte discriminator. `discriminatorField` builds it with `skip: 'always'`, so the fallback list does not show it.

## 4. Hide and flatten fields

A field that a person does not need to see, e.g. a PDA bump, can be hidden from the fallback list. A field with a struct type can show one row per field of the struct.

The example builds the `config` type and the `update_config` instruction, which hides `bump` and flattens `config`:

```js
const config = definedTypeNode({
    identifier: 'config',
    type: structTypeNode([
        structFieldTypeNode({
            identifier: 'fee_bps',
            type: integerTypeNode('u16'),
            display: structFieldDisplayNode({ label: 'Fee (bps)' }),
        }),
        structFieldTypeNode({
            identifier: 'max_transfer',
            type: fixedPointTypeNode(integerTypeNode('u64'), { scale: 9, unit: 'SOL' }),
            display: structFieldDisplayNode({ label: 'Max transfer' }),
        }),
    ]),
});

const updateConfig = instructionNode({
    identifier: 'update_config',
    accounts: [
        instructionAccountNode({
            identifier: 'config',
            isSigner: false,
            isWritable: true,
            display: instructionAccountDisplayNode({ label: 'Config account' }),
        }),
        instructionAccountNode({
            identifier: 'admin',
            isSigner: true,
            isWritable: false,
            display: instructionAccountDisplayNode({ label: 'Admin' }),
        }),
    ],
    data: structTypeNode([
        discriminatorField(1),
        structFieldTypeNode({
            identifier: 'bump',
            type: integerTypeNode('u8'),
            display: structFieldDisplayNode({ skip: 'always' }),
        }),
        structFieldTypeNode({
            identifier: 'config',
            type: definedTypeLinkNode('config'),
            display: structFieldDisplayNode({ flatten: true, flattenPrefix: 'Config ' }),
        }),
    ]),
    discriminators: [fieldDiscriminatorNode('discriminator')],
    display: instructionDisplayNode({
        intent: 'Update config',
        interpolatedIntent:
            'Set the fee to ${data.config.fee_bps} bps and the max transfer to ${data.config.max_transfer}',
    }),
});
```

- `skip: 'always'` removes the field from the fallback list. See [DisplaySkip](../../../docs/sharedNodes/DisplaySkip.md).
- `flatten: true` replaces the row of the field with one row per field of the struct. `flattenPrefix` goes before each label: "Config Fee (bps)".
- The display nodes on the fields of a defined type apply where an instruction links to the type, e.g. with `definedTypeLinkNode('config')`.
- A placeholder reaches a nested field with a dot: `${data.config.fee_bps}`.

## 5. Write the IDL file

Put the instructions and the defined types into a `programNode`, and the program into a `rootNode`. `createFromRoot(root).getJson()` returns the IDL as JSON:

```js
const root = rootNode(
    programNode({
        identifier: 'payments',
        publicKey: 'Pay1111111111111111111111111111111111111111',
        instructions: [transferSol, updateConfig],
        definedTypes: [config],
    }),
);

writeFileSync('idl.json', createFromRoot(root).getJson());
```

Run the script for generating `idl.json`:

```sh
node build-idl.mjs
```

## References

- [InstructionDisplayNode](../../../docs/displayNodes/InstructionDisplayNode.md): the title and the sentence of an instruction
- [InstructionAccountDisplayNode](../../../docs/displayNodes/InstructionAccountDisplayNode.md): the label of an account, and how to hide it
- [StructFieldDisplayNode](../../../docs/displayNodes/StructFieldDisplayNode.md): the label of a field, and how to hide or flatten it
- [FixedPointTypeNode](../../../docs/typeNodes/FixedPointTypeNode.md): a number with a fixed scale and unit
- [DisplaySkip](../../../docs/sharedNodes/DisplaySkip.md): the values of `skip`
- [RootNode](../../../docs/RootNode.md): the root of the IDL
