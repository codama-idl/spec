# Annotate a Solana program with Codama attributes

Use this guide for a Solana program written without Anchor, e.g. with [`solana-program`](https://github.com/anza-xyz/solana-sdk/tree/master/program) or [Pinocchio](https://github.com/anza-xyz/pinocchio). For an Anchor program, see [Add display info to an Anchor IDL](../anchor/README.md).

[codama-rs](https://github.com/codama-idl/codama-rs) contains the `#[codama(...)]` attributes for annotating the instruction enum and the types, reading the program source code and generating a Codama IDL with display nodes.

The display info stays in the source code, next to the instruction it describes.

See the full example in [`example/`](example/). It annotates a `payments` program with two instructions:

- `transfer_sol`: a title, a sentence with values, account labels and an amount in SOL
- `update_config`: a hidden field, and a struct field shown as one row per field of the struct

## 1. Required crate

- `codama@=2.0.0-rc.0`: the `#[codama(...)]` attributes

[codama-rs](https://github.com/codama-idl/codama-rs) needs the program address. It reads it from `declare_id!`, or from `program-id` in the `[package.metadata.solana]` table of `Cargo.toml`, as in the [example](example/program/Cargo.toml).

## 2. Describe an instruction

Derive `CodamaInstructions` on the instruction enum. Describe its display, its accounts and its fields with `#[codama(...)]` attributes.

The example describes the `transfer_sol` instruction of the `payments` program:

```rust
use codama::{CodamaInstructions, CodamaType};

#[derive(CodamaInstructions)]
#[repr(u8)]
pub enum PaymentsInstruction {
    #[codama(display(
        intent = "Transfer SOL",
        interpolated_intent = "Transfer ${data.amount} from ${accounts.source} to ${accounts.destination}"
    ))]
    #[codama(account(identifier = "source", signer, writable, display(label = "From")))]
    #[codama(account(identifier = "destination", writable, display(label = "To")))]
    TransferSol {
        #[codama(type = fixed_point(integer(u64), scale = 9, unit = "SOL"))]
        #[codama(display(label = "Amount"))]
        amount: u64,
    },
    // ...
}
```

| Attribute                                                   | On            | Effect                                                                                     |
| ----------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------------------ |
| `display(intent = "...")`                                   | instruction   | The title of the instruction: "Transfer SOL"                                               |
| `display(interpolated_intent = "...")`                      | instruction   | The sentence. `${data.<field>}` and `${accounts.<account>}` take values of the instruction |
| `account(..., display(label = "..."))`                      | account       | The label of the account in the fallback list: "From"                                      |
| `display(label = "...")`                                    | field         | The label of the field in the fallback list: "Amount"                                      |
| `type = fixed_point(integer(u64), scale = 9, unit = "SOL")` | integer field | The value divided by 10^9, with the unit: `1500000000` shows as "1.5 SOL"                  |

`fixed_point` sets the type of the field, so the scale and the unit are part of the IDL type. Use it when the scale is always the same, as for lamports.

Placeholders use the identifiers of the IDL. [codama-rs](https://github.com/codama-idl/codama-rs) turns Rust names into snake_case identifiers, e.g. `transfer_sol` and `fee_bps`.

[codama-rs](https://github.com/codama-idl/codama-rs) adds a discriminator field to each variant of a `CodamaInstructions` enum and hides it from the fallback list. It needs no attribute.

## 3. Hide and flatten fields

A field that a person does not need to see, e.g. a PDA bump, can be hidden from the fallback list. A field with a struct type can show one row per field of the struct.

The `update_config` instruction of the example hides `bump` and flattens `config`:

```rust
    #[codama(display(
        intent = "Update config",
        interpolated_intent = "Set the fee to ${data.config.fee_bps} bps and the max transfer to ${data.config.max_transfer}"
    ))]
    #[codama(account(identifier = "config", writable, display(label = "Config account")))]
    #[codama(account(identifier = "admin", signer, display(label = "Admin")))]
    UpdateConfig {
        #[codama(display(skip = always))]
        bump: u8,
        #[codama(display(flatten, flatten_prefix = "Config "))]
        config: Config,
    },
```

The `Config` struct derives `CodamaType`. The attributes on its fields apply where an instruction uses the struct:

```rust
#[derive(CodamaType)]
pub struct Config {
    #[codama(display(label = "Fee (bps)"))]
    pub fee_bps: u16,
    #[codama(type = fixed_point(integer(u64), scale = 9, unit = "SOL"))]
    #[codama(display(label = "Max transfer"))]
    pub max_transfer: u64,
}
```

- `skip = always` removes the field from the fallback list. The other values are `never`, the default, and `when_injected`. See [DisplaySkip](../../../docs/sharedNodes/DisplaySkip.md).
- `flatten` replaces the row of the field with one row per field of the struct. `flatten_prefix` goes before each label: "Config Fee (bps)".
- The labels of the struct fields apply in the fallback list. The `fixed_point` type applies in the fallback list and in placeholders.
- A placeholder reaches a nested field with a dot: `${data.config.fee_bps}`.

## 4. Generate the IDL

Install the [codama-rs](https://github.com/codama-idl/codama-rs) CLI, and generate the IDL from the program crate:

```sh
cargo install codama-cli --version 2.0.0-rc.0 --locked
codama-rs generate-idl ./program --pretty -o idl.json
```

`./program` is the path of the program crate. Generate the IDL again after each change of the attributes.

## 5. Show the instruction in words

`idl.json` now has the display nodes. `display.mjs` in the [example](example/) prints the display of both instructions.

## References

- [`solana-program`](https://github.com/anza-xyz/solana-sdk/tree/master/program): the Solana Rust SDK crate for on-chain programs
- [Pinocchio](https://github.com/anza-xyz/pinocchio): a crate to write Solana programs with no external dependencies
- [DisplaySkip](../../../docs/sharedNodes/DisplaySkip.md): the values of `skip`
- [FixedPointTypeNode](../../../docs/typeNodes/FixedPointTypeNode.md): the type that `fixed_point` writes, with its scale and unit
- [IntegerTypeNode](../../../docs/typeNodes/IntegerTypeNode.md): a fixed unit without scaling goes on the type, `#[codama(type = integer(u64, unit = "bytes"))]` shows `1024` as "1024 bytes"
