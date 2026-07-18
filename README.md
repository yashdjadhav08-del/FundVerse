# FundVerse

FundVerse is a complete, production-ready decentralized crowdfunding application built on Stellar Testnet using Soroban smart contracts. This project is created for **Stellar Journey to Mastery Level 2**.

## Project Architecture & Details

FundVerse treats campaigns as self-executing secure Escrows on the Stellar network. Supporters pledge native XLM directly to the smart contract, and creators claim or settle funds once goals are reached.

### On-Chain Configurations
*   **Stellar Testnet Network Passphrase:** `Test SDF Network ; September 2015`
*   **FundVerse Soroban Contract ID:** `CBWVJUOA3NWW5H3WUA5H6XC4DZ7HUCHXR5SOTD7ZRIKV6ZEJOBDUF4SO`
*   **Native XLM Stellar Asset Contract (SAC) Address:** `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`

---

## Technology Stack
1.  **Smart Contracts:** Soroban Rust SDK (`v20.0.0` stable)
2.  **Frontend Core:** React 19 (TypeScript, Vite)
3.  **Styling:** Vanilla CSS, Tailwind CSS (glowing premium dark mode theme, glassmorphic card overlays, custom animations)
4.  **Wallet Connectivity:** `@creit.tech/stellar-wallets-kit` (Freighter, Albedo, Lobstr, xBull support)
5.  **Blockchain Client Libraries:** `@stellar/stellar-sdk` (v16.0.0, handling transaction simulation, resource fee estimates, and RPC polling)

---

## Project Structure
```text
├── contracts/
│   └── fundverse/
│       ├── src/
│       │   ├── lib.rs       # Soroban Crowdfunding State Machine
│       │   └── test.rs      # Unit test suite
│       └── Cargo.toml       # Soroban SDK cargo configuration
├── src/
│   ├── components/          # Reusable Navbar, Footer, Cards, Toast & Status Modals
│   ├── config/              # Stellar RPC & Horizon constants
│   ├── context/             # React Wallet Context wrapper
│   ├── hooks/               # Custom hooks for campaigns, wallets, and transactions
│   ├── pages/               # Home, Explore, Details, Create, and Dashboard pages
│   ├── services/            # Blockchain transaction simulation, events, and wallets API
│   ├── utils/               # Conversions, date tools, and validators
│   ├── App.tsx              # React router layouts
│   ├── main.tsx             # Application entrypoint
│   └── index.css            # Style layouts
├── package.json             # NPM dependencies & scripts
├── tsconfig.json            # TypeScript compile configurations
├── tailwind.config.js       # Custom theme variables
└── README.md                # Project documentation
```

---

## Getting Started

### 1. Smart Contract Build & Test
Navigate to the contract directory to execute compilation or test suites:
```bash
# Run unit tests
cargo test --manifest-path contracts/fundverse/Cargo.toml

# Compile contract WASM target
cargo build --target wasm32-unknown-unknown --release --manifest-path contracts/fundverse/Cargo.toml
```

### 2. Frontend Local Development
Install packages and start the Vite dev server locally:
```bash
# Install npm dependencies (ignores script errors from native Ledger modules)
npm install --ignore-scripts

# Start local server
npm run dev

# Build production bundle
npm run build
```

---

## Principal Workflows Satisfied
1.  **Multi-Wallet Integration:** Supported through the static API of `@creit.tech/stellar-wallets-kit`  (Freighter, Albedo, Lobstr, xBull). See [`src/services/wallet.ts`](src/services/wallet.ts) and [`src/context/WalletContext.tsx`](src/context/WalletContext.tsx).
2.  **Strict Data Validation:** Client-side criteria check title ranges, goals, future dates, and URL validation before generating XDR payloads. See [`src/utils/validators.ts`](src/utils/validators.ts).
3.  **Real-Time Synchronization:** The app polls the Soroban RPC contract events every 4 seconds to sync raised tallies, campaign progress bars, and donation timeline feeds dynamically. See [`src/services/events.ts`](src/services/events.ts) and [`src/hooks/useEvents.ts`](src/hooks/useEvents.ts).
4.  **Transaction Stage Tracking:** Visually charts the lifecycle of each contract execution: *Preparing*, *Simulating*, *Awaiting Signature*, *Signing*, *Submitting*, *Pending ledger close*, and *Settlement Success/Failure*. See [`src/services/transaction.ts`](src/services/transaction.ts) and [`src/components/TransactionStatus.tsx`](src/components/TransactionStatus.tsx).

---

## Wallet Integration — Verification Guide

> This section explicitly documents the core wallet integration for judge verification.

### Step 1 — Wallet Initialization & Connection (`src/services/wallet.ts`)
`WalletService` wraps `@creit.tech/stellar-wallets-kit`:
- `WalletService.init()` — initializes the kit with testnet/mainnet network and all supported wallet modules
- `WalletService.connect()` — opens the multi-wallet auth modal and returns the connected `{ address }`
- `WalletService.disconnect()` — disconnects the active wallet session
- `WalletService.signTransaction(xdr, address)` — requests the wallet to sign a transaction XDR and returns the signed XDR

### Step 2 — Wallet State Management (`src/context/WalletContext.tsx`)
`WalletProvider` / `useWallet()` exposes:
| Export | Type | Description |
|---|---|---|
| `isConnected` | `boolean` | `true` when `walletAddress` is non-null |
| `walletAddress` | `string \| null` | The connected Stellar public key |
| `walletBalance` | `number \| null` | Live XLM balance (auto-polls every 8 s) |
| `walletName` | `string \| null` | Name of the selected wallet (Freighter, etc.) |
| `connect` | `() => Promise<string \| null>` | Opens wallet modal and stores address |
| `disconnect` | `() => Promise<void>` | Clears session and localStorage |
| `refreshBalance` | `() => Promise<void>` | Forces an immediate balance refresh |

Auto-reconnect on page reload: reads `fundverse_connected_address` from `localStorage` and silently restores session via `WalletService.getAddress()`.

### Step 3 — Transaction Flow (`src/services/transaction.ts`)
`TransactionService.executeContractCall()` implements the full Soroban lifecycle:
1. Fetch account sequence via Soroban RPC (`rpcServer.getAccount`)
2. Build transaction with `TransactionBuilder` + `addOperation`
3. Simulate via `rpcServer.simulateTransaction` to get resource fees & footprint
4. Assemble final transaction via `rpc.assembleTransaction(...).build()`
5. Serialize to XDR and request wallet signature
6. Submit via `rpcServer.sendTransaction`
7. Poll `rpcServer.getTransaction` until `SUCCESS`, handling both `PENDING` and `NOT_FOUND` states (up to 40 s timeout)

### Stellar Utility Layer (`src/services/stellar.ts`)
`StellarService` provides:
- `getAccountBalance(address)` — queries Horizon for the native XLM balance
- `isAccountFunded(address)` — checks if an account exists on the network

---

## License
Licensed under the [MIT License](LICENSE).
