# Show an instruction in words

Use this guide to show an instruction in words, e.g. "Transfer 1.5 USDC from Alice's USDC account to Bob's USDC account". A consumer needs the Codama v2 IDL of the program (`"version": "2.0.0"`), with display nodes. `@codama/dynamic-instructions` reads the IDL and gives a title, a sentence and a fallback list for each instruction.

See the full example in [`example/`](example/). It shows a `transfer_tokens` instruction of a `payments` program. Its amount is scaled by the decimals of the token, which the display reads from the mint account.

## 1. Required packages

- `@codama/dynamic-instructions@2.0.0-rc.2`: the display functions
- `@codama/dynamic-parsers@2.0.0-rc.1`: parses an instruction with the IDL

## 2. Load the IDL

The display functions take the root node of the IDL. Fetch or read the IDL json:

```js
const root = JSON.parse(readFileSync('idl.json', 'utf8'));
```

The example reads [`idl.json`](example/idl.json) which contains the `transfer_tokens` instruction.

## 3. Get the display of an instruction

Call `getInstructionDisplay` with the IDL and the instruction:

```js
import { getInstructionDisplay } from '@codama/dynamic-instructions';

const display = await getInstructionDisplay(root, instruction, { fetchAccounts, formatAddress });
```

- `getInstructionDisplay(root, instruction, options)` parses the instruction with the IDL, fetches the accounts that its display reads, and returns the display.
- In a wallet, `instruction` would come from the transaction to sign.
- `fetchAccounts` returns the accounts for a list of addresses, e.g. from an RPC node (optional).
- `formatAddress` names addresses (optional). Every address goes through it: in account rows, in public key fields, in the sentence, and in units, e.g. the mint "USDC" in "1.5 USDC".

```js
import { createSolanaRpc, fetchEncodedAccounts } from '@solana/kit';

const rpc = createSolanaRpc('https://api.mainnet-beta.solana.com');
const fetchAccounts = addresses => fetchEncodedAccounts(rpc, addresses);
```

The example names four addresses and builds a `transfer_tokens` instruction:

```js
import { createInstructionsBuilder } from '@codama/dynamic-instructions';

// Names to show in place of addresses. An address without a name shows as it is.
const alice = '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';
const usdc = 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v';
const aliceUsdc = '8VCan5C6Q23TdJTwAyKhmSgqiuDWeMEcrz6QEgxKEMit';
const bobUsdc = '7A5JW4ayhLGXaC7eX9emKA6KmHktP61k3usPasrTsw4V';
const names = new Map([
    [alice, 'Alice'],
    [usdc, 'USDC'],
    [aliceUsdc, "Alice's USDC account"],
    [bobUsdc, "Bob's USDC account"],
]);
const formatAddress = address => names.get(address) ?? address;

// Find the instruction to show.
const transferTokensNode = root.program.instructions.find(instruction => instruction.identifier === 'transfer_tokens');
const instruction = await createInstructionsBuilder([root, root.program, transferTokensNode])({
    accounts: { destination: bobUsdc, mint: usdc, owner: alice, source: aliceUsdc },
    data: { amount: 1_500_000n },
});
```

The example mocks `fetchAccounts` and the USDC mint account, so that it runs without an RPC node. The display of the example instruction:

```json
{
    "fields": [
        {
            "label": "Amount",
            "value": "1.5 USDC"
        },
        {
            "label": "From",
            "value": "Alice's USDC account"
        },
        {
            "label": "To",
            "value": "Bob's USDC account"
        },
        {
            "label": "Owner",
            "value": "Alice"
        }
    ],
    "intent": "Transfer tokens",
    "interpolatedIntent": "Transfer 1.5 USDC from Alice's USDC account to Bob's USDC account"
}
```

## 4. Pick what to show

The display has three parts:

