import { readFileSync } from 'node:fs';

import { createInstructionsBuilder, getInstructionDisplay } from '@codama/dynamic-instructions';

const root = JSON.parse(readFileSync('idl.json', 'utf8'));

const alice = '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';
const bob = '8qbHbw2BbbTHBW1sbeqakYXVKRQM8Ne7pLK7m6CVfeR';
const config = 'CktRuQ2mttgRGkXJtyksdKHjUdc2C4TgDzyB98oEzy8';
const names = new Map([
    [alice, 'Alice'],
    [bob, 'Bob'],
    [config, 'Payments config'],
]);

async function getDisplay(identifier, input) {
    const instructionNode = root.program.instructions.find(instruction => instruction.identifier === identifier);
    const instruction = await createInstructionsBuilder([root, root.program, instructionNode])(input);
    return await getInstructionDisplay(root, instruction, { formatAddress: address => names.get(address) ?? address });
}

const displays = {
    transfer_sol: await getDisplay('transfer_sol', {
        accounts: { destination: bob, source: alice },
        data: { amount: 1_500_000_000n },
    }),
    update_config: await getDisplay('update_config', {
        accounts: { admin: alice, config },
        data: { bump: 254, config: { fee_bps: 25, max_transfer: 10_000_000_000n } },
    }),
};
console.log(JSON.stringify(displays, null, 4));
