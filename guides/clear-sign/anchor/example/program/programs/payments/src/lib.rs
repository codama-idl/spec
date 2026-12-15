use anchor_lang::prelude::*;
use anchor_lang::system_program;

declare_id!("4Xzz4Ve6Mz2sBm6Uxy5kGr8DERuTejj3GXUh33ei8hUP");

#[program]
pub mod payments {
    use super::*;

    pub fn transfer_sol(ctx: Context<TransferSol>, amount: u64) -> Result<()> {
        let accounts = system_program::Transfer {
            from: ctx.accounts.source.to_account_info(),
            to: ctx.accounts.destination.to_account_info(),
        };
        let cpi_context = CpiContext::new(ctx.accounts.system_program.key(), accounts);
        system_program::transfer(cpi_context, amount)
    }

    pub fn update_config(ctx: Context<UpdateConfig>, bump: u8, config: Config) -> Result<()> {
        let _ = bump;
        ctx.accounts.config.config = config;
        Ok(())
    }
}

#[derive(Accounts)]
pub struct TransferSol<'info> {
    #[account(mut)]
    pub source: Signer<'info>,
    /// CHECK: any account can receive SOL.
    #[account(mut)]
    pub destination: UncheckedAccount<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(bump: u8)]
pub struct UpdateConfig<'info> {
    #[account(mut, seeds = [b"config"], bump = bump, has_one = admin)]
    pub config: Account<'info, ConfigAccount>,
    pub admin: Signer<'info>,
}

#[account]
pub struct ConfigAccount {
    pub admin: Pubkey,
    pub config: Config,
}

#[derive(AnchorSerialize, AnchorDeserialize, Clone)]
pub struct Config {
    pub fee_bps: u16,
    pub max_transfer: u64,
}
