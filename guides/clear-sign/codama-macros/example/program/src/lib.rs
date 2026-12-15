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
}

#[derive(CodamaType)]
pub struct Config {
    #[codama(display(label = "Fee (bps)"))]
    pub fee_bps: u16,
    #[codama(type = fixed_point(integer(u64), scale = 9, unit = "SOL"))]
    #[codama(display(label = "Max transfer"))]
    pub max_transfer: u64,
}
