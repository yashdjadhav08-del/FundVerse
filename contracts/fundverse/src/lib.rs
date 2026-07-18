#![no_std]
use soroban_sdk::{
    contract, contractimpl, contracttype, contracterror, symbol_short, Address, Env, String, Vec,
    token
};

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Campaign {
    pub id: u32,
    pub owner: Address,
    pub title: String,
    pub description: String,
    pub category: String,
    pub goal: i128,        // Goal amount in stroops (1 XLM = 10,000,000 stroops)
    pub deadline: u64,     // Unix timestamp in seconds
    pub image_url: String,
    pub raised: i128,      // Amount raised so far in stroops (total)
    pub withdrawable: i128, // Amount currently held in contract, ready to be withdrawn
    pub closed: bool,
}

#[contracttype]
#[derive(Clone)]
pub enum DataKey {
    Token,
    CampaignCount,
    Campaign(u32),
    DonorTotalDonated(Address),
    DonorDonation(Address, u32),
    DonorBackedCampaigns(Address),
}

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq, PartialOrd, Ord)]
#[repr(u32)]
pub enum ContractError {
    AlreadyInitialized = 1,
    InvalidGoal = 2,
    InvalidDeadline = 3,
    CampaignNotFound = 4,
    CampaignClosed = 5,
    DeadlinePassed = 6,
    TokenNotInitialized = 7,
    UnauthorizedWithdrawal = 8,
    NoFundsAvailable = 9,
    WithdrawalConditionsNotMet = 10,
    AlreadyClosed = 11,
    InvalidAmount = 12,
}

#[contract]
pub struct FundVerseContract;

#[contractimpl]
impl FundVerseContract {
    /// Initialize the contract with the native token (XLM) contract address
    pub fn initialize(env: Env, token: Address) -> Result<(), ContractError> {
        if env.storage().instance().has(&DataKey::Token) {
            return Err(ContractError::AlreadyInitialized);
        }
        env.storage().instance().set(&DataKey::Token, &token);
        Ok(())
    }

    /// Create a new crowdfunding campaign
    pub fn create_campaign(
        env: Env,
        owner: Address,
        title: String,
        description: String,
        category: String,
        goal: i128,
        deadline: u64,
        image_url: String,
    ) -> Result<u32, ContractError> {
        owner.require_auth();

        if goal <= 0 {
            return Err(ContractError::InvalidGoal);
        }

        let current_time = env.ledger().timestamp();
        if deadline <= current_time {
            return Err(ContractError::InvalidDeadline);
        }

        let mut count: u32 = env.storage().instance().get(&DataKey::CampaignCount).unwrap_or(0);
        count += 1;

        let campaign = Campaign {
            id: count,
            owner: owner.clone(),
            title: title.clone(),
            description,
            category,
            goal,
            deadline,
            image_url,
            raised: 0,
            withdrawable: 0,
            closed: false,
        };

        env.storage().instance().set(&DataKey::Campaign(count), &campaign);
        env.storage().instance().set(&DataKey::CampaignCount, &count);

        // Extend TTL to keep contract data active
        env.storage().instance().extend_ttl(10000, 50000);

        // Emit CampaignCreated event
        env.events().publish(
            (symbol_short!("created"), count, owner),
            (title, goal, deadline),
        );

        Ok(count)
    }

    /// Donate XLM to a campaign
    pub fn donate(env: Env, donor: Address, campaign_id: u32, amount: i128) -> Result<(), ContractError> {
        donor.require_auth();

        if amount <= 0 {
            return Err(ContractError::InvalidAmount);
        }

        let campaign_key = DataKey::Campaign(campaign_id);
        let mut campaign: Campaign = match env.storage().instance().get(&campaign_key) {
            Some(c) => c,
            None => return Err(ContractError::CampaignNotFound),
        };

        if campaign.closed {
            return Err(ContractError::CampaignClosed);
        }

        let current_time = env.ledger().timestamp();
        if current_time >= campaign.deadline {
            return Err(ContractError::DeadlinePassed);
        }

        // Fetch token address and transfer from donor to contract
        let token_addr: Address = match env.storage().instance().get(&DataKey::Token) {
            Some(t) => t,
            None => return Err(ContractError::TokenNotInitialized),
        };

        let token_client = token::Client::new(&env, &token_addr);
        token_client.transfer(&donor, &env.current_contract_address(), &amount);

        // Update raised and withdrawable amounts
        campaign.raised += amount;
        campaign.withdrawable += amount;
        env.storage().instance().set(&campaign_key, &campaign);

        // Update donor totals on-chain
        let total_key = DataKey::DonorTotalDonated(donor.clone());
        let mut total_donated: i128 = env.storage().instance().get(&total_key).unwrap_or(0);
        total_donated += amount;
        env.storage().instance().set(&total_key, &total_donated);

        let donation_key = DataKey::DonorDonation(donor.clone(), campaign_id);
        let mut donation: i128 = env.storage().instance().get(&donation_key).unwrap_or(0);
        donation += amount;
        env.storage().instance().set(&donation_key, &donation);

        let backed_key = DataKey::DonorBackedCampaigns(donor.clone());
        let mut backed: Vec<u32> = env.storage().instance().get(&backed_key).unwrap_or(Vec::new(&env));
        if !backed.contains(campaign_id) {
            backed.push_back(campaign_id);
            env.storage().instance().set(&backed_key, &backed);
        }

        // Extend TTL
        env.storage().instance().extend_ttl(10000, 50000);

        // Emit DonationReceived event
        env.events().publish(
            (symbol_short!("donate"), campaign_id, donor),
            amount,
        );

        Ok(())
    }

