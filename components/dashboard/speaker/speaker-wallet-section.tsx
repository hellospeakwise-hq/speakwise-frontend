"use client"

import { useCallback, useEffect, useState } from "react"
import { toast } from "sonner"
import {
  StellarIcon,
  CheckCircle2,
  AlertTriangle,
  ArrowUpRight,
  RefreshCw,
  Copy,
  Check,
  Gift,
} from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { giftsApi, type SpeakerGiftItem, type SpeakerGiftsListResponse, type SpeakerWalletResponse } from "@/lib/api/giftsApi"
import { extractApiError, stellarExplorerTxUrl } from "@/lib/stellar"

export function SpeakerWalletSection() {
  const [wallet, setWallet] = useState<SpeakerWalletResponse | null>(null)
  const [gifts, setGifts] = useState<SpeakerGiftItem[]>([])
  const [giftCount, setGiftCount] = useState(0)
  const [summary, setSummary] = useState<{ USDC: string; XLM: string }>({
    USDC: "0.0000000",
    XLM: "0.0000000",
  })
  const [publicKeyInput, setPublicKeyInput] = useState("")
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [copied, setCopied] = useState(false)

  const loadData = useCallback(async () => {
    try {
      setLoading(true)
      const [walletData, giftsData] = await Promise.all([
        giftsApi.getWallet(),
        giftsApi.getMyGifts().catch((): SpeakerGiftsListResponse => ({ results: [], count: 0, summary: { USDC: "0.0000000", XLM: "0.0000000" } })),
      ])
      setWallet(walletData)
      setPublicKeyInput(walletData.public_key || "")
      setGifts(giftsData.results || [])
      setGiftCount(giftsData.count ?? (giftsData.results || []).length)
      if (giftsData.summary) {
        setSummary(giftsData.summary)
      }
    } catch (error) {
      console.error("Failed to load speaker wallet:", error)
      toast.error("Could not load Stellar wallet details.")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadData()
  }, [loadData])

  const handleSaveWallet = async (e: React.FormEvent) => {
    e.preventDefault()
    const trimmed = publicKeyInput.trim()
    if (!trimmed.startsWith("G") || trimmed.length !== 56) {
      toast.error("Enter a valid 56-character Stellar public address starting with 'G'.")
      return
    }

    try {
      setSaving(true)
      const updated = await giftsApi.updateWallet(trimmed)
      setWallet(updated)
      setPublicKeyInput(updated.public_key || trimmed)
      toast.success("Stellar gift wallet saved!")
    } catch (error: any) {
      toast.error(extractApiError(error, "Failed to save Stellar wallet."))
    } finally {
      setSaving(false)
    }
  }

  const copyAddress = () => {
    if (!wallet?.public_key) return
    navigator.clipboard.writeText(wallet.public_key)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  if (loading) {
    return (
      <div className="space-y-5">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 h-72 animate-pulse rounded-3xl bg-muted" />
          <div className="lg:col-span-7 h-72 animate-pulse rounded-3xl bg-muted" />
        </div>
        <div className="h-52 animate-pulse rounded-3xl bg-muted" />
      </div>
    )
  }

  const hasWallet = Boolean(wallet?.public_key)
  const readinessScore = !hasWallet ? 0 : !wallet?.is_funded ? 35 : !wallet?.usdc_trustline_enabled ? 70 : 100
  const totalSegments = 14
  const filledSegments = Math.round((readinessScore / 100) * totalSegments)

  const assetTiles = [
    {
      label: "USDC Balance",
      value: `${Number(wallet?.balances?.USDC || 0).toFixed(2)}`,
      unit: "USDC",
      accent: "bg-emerald-400",
    },
    {
      label: "XLM Balance",
      value: `${Number(wallet?.balances?.XLM || 0).toFixed(2)}`,
      unit: "XLM",
      accent: "bg-orange-400",
    },
    {
      label: "Gifts (USDC)",
      value: `${Number(summary.USDC).toFixed(2)}`,
      unit: "USDC",
      accent: "bg-amber-400",
    },
    {
      label: "Gifts (XLM)",
      value: `${Number(summary.XLM).toFixed(2)}`,
      unit: "XLM",
      accent: "bg-sky-400",
    },
  ]

  return (
    <div className="space-y-5">
      {/* ── TOP BENTO ROW ─────────────────────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Left 5 cols: Portfolio-style Balances & 2x2 Asset Tiles */}
        <div className="lg:col-span-5 rounded-3xl border border-border/70 bg-card dark:bg-[#111115] p-6 flex flex-col justify-between gap-6">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="text-xs font-medium text-muted-foreground">Wallet Performance</p>
              <div className="flex items-center gap-2.5 mt-1.5">
                <span className="text-3xl font-bold tracking-tight tabular-nums">
                  {Number(wallet?.balances?.USDC || 0).toFixed(2)}
                </span>
                <span className="text-sm font-medium text-muted-foreground">USDC</span>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                    hasWallet && wallet?.is_funded
                      ? "bg-emerald-500/15 text-emerald-500"
                      : "bg-amber-500/15 text-amber-500"
                  }`}
                >
                  {hasWallet && wallet?.is_funded ? "Active" : "Setup"}
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={loadData}
              title="Refresh balances"
              className="h-9 w-9 rounded-full border border-border/70 bg-muted/40 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          {/* 2x2 Mini Asset Tiles (FinPoint style) */}
          <div className="grid grid-cols-2 gap-3">
            {assetTiles.map((tile) => (
              <div
                key={tile.label}
                className="rounded-2xl border border-border/50 bg-muted/30 dark:bg-[#18181D] p-3.5 space-y-1.5"
              >
                <div className="flex items-center gap-2">
                  <span className={`h-3 w-1 rounded-full ${tile.accent}`} />
                  <span className="text-[11px] font-medium text-muted-foreground">{tile.label}</span>
                </div>
                <p className="text-base font-bold tabular-nums pl-3">
                  {tile.value}{" "}
                  <span className="text-[11px] font-medium text-muted-foreground">{tile.unit}</span>
                </p>
              </div>
            ))}
          </div>
        </div>

        {/* Right 7 cols: Vibrant Hero Stellar Card + Inline Address Bar */}
        <div className="lg:col-span-7 rounded-3xl bg-gradient-to-br from-[#72A847] via-[#5A8E34] to-[#3A611E] text-white p-6 relative overflow-hidden flex flex-col justify-between gap-6 shadow-lg shadow-emerald-950/25">
          {/* Subtle diagonal pattern */}
          <div
            className="pointer-events-none absolute inset-0 opacity-15"
            style={{
              backgroundImage:
                "repeating-linear-gradient(-45deg, transparent, transparent 10px, rgba(255,255,255,0.25) 10px, rgba(255,255,255,0.25) 11px)",
            }}
          />

          <div className="relative z-10 flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <StellarIcon className="h-5 w-5 text-white" />
                <span className="text-xs font-semibold uppercase tracking-wider text-white/85">
                  Stellar Gift Wallet
                </span>
              </div>
              <h3 className="text-xl sm:text-2xl font-bold tracking-tight">
                {hasWallet ? "Ready for Global Tips" : "Connect Your Stellar Address"}
              </h3>
            </div>

            {hasWallet && (
              <button
                type="button"
                onClick={copyAddress}
                className="inline-flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 backdrop-blur-sm px-3 py-1.5 text-xs font-mono font-medium transition-colors"
              >
                <span>
                  {wallet?.public_key?.slice(0, 6)}...{wallet?.public_key?.slice(-6)}
                </span>
                {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              </button>
            )}
          </div>

          {/* Readiness Segmented Score (FinPoint Health Score style) */}
          <div className="relative z-10 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="text-white/85 font-medium">Wallet Readiness Score</span>
              <span className="font-mono font-bold">{readinessScore}%</span>
            </div>
            <div className="flex items-center gap-1.5">
              {Array.from({ length: totalSegments }).map((_, i) => (
                <div
                  key={i}
                  className={`h-2.5 flex-1 rounded-full transition-all ${
                    i < filledSegments ? "bg-white" : "bg-white/25"
                  }`}
                />
              ))}
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-0.5 text-xs text-white/90">
              {hasWallet && wallet?.is_funded && wallet?.usdc_trustline_enabled ? (
                <span className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Funded &amp; USDC trustline active — receiving both USDC and XLM
                </span>
              ) : hasWallet && !wallet?.is_funded ? (
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  Fund with at least 1 XLM to activate on Stellar
                </span>
              ) : hasWallet && !wallet?.usdc_trustline_enabled ? (
                <span className="inline-flex items-center gap-1.5">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  XLM active — enable USDC trustline in your wallet to also accept USDC
                </span>
              ) : (
                <span>Paste your G... address from Lobstr, Freighter, or Beans below</span>
              )}
            </div>
          </div>

          {/* Inline Glass Input Bar */}
          <form
            onSubmit={handleSaveWallet}
            className="relative z-10 flex flex-col sm:flex-row gap-2 rounded-2xl bg-black/25 backdrop-blur-md p-2 border border-white/15"
          >
            <Input
              id="stellar-public-key"
              placeholder="Paste Stellar G... public address"
              value={publicKeyInput}
              onChange={(e) => setPublicKeyInput(e.target.value)}
              className="border-0 bg-transparent text-white placeholder:text-white/60 font-mono text-xs sm:text-sm focus-visible:ring-0 focus-visible:ring-offset-0"
            />
            <Button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-white text-black hover:bg-white/90 font-semibold text-xs px-5 shrink-0"
            >
              {saving ? "Saving..." : hasWallet ? "Update Address" : "Save Address"}
            </Button>
          </form>

          <p className="relative z-10 text-[11px] leading-relaxed text-white/80">
            You own this wallet: gifts go straight to it and SpeakWise never holds your funds. We only need your
            public <span className="font-mono">G...</span> address. Never share your secret key or recovery phrase
            with anyone, including us.{" "}
            <a href="/terms#gifts" target="_blank" rel="noopener noreferrer" className="underline hover:text-white">
              Gift terms
            </a>
          </p>
        </div>
      </div>

      {/* ── BOTTOM BENTO: RECEIVED GIFTS STREAM ───────────────────────────── */}
      <div className="rounded-3xl border border-border/70 bg-card dark:bg-[#111115] p-6 space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-full bg-muted/60 dark:bg-[#1C1C22] flex items-center justify-center">
              <Gift className="h-4 w-4 text-foreground" />
            </div>
            <div>
              <h4 className="text-sm font-semibold">Received Gifts</h4>
              <p className="text-xs text-muted-foreground">Verified on-chain Stellar tips</p>
            </div>
          </div>
          <span className="rounded-full bg-muted/60 dark:bg-[#1C1C22] px-3 py-1 text-xs font-mono font-medium">
            {giftCount} total
          </span>
        </div>

        {gifts.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-border/60 py-10 text-center space-y-1.5">
            <p className="text-sm font-medium text-foreground">No gifts received yet</p>
            <p className="text-xs text-muted-foreground">
              Share your public speaker profile so attendees can tip you directly on Stellar.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {gifts.map((gift) => (
              <div
                key={gift.id}
                className="rounded-2xl border border-border/40 bg-muted/25 dark:bg-[#17171C] p-4 flex items-center justify-between gap-4 hover:border-border transition-colors"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-10 w-10 rounded-full bg-emerald-500/15 text-emerald-500 flex items-center justify-center font-bold text-sm shrink-0">
                    {(gift.sender_name || "A").charAt(0).toUpperCase()}
                  </div>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-semibold truncate">
                        {gift.sender_name || "Anonymous"}
                      </span>
                      <span className="rounded-full bg-emerald-500/15 text-emerald-500 px-2 py-0.5 text-[11px] font-semibold tabular-nums">
                        +{Number(gift.amount).toFixed(2)} {gift.asset_code}
                      </span>
                    </div>
                    {gift.message && (
                      <p className="text-xs text-muted-foreground truncate">&ldquo;{gift.message}&rdquo;</p>
                    )}
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(gift.created_at).toLocaleDateString()}
                      {gift.talk_topic ? ` · ${gift.talk_topic}` : ""}
                    </p>
                  </div>
                </div>

                {gift.tx_hash && (
                  <a
                    href={stellarExplorerTxUrl(gift.tx_hash, wallet?.network)}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="View on Stellar Explorer"
                    className="h-9 w-9 rounded-full border border-border/60 bg-background/60 hover:bg-muted flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors shrink-0"
                  >
                    <ArrowUpRight className="h-4 w-4" />
                  </a>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
