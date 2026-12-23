import type { StellarGiftIntentResponse, StellarNetwork } from '@/lib/api/giftsApi';

const PUBLIC_PASSPHRASE = 'Public Global Stellar Network ; September 2015';

/** stellar.expert link for a transaction on the given network. */
export function stellarExplorerTxUrl(txHash: string, network: StellarNetwork = 'public'): string {
  return `https://stellar.expert/explorer/${network === 'testnet' ? 'testnet' : 'public'}/tx/${txHash}`;
}

/**
 * Build a SEP-7 `web+stellar:pay` URI. Wallets assume mainnet when
 * `network_passphrase` is omitted, so it is included for non-public networks.
 */
export function buildStellarPayUri(intent: StellarGiftIntentResponse): string {
  const params = new URLSearchParams({
    destination: intent.destination,
    amount: intent.amount,
    memo: intent.memo,
    memo_type: 'MEMO_TEXT',
  });
  if (intent.asset_code === 'USDC' && intent.asset_issuer) {
    params.set('asset_code', 'USDC');
    params.set('asset_issuer', intent.asset_issuer);
  }
  if (intent.network_passphrase && intent.network_passphrase !== PUBLIC_PASSPHRASE) {
    params.set('network_passphrase', intent.network_passphrase);
  }
  // SEP-7 expects %20 rather than '+' for spaces.
  return `web+stellar:pay?${params.toString().replace(/\+/g, '%20')}`;
}

/** Pull the most useful message out of a DRF error response. */
export function extractApiError(error: any, fallback: string): string {
  const data = error?.response?.data;
  if (!data) return fallback;
  if (typeof data === 'string') return fallback;
  if (typeof data.detail === 'string') return data.detail;
  for (const value of Object.values(data)) {
    if (Array.isArray(value) && typeof value[0] === 'string') return value[0];
    if (typeof value === 'string') return value;
  }
  return fallback;
}
