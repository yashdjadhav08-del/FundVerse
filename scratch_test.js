import fetch from "node-fetch";
import { xdr, scValToNative } from "@stellar/stellar-sdk";

const CONTRACT_ID = "CDXRHK37VRIOAXAGNNXPYOI5OWKGCOD6XCLWMK2HDERJ7U6DRYG4KUZT";

// Memory cache for ledger transactions to prevent duplicate requests
const ledgerCache = new Map();

async function getTxInfoForEvent(eventId) {
  const opId = BigInt(eventId.split("-")[0]);
  const ledgerSeq = Number(opId / 4294967296n);
  const targetTxIndex = Number((opId % 4294967296n) / 4096n);

  if (!ledgerCache.has(ledgerSeq)) {
    try {
      const url = `https://horizon-testnet.stellar.org/ledgers/${ledgerSeq}/transactions`;
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        ledgerCache.set(ledgerSeq, data._embedded.records);
      } else {
        ledgerCache.set(ledgerSeq, []);
      }
    } catch (e) {
      ledgerCache.set(ledgerSeq, []);
    }
  }

  const txs = ledgerCache.get(ledgerSeq) || [];
  const matchedTx = txs.find(tx => {
    const pt = BigInt(tx.paging_token);
    const txIndex = Number((pt % 4294967296n) / 4096n);
    return txIndex === targetTxIndex;
  });

  return matchedTx ? { timestamp: matchedTx.created_at, txHash: matchedTx.hash } : null;
}

async function main() {
  const url = `https://api.stellar.expert/explorer/testnet/contract/${CONTRACT_ID}/events?limit=200`;
  const res = await fetch(url);
  const data = await res.json();
  const rawEvents = data._embedded.records;
  console.log(`Fetched ${rawEvents.length} events from Stellar Expert.`);

  const decodedEvents = [];

  for (const rawEvt of rawEvents) {
    try {
      const topics = rawEvt.topicsXdr.map(x => scValToNative(xdr.ScVal.fromXDR(x, "base64")));
      const value = scValToNative(xdr.ScVal.fromXDR(rawEvt.bodyXdr, "base64"));
      
      const eventTypeSymbol = topics[0];
      const campaignId = Number(topics[1]);

      const txInfo = await getTxInfoForEvent(rawEvt.id);

      decodedEvents.push({
        id: rawEvt.id,
        type: eventTypeSymbol,
        campaignId,
        timestamp: txInfo ? txInfo.timestamp : new Date(rawEvt.ts * 1000).toISOString(),
        txHash: txInfo ? txInfo.txHash : "Unknown",
        value,
        topics,
      });
    } catch (e) {
      console.error(`Decode failed for event ${rawEvt.id}:`, e.message);
    }
  }

  // Group events by campaignId and print as structured JSON so we can copy-paste them easily
  const grouped = {};
  for (const de of decodedEvents) {
    if (!grouped[de.campaignId]) grouped[de.campaignId] = [];
    grouped[de.campaignId].push({
      id: de.id,
      type: de.type,
      campaignId: de.campaignId,
      ledgerClosedAt: de.timestamp,
      txHash: de.txHash,
      data: de.type === "CampaignCreated" ? { title: de.value[0], goal: stroopsToXlm(de.value[1]), deadline: Number(de.value[2]), owner: de.topics[2] }
          : de.type === "DonationReceived" ? { amount: stroopsToXlm(de.value), donor: de.topics[2] }
          : de.type === "FundsWithdrawn" ? { amount: stroopsToXlm(de.value), owner: de.topics[2] }
          : { owner: de.topics[2] }
    });
  }

  console.log("\nJSON representation for sandbox mock fallback:");
  console.log(JSON.stringify(grouped, null, 2));
}

main();