| Part                 | Value                                                                                                                                          |
| -------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| `intent`             | The title, e.g. "Transfer tokens". When the IDL has no title, it comes from the instruction identifier.                                        |
| `interpolatedIntent` | The sentence, e.g. "Transfer 1.5 USDC from Alice's USDC account to Bob's USDC account", or `null`                                              |
| `fields`             | The fallback list: one `{ label, value }` row per data field, then one per account. Hidden fields and omitted optional accounts are not in it. |

The sentence is `null` when the IDL has no sentence for the instruction, or when the sentence cannot be presented with confidence.

## 5. Handle missing accounts and other programs

Call `getInstructionDisplay` without `fetchAccounts` when the accounts cannot be fetched. The example also leaves out `formatAddress`, and asks for the display of a System program instruction:

```js
import { getInstructionDisplay } from '@codama/dynamic-instructions';

const displayWithoutMint = await getInstructionDisplay(root, instruction);

const systemTransfer = { programAddress: '11111111111111111111111111111111', data: new Uint8Array([2, 0, 0, 0]) };
const displayOfOtherProgram = await getInstructionDisplay(root, systemTransfer);
```

The display of the example instruction without the mint account and without names:

```json
{
    "fields": [
        {
            "label": "Amount",
            "value": "1500000 (raw)"
        },
        {
            "label": "From",
            "value": "8VCan5C6Q23TdJTwAyKhmSgqiuDWeMEcrz6QEgxKEMit"
        },
        {
            "label": "To",
            "value": "7A5JW4ayhLGXaC7eX9emKA6KmHktP61k3usPasrTsw4V"
        },
        {
            "label": "Token",
            "value": "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v"
        },
        {
            "label": "Owner",
            "value": "4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi"
        }
    ],
    "intent": "Transfer tokens",
    "interpolatedIntent": null
}
```

- Without `fetchAccounts`, the decimals of the mint are not known. The amount shows as "1500000 (raw)". The `mint` row, hidden when the amount shows the mint, is now shown. The `formatDegraded` option changes how such a value is shown.
- Without `formatAddress`, each address shows as it is.
- A sentence is also `null` when a placeholder refers to an omitted account, an empty value, or account data that is not available.
- `getInstructionDisplay` returns `null` when the IDL cannot parse the instruction. `displayOfOtherProgram` is `null`.

## 6. Parse first, then fetch and display

A wallet can split the work: parse the instruction once, fetch the accounts, then build the display without waiting:

```js
import { getDisplayAccountMap, getInstructionDisplayFromParsedInstruction } from '@codama/dynamic-instructions';
import { parseInstruction } from '@codama/dynamic-parsers';

const parsedInstruction = parseInstruction(root, instruction);
const accounts = await getDisplayAccountMap(root, parsedInstruction, fetchAccounts);
const displayFromParsed = getInstructionDisplayFromParsedInstruction(root, parsedInstruction, { accounts });
```

- `parseInstruction` from `@codama/dynamic-parsers` returns `undefined` when the IDL cannot parse the instruction. Check the result for `undefined` before passing it on.
- `getDisplayAccountMap` fetches the accounts that the display reads, in rounds. Reading an account can reveal the next one, e.g. the mint of a token account. Accounts that do not exist are left out.
- `getInstructionDisplayFromParsedInstruction` is synchronous. It reads account data only from the `accounts` option.

## References

- [`fetchEncodedAccounts`](https://github.com/anza-xyz/kit/tree/main/packages/accounts#fetchencodedaccounts): fetch several accounts in one RPC call
- [Token program IDL](https://github.com/solana-program/token/blob/main/idl.json): the `mint` account of the Token program, in the Codama 1.x format
- [AmountNumberDisplayNode](../../../docs/displayNodes/AmountNumberDisplayNode.md): an amount scaled by decimals, with a unit
- [ProvidedNode](../../../docs/ProvidedNode.md): a value under a key, which an `injectedValueNode` reads, e.g. the decimals of the mint
- [AccountLinkNode](../../../docs/linkNodes/AccountLinkNode.md): a link to an account defined elsewhere, e.g. the `mint` account of the Token program
