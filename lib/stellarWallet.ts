/**
 * Browser-wallet payments for Stellar gifts via the Varial extension
 * (formerly Freighter; `@stellar/varial-sdk` replaces `@stellar/freighter-api`
 * and keeps working with existing Freighter installs).
 *
 * Both SDKs are loaded lazily so they stay out of the initial page bundle.
 */
import type { StellarGiftIntentResponse } from '@/lib/api/giftsApi';

export class WalletPaymentError extends Error {}

/** Map Horizon result codes to messages a sender can act on. */
function describeHorizonFailure(error: any, assetCode: string): string {
  const codes = error?.response?.data?.extras?.result_codes;
  const ops: string[] = codes?.operations || [];
  if (ops.includes('op_underfunded') || codes?.transaction === 'tx_insufficient_balance') {
    return `Your wallet doesn't have enough ${assetCode} (plus a little XLM for fees).`;
  }
  if (ops.includes('op_no_trust') || ops.includes('op_src_no_trust')) {
    return `Your wallet hasn't enabled ${assetCode} yet. Add the USDC asset in your wallet first.`;
  }
  if (ops.includes('op_no_destination')) {
    return "The speaker's Stellar account isn't activated, so it can't receive payments.";
  }
  if (codes?.transaction === 'tx_bad_seq') {
    return 'Your wallet sent another transaction at the same time. Please try again.';
  }
  return 'Stellar rejected the payment. Please try again.';
}

/** Return true if the Varial/Freighter extension is installed in this browser. */
export async function isBrowserWalletAvailable(): Promise<boolean> {
  try {
    const { isConnected } = await import('@stellar/varial-sdk');
    const res = await isConnected();
    return Boolean(res.isConnected) && !res.error;
  } catch {
    return false;
  }
}

/**
 * Build, sign (in the user's wallet) and submit the gift payment.
 * Returns the transaction hash once Horizon accepts it.
 */
export async function payGiftWithBrowserWallet(intent: StellarGiftIntentResponse): Promise<string> {
  const wallet = await import('@stellar/varial-sdk');

  const connected = await wallet.isConnected();
  if (!connected.isConnected) {
    throw new WalletPaymentError('Install the Varial (Freighter) browser extension to pay in one click.');
  }

  const access = await wallet.requestAccess();
  if (access.error || !access.address) {
    throw new WalletPaymentError('Wallet access was declined.');
  }
  const sender = access.address;

  const details = await wallet.getNetworkDetails();
  if (!details.error && details.networkPassphrase && details.networkPassphrase !== intent.network_passphrase) {
    const wanted = intent.network === 'testnet' ? 'Testnet' : 'Mainnet (Public)';
    throw new WalletPaymentError(`Your wallet is on a different network. Switch it to ${wanted} and try again.`);
  }

  const { Asset, Horizon, Memo, Operation, TransactionBuilder } = await import('@stellar/stellar-sdk');
  const server = new Horizon.Server(intent.horizon_url);

  let account;
  try {
    account = await server.loadAccount(sender);
  } catch (error: any) {
    if (error?.response?.status === 404) {
      throw new WalletPaymentError('Your Stellar account is not activated yet. Fund it with some XLM first.');
    }
    throw new WalletPaymentError('Could not reach the Stellar network. Please try again.');
  }

  const asset =
    intent.asset_code === 'USDC' && intent.asset_issuer
      ? new Asset('USDC', intent.asset_issuer)
      : Asset.native();

  if (!asset.isNative()) {
    const hasTrustline = account.balances.some(
      (b: any) => b.asset_code === 'USDC' && b.asset_issuer === intent.asset_issuer
    );
    if (!hasTrustline) {
      throw new WalletPaymentError("Your wallet hasn't enabled USDC yet. Add the USDC asset in your wallet first.");
    }
  }

  const fee = await server.fetchBaseFee().catch(() => 100);
  const tx = new TransactionBuilder(account, {
    fee: String(fee),
    networkPassphrase: intent.network_passphrase,
  })
    .addOperation(Operation.payment({ destination: intent.destination, asset, amount: intent.amount }))
    .addMemo(Memo.text(intent.memo))
    .setTimeout(180)
    .build();

  const signed = await wallet.signTransaction(tx.toXDR(), {
    networkPassphrase: intent.network_passphrase,
    address: sender,
  });
  if (signed.error || !signed.signedTxXdr) {
    throw new WalletPaymentError('The payment was not signed in your wallet.');
  }

  try {
    const result = await server.submitTransaction(
      TransactionBuilder.fromXDR(signed.signedTxXdr, intent.network_passphrase)
    );
    return result.hash;
  } catch (error: any) {
    throw new WalletPaymentError(describeHorizonFailure(error, intent.asset_code));
  }
}
