import { apiClient } from './base';

export interface WalletBalances {
  XLM: string;
  USDC: string;
}

export type StellarNetwork = 'public' | 'testnet';

export interface SpeakerGiftOptions {
  accepts_gifts: boolean;
  accepts_xlm: boolean;
  accepts_usdc: boolean;
  accepts_mobile_money: boolean;
  network: StellarNetwork;
}

export interface SpeakerWalletResponse {
  id?: string;
  public_key?: string | null;
  wallet?: null;
  wallet_provider?: 'external' | 'managed';
  is_funded?: boolean;
  usdc_trustline_enabled?: boolean;
  verified_at?: string | null;
  balances: WalletBalances;
  network?: StellarNetwork;
}

export interface StellarGiftIntentPayload {
  speaker_slug: string;
  talk_id?: string | null;
  asset_code: 'USDC' | 'XLM';
  amount: string;
  sender_name?: string;
  message?: string;
}

export interface StellarGiftIntentResponse {
  gift_id: string;
  destination: string;
  asset_code: 'USDC' | 'XLM';
  asset_issuer: string | null;
  amount: string;
  memo: string;
  network: StellarNetwork;
  network_passphrase: string;
  horizon_url: string;
}

export interface MobileMoneyGiftIntentResponse {
  gift_id: string;
  interactive_url: string;
  asset_code: 'USDC' | 'XLM';
  amount: string;
  memo: string;
  network: StellarNetwork;
  /** True when running against Stellar's test anchor (no real money). */
  test_mode: boolean;
}

export interface StellarGiftVerifyPayload {
  gift_id: string;
  tx_hash: string;
}

export interface SpeakerGiftItem {
  id: string;
  speaker: string;
  talk: string | null;
  talk_topic: string | null;
  sender_name: string;
  message: string;
  payment_method: 'stellar_direct' | 'seevcash_momo' | 'anchor_sep24';
  asset_code: 'USDC' | 'XLM';
  amount: string;
  fiat_amount: string | null;
  fiat_currency: string;
  tx_hash: string | null;
  memo: string;
  status: 'pending' | 'processing' | 'completed' | 'failed';
  created_at: string;
}

export interface SpeakerGiftsListResponse {
  results: SpeakerGiftItem[];
  count?: number;
  summary: WalletBalances;
}

export const giftsApi = {
  async getWallet(): Promise<SpeakerWalletResponse> {
    const response = await apiClient.get<SpeakerWalletResponse>('/gifts/wallet/');
    return response.data;
  },

  async updateWallet(publicKey: string): Promise<SpeakerWalletResponse> {
    const response = await apiClient.put<SpeakerWalletResponse>('/gifts/wallet/', {
      public_key: publicKey.trim(),
    });
    return response.data;
  },

  async createStellarIntent(payload: StellarGiftIntentPayload): Promise<StellarGiftIntentResponse> {
    const response = await apiClient.post<StellarGiftIntentResponse>('/gifts/stellar/intent/', payload);
    return response.data;
  },

  async createMobileMoneyIntent(payload: StellarGiftIntentPayload): Promise<MobileMoneyGiftIntentResponse> {
    const response = await apiClient.post<MobileMoneyGiftIntentResponse>('/gifts/momo/intent/', payload);
    return response.data;
  },

  async verifyStellarGift(payload: StellarGiftVerifyPayload): Promise<SpeakerGiftItem> {
    const response = await apiClient.post<SpeakerGiftItem>('/gifts/stellar/verify/', payload);
    return response.data;
  },

  async checkStellarGiftStatus(giftId: string): Promise<SpeakerGiftItem> {
    const response = await apiClient.get<SpeakerGiftItem>(`/gifts/stellar/status/${giftId}/`);
    return response.data;
  },

  async getSpeakerGiftOptions(speakerSlug: string): Promise<SpeakerGiftOptions> {
    const response = await apiClient.get<SpeakerGiftOptions>(
      `/gifts/stellar/speakers/${encodeURIComponent(speakerSlug)}/`
    );
    return response.data;
  },

  async getMyGifts(): Promise<SpeakerGiftsListResponse> {
    const response = await apiClient.get<SpeakerGiftsListResponse>('/gifts/me/');
    return response.data;
  },
};
