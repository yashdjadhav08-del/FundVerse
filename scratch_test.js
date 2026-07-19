import { rpc } from "@stellar/stellar-sdk";

const rpcServer = new rpc.Server("https://soroban-testnet.stellar.org");
const CONTRACT_ID = "CDXRHK37VRIOAXAGNNXPYOI5OWKGCOD6XCLWMK2HDERJ7U6DRYG4KUZT";

async function main() {
  const latest = await rpcServer.getLatestLedger();
  console.log("Latest ledger:", latest.sequence);

  // Try ALL events from beginning of retained history (~30k ledgers)
  const startLedger = Math.max(1, latest.sequence - 30000);
  try {
    const response = await rpcServer.getEvents({
      filters: [{ contractIds: [CONTRACT_ID] }],
      startLedger,
      limit: 200
    });
    const count = response.events?.length ?? 0;
    console.log(`Events from ledger ${startLedger}: ${count} events`);
    for (const e of (response.events ?? [])) {
      console.log(`  ledger=${e.ledger}, closedAt=${e.ledgerClosedAt}, id=${e.id}`);
    }
  } catch(err) {
    console.log(`Query error:`, err.message);
    // Try finding the oldest retained ledger
    const oldestResp = await rpcServer.getLatestLedger();
    console.log("Oldest retained ledger might be around:", oldestResp.sequence - 30000);
  }
}

main().catch(console.error);
