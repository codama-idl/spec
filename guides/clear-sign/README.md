# Clear signing with Codama

Clear signing shows what the instruction does in words before they sign it, e.g. "Transfer 1.5 SOL from Alice to Bob".

A Codama IDL can carry this information as display nodes:

- an intent: a short title and a sentence with values, e.g. "Transfer SOL" and "Transfer 1.5 SOL from Alice to Bob"
- labels for accounts and data fields, e.g. "From" and "Amount"
- how to show a value, e.g. `1500000000` lamports as "1.5 SOL"
- data fields to hide, e.g. a PDA bump

A consumer can then read the display nodes from the IDL of a program and explain each instruction in plain english. When the sentence is not available, it shows a fallback list: one row per data field and account, with a label and a value.

## Pick a guide

| Case                                                                      | Guide                                                                       |
| ------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| A program written without Anchor, e.g. with `solana-program` or Pinocchio | [Annotate a Solana program with Codama attributes](codama-macros/README.md) |
| A Codama IDL written by hand in JavaScript                                | [Build a Codama IDL by hand with display nodes](manual/README.md)           |
| An Anchor program, with the IDL that Anchor generates                     | [Add display info to an Anchor IDL](anchor/README.md)                       |
| A wallet or an explorer that shows an instruction in words                | [Show an instruction in words](get-display/README.md)                       |

## References

- [Codama spec](../../docs/README.md): documentation for every node
- [Display nodes](../../docs/displayNodes/README.md): documentation for display node and its attributes
- [`codama`](https://github.com/codama-idl/codama/tree/main/packages/library): the Codama JavaScript library, with the node builders
- [`@codama/dynamic-instructions`](https://github.com/codama-idl/codama/tree/main/packages/dynamic-instructions#instruction-display-clear-signing): the display functions, which show an instruction in words
- [`@codama/dynamic-parsers`](https://github.com/codama-idl/codama/tree/main/packages/dynamic-parsers): the helpers that parse instructions and accounts with an IDL
- [`@codama/dynamic-codecs`](https://github.com/codama-idl/codama/tree/main/packages/dynamic-codecs): the codecs of an IDL, and the formatting of values
- [Solana Kit](https://github.com/anza-xyz/kit): the Solana JavaScript SDK
- [codama-rs](https://github.com/codama-idl/codama-rs): Codama nodes and IDL extraction in Rust

## Versions

> [!NOTE]
> Codama 2.0.0 is not released yet. Until it is, the guides pin release candidates, e.g. `codama@2.0.0-rc.1`. Without a version, pnpm and Cargo install 1.x. See [RELEASING.md](../../RELEASING.md).
