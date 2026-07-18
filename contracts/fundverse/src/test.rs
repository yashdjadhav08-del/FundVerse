#![cfg(test)]

use crate::{FundVerseContract, FundVerseContractClient, Campaign, ContractError};
use soroban_sdk::{testutils::Address as _, token, Address, Env, String};

#[test]
fn test_crowdfunding_flow() {
    let env = Env::default();
    env.mock_all_auths();

    // 1. Generate test addresses
    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let donor = Address::generate(&env);

    // 2. Register mock stellar asset token
    let token_address = env.register_stellar_asset_contract(admin.clone());
    let token_client = token::Client::new(&env, &token_address);
    let token_admin_client = token::StellarAssetClient::new(&env, &token_address);

    // 3. Register our contract
    let contract_id = env.register_contract(None, FundVerseContract);
    let client = FundVerseContractClient::new(&env, &contract_id);

    // 4. Initialize contract
    client.initialize(&token_address);

    // Mint some tokens to donor using the StellarAssetClient
    token_admin_client.mint(&donor, &1_000_000);
    assert_eq!(token_client.balance(&donor), 1_000_000);

    // 5. Create a campaign
    let title = String::from_slice(&env, "Save the Forests");
    let description = String::from_slice(&env, "Plant trees globally");
    let category = String::from_slice(&env, "Environment");
    let goal = 500_000;
    let deadline = env.ledger().timestamp() + 3600; // 1 hour in future
    let image_url = String::from_slice(&env, "https://example.com/forests.jpg");

    let campaign_id = client.create_campaign(
        &creator,
        &title,
        &description,
        &category,
        &goal,
        &deadline,
        &image_url,
    );

    assert_eq!(campaign_id, 1);

    // Verify campaign details
    let campaign = client.get_campaign(&campaign_id);
    assert_eq!(campaign.id, 1);
    assert_eq!(campaign.owner, creator);
    assert_eq!(campaign.goal, goal);
    assert_eq!(campaign.deadline, deadline);
    assert_eq!(campaign.raised, 0);
    assert_eq!(campaign.withdrawable, 0);
    assert_eq!(campaign.closed, false);

    // 6. Donate to campaign
    let donation_amount = 200_000;
    client.donate(&donor, &campaign_id, &donation_amount);

    // Check balances
    assert_eq!(token_client.balance(&donor), 800_000);
    assert_eq!(token_client.balance(&contract_id), 200_000);

    // Verify updated campaign info
    let campaign = client.get_campaign(&campaign_id);
    assert_eq!(campaign.raised, donation_amount);
    assert_eq!(campaign.withdrawable, donation_amount);

    // Verify donor statistics after first donation
    assert_eq!(client.get_donor_total_donated(&donor), 200_000);
    assert_eq!(client.get_donor_donation(&donor, &campaign_id), 200_000);
    assert_eq!(client.get_donor_backed_campaigns(&donor), soroban_sdk::vec![&env, campaign_id]);

    // Let's donate another 300_000 to meet the goal (total 500_000)
    client.donate(&donor, &campaign_id, &300_000);
    let campaign = client.get_campaign(&campaign_id);
    assert_eq!(campaign.raised, 500_000);
    assert_eq!(campaign.withdrawable, 500_000);

    // Verify updated donor statistics
    assert_eq!(client.get_donor_total_donated(&donor), 500_000);
    assert_eq!(client.get_donor_donation(&donor, &campaign_id), 500_000);

    // Now goal is met. Owner should be able to withdraw.
    client.withdraw(&creator, &campaign_id);
    assert_eq!(token_client.balance(&creator), 500_000);
    assert_eq!(token_client.balance(&contract_id), 0);

    // Campaign should be closed and withdrawable reset to 0, but total raised stays 500_000
    let campaign = client.get_campaign(&campaign_id);
    assert_eq!(campaign.closed, true);
    assert_eq!(campaign.withdrawable, 0);
    assert_eq!(campaign.raised, 500_000);
}

#[test]
fn test_unauthorized_withdrawal() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let thief = Address::generate(&env);
    let donor = Address::generate(&env);

    let token_address = env.register_stellar_asset_contract(admin);
    let token_admin_client = token::StellarAssetClient::new(&env, &token_address);

    let contract_id = env.register_contract(None, FundVerseContract);
    let client = FundVerseContractClient::new(&env, &contract_id);
    client.initialize(&token_address);

    token_admin_client.mint(&donor, &1_000_000);

    let deadline = env.ledger().timestamp() + 3600;
    let campaign_id = client.create_campaign(
        &creator,
        &String::from_slice(&env, "Test"),
        &String::from_slice(&env, "Desc"),
        &String::from_slice(&env, "Cat"),
        &500_000,
        &deadline,
        &String::from_slice(&env, "Image"),
    );

    client.donate(&donor, &campaign_id, &500_000);

    // Try to withdraw as thief - this should return an error
    let res = client.try_withdraw(&thief, &campaign_id);
    assert!(res.is_err());
}

#[test]
fn test_withdrawal_fails_before_completion() {
    let env = Env::default();
    env.mock_all_auths();

    let admin = Address::generate(&env);
    let creator = Address::generate(&env);
    let donor = Address::generate(&env);

    let token_address = env.register_stellar_asset_contract(admin);
    let token_admin_client = token::StellarAssetClient::new(&env, &token_address);

    let contract_id = env.register_contract(None, FundVerseContract);
    let client = FundVerseContractClient::new(&env, &contract_id);
    client.initialize(&token_address);

    token_admin_client.mint(&donor, &1_000_000);

    let deadline = env.ledger().timestamp() + 3600;
    let campaign_id = client.create_campaign(
        &creator,
        &String::from_slice(&env, "Test"),
        &String::from_slice(&env, "Desc"),
        &String::from_slice(&env, "Cat"),
        &500_000,
        &deadline,
        &String::from_slice(&env, "Image"),
    );

    client.donate(&donor, &campaign_id, &100_000);

    // Try to withdraw before goal met or deadline passed - this should return an error
    let res = client.try_withdraw(&creator, &campaign_id);
    assert!(res.is_err());
}
