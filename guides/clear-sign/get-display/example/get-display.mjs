import { readFileSync } from 'node:fs';

import {
    createInstructionsBuilder,
    getDisplayAccountMap,
    getInstructionDisplay,
    getInstructionDisplayFromParsedInstruction,
} from '@codama/dynamic-instructions';
import { parseInstruction } from '@codama/dynamic-parsers';

// The Codama IDL of the program, with display nodes.
const root = JSON.parse(readFileSync('idl.json', 'utf8'));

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

// A mock of the RPC call, so that the example runs without an RPC node.
// The only account is the USDC mint: 82 bytes, with 6 decimals at byte 44 and the is_initialized flag at byte 45.
const mintData = new Uint8Array(82);
mintData[44] = 6;
mintData[45] = 1;
const chainAccounts = new Map([
    [
        usdc,
        {
            address: usdc,
            data: mintData,
            executable: false,
            exists: true,
            lamports: 1_461_600n,
            programAddress: 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA',
            space: 82n,
        },
    ],
]);
function fetchAccounts(addresses) {
    return Promise.resolve(addresses.map(address => chainAccounts.get(address) ?? { address, exists: false }));
}

// The display, with the decimals read from the mint account: "1.5 USDC".
const display = await getInstructionDisplay(root, instruction, { fetchAccounts, formatAddress });

// Without fetchAccounts, the decimals are unknown: the amount shows raw, and the sentence is null.
// Without formatAddress, addresses show as they are.
// For an instruction that the IDL cannot parse, e.g. of the System program, the display is null.
const displayWithoutMint = await getInstructionDisplay(root, instruction);

const systemTransfer = { programAddress: '11111111111111111111111111111111', data: new Uint8Array([2, 0, 0, 0]) };
const displayOfOtherProgram = await getInstructionDisplay(root, systemTransfer);

// Parse the instruction once, fetch its accounts, then get the display synchronously.
// The values equal those of `display`, but without formatAddress, addresses show in place of names.
const parsedInstruction = parseInstruction(root, instruction);
const accounts = await getDisplayAccountMap(root, parsedInstruction, fetchAccounts);
const displayFromParsed = getInstructionDisplayFromParsedInstruction(root, parsedInstruction, { accounts });

console.log(
    JSON.stringify(
        {
            transfer_tokens: display,
            transfer_tokens_without_mint: displayWithoutMint,
            other_program: displayOfOtherProgram,
            from_parsed: displayFromParsed,
        },
        null,
        4,
    ),
);
