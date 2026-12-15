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

const setSolAmounts = {
    from: 'codama#setNumberWrappersVisitor',
    args: [{ 'transfer_sol.amount': { kind: 'SolAmount' }, 'Config.max_transfer': { kind: 'SolAmount' } }],
};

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
