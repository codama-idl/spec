# Example: Annotate a Solana program with Codama attributes

The Codama attributes example of the `payments` program.

## Structure

- `program/`: the source code of the `payments` program, with Codama attributes.
- `display.mjs`: an example for building instructions and printing what a display shows for each.

## Requirements

- Rust 1.83 or later
- Node.js 22.12 or later and pnpm

## Commands

Run the commands in this order:

- `cargo install codama-cli --version 2.0.0-rc.0 --locked`: installs the `codama-rs` CLI.
- `codama-rs generate-idl ./program --pretty -o idl.json`: reads the program source code and writes its Codama IDL, with the display nodes, to `idl.json`.
- `pnpm install`: installs dependencies.
- `pnpm display`: prints the display of both instructions as JSON.
