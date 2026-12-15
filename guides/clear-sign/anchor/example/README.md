# Example: Add display info to an Anchor IDL

The Anchor program example of the `payments` program.

## Structure

- `program/`: the source code of `payments` Anchor program.
- `codama.mjs`: the Codama config.
- `display.mjs`: an example for building instructions and printing what a display shows for each.

## Requirements

- Anchor CLI 1.2.2, with Rust and the Solana CLI ([installation](https://www.anchor-lang.com/docs/installation))
- Node.js 22.12 or later and pnpm

## Scripts

Run the scripts in this order:

- `pnpm install`: installs the packages.
- `pnpm anchor-build`: builds the program and writes its Anchor IDL to `program/target/idl/payments.json`.
- `pnpm idl`: converts the Anchor IDL to a Codama IDL, adds the display nodes, and writes `idl.json`.
- `pnpm display`: prints the display of both instructions as JSON.
