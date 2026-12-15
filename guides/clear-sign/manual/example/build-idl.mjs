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

const root = rootNode(
    programNode({
        identifier: 'payments',
        publicKey: 'Pay1111111111111111111111111111111111111111',
        instructions: [transferSol, updateConfig],
        definedTypes: [config],
    }),
);

writeFileSync('idl.json', createFromRoot(root).getJson());