    /// Withdraw funds from a completed or successful campaign
    pub fn withdraw(env: Env, owner: Address, campaign_id: u32) -> Result<(), ContractError> {
        owner.require_auth();

        let campaign_key = DataKey::Campaign(campaign_id);
        let mut campaign: Campaign = match env.storage().instance().get(&campaign_key) {
            Some(c) => c,
            None => return Err(ContractError::CampaignNotFound),
        };

        if campaign.owner != owner {
            return Err(ContractError::UnauthorizedWithdrawal);
        }

        if campaign.withdrawable <= 0 {
            return Err(ContractError::NoFundsAvailable);
        }

        let current_time = env.ledger().timestamp();
        let goal_reached = campaign.raised >= campaign.goal;
        let deadline_passed = current_time >= campaign.deadline;

        // Allow withdrawal if either the goal is reached or deadline has passed
        if !goal_reached && !deadline_passed {
            return Err(ContractError::WithdrawalConditionsNotMet);
        }

        // Fetch token address and transfer raised funds to owner
        let token_addr: Address = match env.storage().instance().get(&DataKey::Token) {
            Some(t) => t,
            None => return Err(ContractError::TokenNotInitialized),
        };

        let token_client = token::Client::new(&env, &token_addr);
        let withdrawal_amount = campaign.withdrawable;
        
        token_client.transfer(&env.current_contract_address(), &campaign.owner, &withdrawal_amount);

        // Reset withdrawable funds in contract to prevent double withdrawals, but keep total raised permanently
        campaign.withdrawable = 0;
        campaign.closed = true;
        env.storage().instance().set(&campaign_key, &campaign);

        // Emit FundsWithdrawn event
        env.events().publish(
            (symbol_short!("withdraw"), campaign_id, owner),
            withdrawal_amount,
        );

        Ok(())
    }

    /// Close a campaign manually
    pub fn close_campaign(env: Env, owner: Address, campaign_id: u32) -> Result<(), ContractError> {
        owner.require_auth();

        let campaign_key = DataKey::Campaign(campaign_id);
        let mut campaign: Campaign = match env.storage().instance().get(&campaign_key) {
            Some(c) => c,
            None => return Err(ContractError::CampaignNotFound),
        };

        if campaign.owner != owner {
            return Err(ContractError::UnauthorizedWithdrawal);
        }

        if campaign.closed {
            return Err(ContractError::AlreadyClosed);
        }

        campaign.closed = true;
        env.storage().instance().set(&campaign_key, &campaign);

        // Emit CampaignClosed event
        env.events().publish(
            (symbol_short!("closed"), campaign_id, owner),
            (),
        );

        Ok(())
    }

    /// Retrieve campaign details by ID
    pub fn get_campaign(env: Env, campaign_id: u32) -> Result<Campaign, ContractError> {
        let campaign_key = DataKey::Campaign(campaign_id);
        match env.storage().instance().get(&campaign_key) {
            Some(c) => Ok(c),
            None => Err(ContractError::CampaignNotFound),
        }
    }

    /// Get list of campaigns with optional pagination
    pub fn get_campaigns(env: Env, from: u32, limit: u32) -> Vec<Campaign> {
        let count: u32 = env.storage().instance().get(&DataKey::CampaignCount).unwrap_or(0);
        let mut campaigns = Vec::new(&env);

        let start = if from == 0 { 1 } else { from };
        if start > count {
            return campaigns;
        }

        let end = (start + limit - 1).min(count);
        for i in start..=end {
            let campaign_key = DataKey::Campaign(i);
            if let Some(campaign) = env.storage().instance().get::<DataKey, Campaign>(&campaign_key) {
                campaigns.push_back(campaign);
            }
        }

        campaigns
    }

    /// Get total amount donated by a specific address in stroops
    pub fn get_donor_total_donated(env: Env, donor: Address) -> i128 {
        let total_key = DataKey::DonorTotalDonated(donor);
        env.storage().instance().get(&total_key).unwrap_or(0)
    }

    /// Get amount donated by a specific address to a campaign in stroops
    pub fn get_donor_donation(env: Env, donor: Address, campaign_id: u32) -> i128 {
        let donation_key = DataKey::DonorDonation(donor, campaign_id);
        env.storage().instance().get(&donation_key).unwrap_or(0)
    }

    /// Get campaign IDs backed by a specific address
    pub fn get_donor_backed_campaigns(env: Env, donor: Address) -> Vec<u32> {
        let backed_key = DataKey::DonorBackedCampaigns(donor);
        env.storage().instance().get(&backed_key).unwrap_or(Vec::new(&env))
    }
}

mod test;
