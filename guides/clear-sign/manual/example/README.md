# Example: Build a Codama IDL by hand with display nodes

The hand-built Codama IDL example of the `payments` program.

## Structure

- `build-idl.mjs`: builds the Codama IDL by hand.
- `display.mjs`: an example for building instructions and printing what a display shows for each.

## Requirements

- Node.js 22.12 or later and pnpm

## Scripts

Run the scripts in this order:

- `pnpm install`: installs the Codama packages.
- `pnpm build-idl`: writes the Codama IDL to `idl.json`.
- `pnpm display`: prints the display of both instructions as JSON.
