# Add display info to an Anchor IDL

Use this guide for a program written with [Anchor](https://github.com/otter-sec/anchor). The Codama CLI can convert Anchor generated IDL to a Codama IDL, add display nodes with visitors, and writes the result to a file.

See the full example in [`example/`](example/). It adds display nodes to the IDL of a `payments` program with two instructions:

- `transfer_sol`: a title, a sentence with values, account labels and an amount in SOL
- `update_config`: a hidden field, and a struct field shown as one row per field of the struct

## 1. Required packages

- `codama@2.0.0-rc.1`: the `codama` CLI, the visitors and the node builders
- `@codama/nodes-from-anchor@2.0.0-rc.2`: converts the Anchor IDL, for the CLI
- `@codama/renderers-core@2.0.0-rc.1`: writes the IDL file

## 2. Get the Anchor IDL

Anchor builds the IDL to `target/idl/<program>.json`. In the example, it is `program/target/idl/payments.json`.

## 3. Create the Codama config

The Codama CLI reads its config from `codama.mjs` in the current folder. `idl` is the path of the Anchor IDL. The visitors in `before` add the display nodes, and the `idl` script writes the result to `idl.json`:

```js
export default {
    idl: 'program/target/idl/payments.json',
    // ...
    scripts: {
        idl: { from: '@codama/renderers-core#writeIdlVisitor', args: ['idl.json'] },
    },
};
```

## 4. Describe an instruction

`updateInstructionsVisitor` sets the display nodes of an instruction, of its accounts and of its data fields. For example, the `transfer_sol` instruction:

```js
import { instructionAccountDisplayNode, instructionDisplayNode, structFieldDisplayNode } from 'codama';

const transferSol = {
    display: instructionDisplayNode({
        intent: 'Transfer SOL',
        interpolatedIntent: 'Transfer ${data.amount} from ${accounts.source} to ${accounts.destination}',
    }),
    accounts: {
        source: { display: instructionAccountDisplayNode({ label: 'From' }) },
        destination: { display: instructionAccountDisplayNode({ label: 'To' }) },
        system_program: { display: instructionAccountDisplayNode({ skip: 'always' }) },
    },
    data: {
        discriminator: { display: structFieldDisplayNode({ skip: 'always' }) },
        amount: { display: structFieldDisplayNode({ label: 'Amount' }) },
    },
};
```

| Key                          | Effect                                                                                                                                              |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| `display`                    | `instructionDisplayNode`: the title, "Transfer SOL", and the sentence. `${data.<field>}` and `${accounts.<account>}` take values of the instruction |
| `accounts.<account>.display` | `instructionAccountDisplayNode`: the label of the account in the fallback list, e.g. "From"                                                         |
| `data.<field>.display`       | `structFieldDisplayNode`: the label of the field in the fallback list, e.g. "Amount"                                                                |

The converted IDL has an 8-byte `discriminator` field in the data of each instruction, and `transfer_sol` has a `system_program` account. `skip: 'always'` hides both from the fallback list.

## 5. Show SOL amounts

The display nodes in step 4 set the title, the sentence and the labels. How a value looks comes from the type of its field. Anchor types `amount` as `u64`, so at this point the display shows "Transfer 1500000000 from Alice to Bob".

`setNumberWrappersVisitor` changes the type of the selected number fields in the Codama IDL. `SolAmount` makes the display divide the value by 10^9 and add "SOL", so `1500000000` becomes "1.5 SOL":

```js
const setSolAmounts = {
    from: 'codama#setNumberWrappersVisitor',
    args: [{ 'transfer_sol.amount': { kind: 'SolAmount' }, 'Config.max_transfer': { kind: 'SolAmount' } }],
};
```

## 6. Hide and flatten fields

This step hides `bump` and shows one row per field of `config`.
`update_config`, the second instruction of the example, takes two arguments. The fallback list shows one row per argument:

- `bump`: the bump of the config PDA. The program uses it to check the address of the config account. Signers do not need to see it.
- `config`: a struct with `fee_bps` and `max_transfer`. The fallback list shows all of it in one row.

The example describes `update_config` as in step 4, and adds `skip` and `flatten`:

```js
import { instructionAccountDisplayNode, instructionDisplayNode, structFieldDisplayNode } from 'codama';

const updateConfig = {
    display: instructionDisplayNode({
        intent: 'Update config',
        interpolatedIntent:
            'Set the fee to ${data.config.fee_bps} bps and the max transfer to ${data.config.max_transfer}',
    }),
    accounts: {
        config: { display: instructionAccountDisplayNode({ label: 'Config account' }) },
        admin: { display: instructionAccountDisplayNode({ label: 'Admin' }) },
    },
    data: {
        discriminator: { display: structFieldDisplayNode({ skip: 'always' }) },
        bump: { display: structFieldDisplayNode({ skip: 'always' }) },
        config: { display: structFieldDisplayNode({ flatten: true, flattenPrefix: 'Config ' }) },
    },
};
```

- `skip: 'always'` hides the field from the fallback list. See [DisplaySkip](../../../docs/sharedNodes/DisplaySkip.md) for the other values.
- `flatten: true` shows one row per field of the struct. `flattenPrefix` goes before each label: "Config Fee Bps".
- A placeholder reaches a field inside a struct with a dot: `${data.config.fee_bps}`.

The labels of the fields inside `config` come from their names. To set them, add [`unwrapDefinedTypesVisitor`](https://github.com/codama-idl/codama/tree/main/packages/visitors#unwrapdefinedtypesvisitor) for `Config` to `before`, between `setSolAmounts` and `updateInstructionsVisitor`. An Anchor IDL links each struct argument to its type, and `updateInstructionsVisitor` cannot reach the fields behind a link.

## 7. Generate the IDL

Put the visitors to the Codama config:

```js
const setInstructionDisplays = {
    from: 'codama#updateInstructionsVisitor',
    args: [{ transfer_sol: transferSol, update_config: updateConfig }],
};

export default {
    idl: 'program/target/idl/payments.json',
    before: [setSolAmounts, setInstructionDisplays],
    scripts: {
        idl: { from: '@codama/renderers-core#writeIdlVisitor', args: ['idl.json'] },
    },
};
```

Run the `idl` script:

```sh
pnpm exec codama run idl
```

`idl.json` is the Codama IDL of the program, with the display nodes. Run the script again after each `anchor build`.

## 8. Show the instruction in words

`idl.json` now has the display nodes and `display.mjs` in the [example](example/) prints the display of both instructions.

## References

- [Anchor](https://github.com/otter-sec/anchor): the Solana program framework
- [`@codama/nodes-from-anchor`](https://github.com/codama-idl/codama/tree/main/packages/nodes-from-anchor): the conversion of an Anchor IDL to Codama nodes
- [Codama CLI configuration](https://github.com/codama-idl/codama/tree/main/packages/cli#configuration-file): `idl`, `before` and `scripts`
- [`writeIdlVisitor`](https://github.com/codama-idl/codama/tree/main/packages/renderers-core#writeidlvisitor): writes the IDL to a file
- [`updateInstructionsVisitor`](https://github.com/codama-idl/codama/tree/main/packages/visitors#updateinstructionsvisitor): updates instructions, their accounts and their data fields
- [`setNumberWrappersVisitor`](https://github.com/codama-idl/codama/tree/main/packages/visitors#setnumberwrappersvisitor): gives a meaning to numbers, e.g. `SolAmount`
- [`unwrapDefinedTypesVisitor`](https://github.com/codama-idl/codama/tree/main/packages/visitors#unwrapdefinedtypesvisitor): replaces links to a defined type with the type
- [DisplaySkip](../../../docs/sharedNodes/DisplaySkip.md): the values of `skip`
- [FixedPointTypeNode](../../../docs/typeNodes/FixedPointTypeNode.md): the type that `SolAmount` writes, with its scale and unit
