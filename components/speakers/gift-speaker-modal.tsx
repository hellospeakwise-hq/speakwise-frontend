"use client"

import { useEffect, useState } from "react"
import { toast } from "sonner"
import { StellarIcon, Copy, Check, CheckCircle2, ArrowRight, Loader2 } from "@/components/icons"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  giftsApi,
  type MobileMoneyGiftIntentResponse,
  type StellarGiftIntentResponse,
} from "@/lib/api/giftsApi"
import { experiencesApi, type SpeakerExperience } from "@/lib/api/experiencesApi"
import { buildStellarPayUri, extractApiError } from "@/lib/stellar"
import { isBrowserWalletAvailable, payGiftWithBrowserWallet, WalletPaymentError } from "@/lib/stellarWallet"

interface GiftSpeakerModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  speakerSlug: string
  speakerName: string
  talkId?: string | null
  /** Whether the speaker's wallet can currently receive USDC. */
  acceptsUsdc?: boolean
  /** Whether mobile money (via a Stellar anchor) is offered for this speaker. */
  acceptsMobileMoney?: boolean
}

const PRESET_AMOUNTS = ["5", "10", "25", "50"]
// Poll quickly at first, then back off; give up auto-confirming after 15 min.
const POLL_INITIAL_MS = 3000
const POLL_MAX_MS = 15000
const POLL_TIMEOUT_MS = 15 * 60 * 1000

export function GiftSpeakerModal({
  open,
  onOpenChange,
  speakerSlug,
  speakerName,
  talkId = null,
  acceptsUsdc = true,
  acceptsMobileMoney = false,
}: GiftSpeakerModalProps) {
  const [method, setMethod] = useState<"wallet" | "momo">("wallet")
  const [momoIntent, setMomoIntent] = useState<MobileMoneyGiftIntentResponse | null>(null)
  const [delivering, setDelivering] = useState(false)
  const [assetCode, setAssetCode] = useState<"USDC" | "XLM">(acceptsUsdc ? "USDC" : "XLM")
  const [talks, setTalks] = useState<SpeakerExperience[]>([])
  const [selectedTalkId, setSelectedTalkId] = useState<string>(talkId || "")
  const [pollTimedOut, setPollTimedOut] = useState(false)
  const [amount, setAmount] = useState("10")
  const [senderName, setSenderName] = useState("")
  const [message, setMessage] = useState("")
  const [intent, setIntent] = useState<StellarGiftIntentResponse | null>(null)
  const [txHash, setTxHash] = useState("")
  const [submitting, setSubmitting] = useState(false)
  const [verifying, setVerifying] = useState(false)
  const [walletPaying, setWalletPaying] = useState(false)
  const [walletAvailable, setWalletAvailable] = useState(false)
  const [completed, setCompleted] = useState(false)
  const [showManualVerify, setShowManualVerify] = useState(false)
  const [copiedField, setCopiedField] = useState<string | null>(null)
  const [QRCodeSVG, setQRCodeSVG] = useState<any>(null)

  useEffect(() => {
    if (open) {
      import("qrcode.react").then((m) => setQRCodeSVG(() => m.QRCodeSVG))
      setSelectedTalkId(talkId || "")
      setAssetCode((current) => (current === "USDC" && !acceptsUsdc ? "XLM" : current))
    } else {
      setIntent(null)
      setMomoIntent(null)
      setDelivering(false)
      setMethod("wallet")
      setTxHash("")
      setCompleted(false)
      setShowManualVerify(false)
      setPollTimedOut(false)
    }
  }, [open, talkId, acceptsUsdc])

  // Load the speaker's talks so the gift can be tied to a specific session
  useEffect(() => {
    if (!open || !speakerSlug) return
    let active = true
    experiencesApi
      .getSpeakerExperiencesBySlug(speakerSlug)
      .then((items) => {
        if (active) setTalks(items.filter((t) => t.id))
      })
      .catch(() => {})
    return () => {
      active = false
    }
  }, [open, speakerSlug])

  // Auto-poll Horizon via backend once payment details are shown, with backoff
  const pendingGiftId = intent?.gift_id ?? momoIntent?.gift_id ?? null
  const isMomoFlow = Boolean(momoIntent)

  useEffect(() => {
    if (!open || !pendingGiftId || completed) return
    let active = true
    let timer: ReturnType<typeof setTimeout>
    let delay = POLL_INITIAL_MS
    const startedAt = Date.now()
    setPollTimedOut(false)

    const poll = async () => {
      try {
        const res = await giftsApi.checkStellarGiftStatus(pendingGiftId)
        if (!active) return
        setDelivering(res.status === "processing")
        if (res.status === "completed") {
          setCompleted(true)
          toast.success(`Gift sent to ${speakerName}!`)
          return
        }
        if (res.status === "failed") {
          setPollTimedOut(true)
          if (!isMomoFlow) setShowManualVerify(true)
          return
        }
      } catch {
        // Ignore transient network errors while polling
      }
      if (!active) return
      if (Date.now() - startedAt >= POLL_TIMEOUT_MS) {
        setPollTimedOut(true)
        if (!isMomoFlow) setShowManualVerify(true)
        return
      }
      delay = Math.min(Math.round(delay * 1.5), POLL_MAX_MS)
      timer = setTimeout(poll, delay)
    }

    timer = setTimeout(poll, delay)
    return () => {
      active = false
      clearTimeout(timer)
    }
  }, [open, pendingGiftId, isMomoFlow, completed, speakerName])

  const copyValue = (key: string, value: string) => {
    navigator.clipboard.writeText(value)
    setCopiedField(key)
    setTimeout(() => setCopiedField(null), 2000)
  }

  const handleCreateIntent = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amount || !/^\d+(\.\d{1,7})?$/.test(amount.trim()) || Number(amount) < 0.01) {
      toast.error("Enter an amount of at least 0.01 with up to 7 decimal places.")
      return
    }
    if (assetCode === "USDC" && !acceptsUsdc) {
      toast.error(`${speakerName} can only receive XLM right now.`)
      return
    }
    const payload = {
      speaker_slug: speakerSlug,
      talk_id: selectedTalkId || null,
      asset_code: assetCode,
      amount: amount.trim(),
      sender_name: senderName.trim() || "Anonymous",
      message: message.trim(),
    }

    // Open the provider window now, inside the click, so popup blockers allow it.
    const popup = method === "momo" ? window.open("", "speakwise-momo", "width=480,height=780") : null

    try {
      setSubmitting(true)
      if (method === "momo") {
        const data = await giftsApi.createMobileMoneyIntent(payload)
        setMomoIntent(data)
        if (popup) popup.location.href = data.interactive_url
      } else {
        setIntent(await giftsApi.createStellarIntent(payload))
      }
    } catch (error: any) {
      popup?.close()
      toast.error(extractApiError(error, "Could not start the gift. Please try again."))
    } finally {
      setSubmitting(false)
    }
  }

  // Detect the Varial/Freighter extension once payment details are shown
  useEffect(() => {
    if (!intent) return
    let active = true
    isBrowserWalletAvailable().then((available) => {
      if (active) setWalletAvailable(available)
    })
    return () => {
      active = false
    }
  }, [intent])

  const handlePayWithWallet = async () => {
    if (!intent) return
    try {
      setWalletPaying(true)
      const hash = await payGiftWithBrowserWallet(intent)
      // Horizon has accepted the transaction; confirm the gift right away.
      // If this call fails, background polling still picks it up by memo.
      try {
        await giftsApi.verifyStellarGift({ gift_id: intent.gift_id, tx_hash: hash })
      } catch {
        await new Promise((r) => setTimeout(r, 2000))
        await giftsApi.verifyStellarGift({ gift_id: intent.gift_id, tx_hash: hash })
      }
      setCompleted(true)
      toast.success(`Gift sent to ${speakerName}!`)
    } catch (error: any) {
      if (error instanceof WalletPaymentError) {
        toast.error(error.message)
      } else {
        toast.error(extractApiError(error, "Payment sent, but confirmation is taking a moment. Keep this open."))
      }
    } finally {
      setWalletPaying(false)
    }
  }

  const handleVerifyPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!intent) return
    const cleanedHash = txHash.trim().toLowerCase()
    if (!/^[0-9a-f]{64}$/.test(cleanedHash)) {
      toast.error("Enter the 64-character Stellar transaction hash.")
      return
    }
    try {
      setVerifying(true)
      await giftsApi.verifyStellarGift({
        gift_id: intent.gift_id,
        tx_hash: cleanedHash,
      })
      setCompleted(true)
      toast.success(`Gift sent to ${speakerName}!`)
    } catch (error: any) {
      toast.error(extractApiError(error, "Transaction verification failed."))
    } finally {
      setVerifying(false)
    }
  }

  const stellarUri = intent ? buildStellarPayUri(intent) : ""

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <StellarIcon className="h-5 w-5 text-foreground" />
            Gift {speakerName}
          </DialogTitle>
          <DialogDescription>
            {acceptsMobileMoney
              ? "Tip with a Stellar wallet or Mobile Money. It arrives in USDC or XLM."
              : "Send a direct tip on the Stellar network in USDC or XLM."}
          </DialogDescription>
        </DialogHeader>

        {completed ? (
          <div className="py-6 text-center space-y-3">
            <CheckCircle2 className="h-12 w-12 text-emerald-500 mx-auto" />
            <h3 className="text-lg font-semibold">Gift Confirmed!</h3>
            <p className="text-sm text-muted-foreground">
              Thank you for supporting {speakerName} with {(intent ?? momoIntent)?.amount}{" "}
              {(intent ?? momoIntent)?.asset_code}.
            </p>
            <Button onClick={() => onOpenChange(false)} className="mt-2">
              Done
            </Button>
          </div>
        ) : momoIntent ? (
          <div className="space-y-4">
            {momoIntent.test_mode && (
              <div className="rounded-lg border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-600 dark:text-amber-400">
                Testnet demo: this uses Stellar&apos;s test anchor, so no real money moves. In production this step is
                Mobile Money (MTN, Telecel, AT) through our anchor partner.
              </div>
            )}
            <div className="rounded-lg border bg-muted/30 p-4 text-sm space-y-2">
              <p className="font-medium">
                Complete your {momoIntent.amount} {momoIntent.asset_code} deposit in the window that opened.
              </p>
              <p className="text-xs text-muted-foreground">
                Once the provider confirms it, we deliver it to {speakerName}&apos;s Stellar wallet automatically.
              </p>
            </div>
            {pollTimedOut ? (
              <div className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground text-center">
                We couldn&apos;t confirm this deposit. If you were charged, contact support with gift reference{" "}
                <span className="font-mono">{momoIntent.memo}</span>.
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
                <span>{delivering ? `Delivering to ${speakerName}...` : "Waiting for the deposit to complete..."}</span>
              </div>
            )}
            <div className="flex items-center justify-between">
              <Button type="button" variant="outline" size="sm" onClick={() => setMomoIntent(null)}>
                Back
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => window.open(momoIntent.interactive_url, "speakwise-momo", "width=480,height=780")}
              >
                Reopen deposit page
              </Button>
            </div>
          </div>
        ) : !intent ? (
          <form onSubmit={handleCreateIntent} className="space-y-4">
            {/* Payment method */}
            {acceptsMobileMoney && (
              <div className="space-y-1.5">
                <Label>Pay with</Label>
                <div className="grid grid-cols-2 gap-2">
                  <Button
                    type="button"
                    variant={method === "wallet" ? "default" : "outline"}
                    onClick={() => setMethod("wallet")}
                    className="w-full"
                  >
                    Stellar wallet
                  </Button>
                  <Button
                    type="button"
                    variant={method === "momo" ? "default" : "outline"}
                    onClick={() => setMethod("momo")}
                    className="w-full"
                  >
                    Mobile Money
                  </Button>
                </div>
              </div>
            )}

            {/* Asset Toggle */}
            <div className="space-y-1.5">
              <Label>Asset</Label>
              <div className="grid grid-cols-2 gap-2">
                {(["USDC", "XLM"] as const).map((asset) => {
                  const disabled = asset === "USDC" && !acceptsUsdc
                  return (
                    <Button
                      key={asset}
                      type="button"
                      variant={assetCode === asset ? "default" : "outline"}
                      onClick={() => setAssetCode(asset)}
                      disabled={disabled}
                      title={disabled ? `${speakerName} hasn't enabled USDC yet` : undefined}
                      className="w-full"
                    >
                      {asset}
                    </Button>
                  )
                })}
              </div>
              {!acceptsUsdc && (
                <p className="text-xs text-muted-foreground">
                  {speakerName} can receive XLM only for now.
                </p>
              )}
            </div>

            {/* Talk (optional) */}
            {talks.length > 0 && (
              <div className="space-y-1.5">
                <Label htmlFor="gift-talk">For which talk? (optional)</Label>
                <select
                  id="gift-talk"
                  value={selectedTalkId}
                  onChange={(e) => setSelectedTalkId(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                >
                  <option value="">General support</option>
                  {talks.map((talk) => (
                    <option key={talk.id} value={talk.id}>
                      {talk.topic}
                      {talk.event_name ? ` · ${talk.event_name}` : ""}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {/* Amount */}
            <div className="space-y-1.5">
              <Label htmlFor="gift-amount">Amount ({assetCode})</Label>
              <div className="flex gap-1.5 pb-1">
                {PRESET_AMOUNTS.map((preset) => (
                  <Button
                    key={preset}
                    type="button"
                    size="sm"
                    variant={amount === preset ? "default" : "outline"}
                    onClick={() => setAmount(preset)}
                    className="flex-1 text-xs"
                  >
                    {preset} {assetCode}
                  </Button>
                ))}
              </div>
              <Input
                id="gift-amount"
                type="number"
                step="any"
                min="0.01"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>

            {/* Sender Name */}
            <div className="space-y-1.5">
              <Label htmlFor="gift-sender">Your Name (optional)</Label>
              <Input
                id="gift-sender"
                placeholder="Anonymous"
                value={senderName}
                onChange={(e) => setSenderName(e.target.value)}
              />
            </div>

            {/* Message */}
            <div className="space-y-1.5">
              <Label htmlFor="gift-message">Message (optional)</Label>
              <Textarea
                id="gift-message"
                placeholder="Loved your talk!"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                rows={2}
              />
            </div>

            <Button type="submit" disabled={submitting} className="w-full gap-1.5">
              {submitting ? "Preparing..." : method === "momo" ? "Continue to Mobile Money" : "Continue to Stellar Payment"}
              <ArrowRight className="h-4 w-4" />
            </Button>

            <p className="text-center text-[11px] leading-relaxed text-muted-foreground">
              {method === "momo"
                ? "The provider's deposit is forwarded to the speaker's Stellar wallet. "
                : `Your gift goes straight to ${speakerName}'s Stellar wallet. SpeakWise never holds your money. `}
              Stellar payments are final and can&apos;t be refunded.{" "}
              <a href="/terms#gifts" target="_blank" rel="noopener noreferrer" className="underline hover:text-foreground">
                Gift terms
              </a>
            </p>
          </form>
        ) : (
          <form onSubmit={handleVerifyPayment} className="space-y-4">
            {walletAvailable ? (
              <Button
                type="button"
                onClick={handlePayWithWallet}
                disabled={walletPaying}
                className="w-full gap-2"
              >
                {walletPaying ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Confirm in your wallet...
                  </>
                ) : (
                  <>
                    <StellarIcon className="h-4 w-4" />
                    Pay {intent.amount} {intent.asset_code} with Varial (Freighter)
                  </>
                )}
              </Button>
            ) : (
              <p className="text-center text-xs text-muted-foreground">
                Have the{" "}
                <a
                  href="https://varialwallet.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline hover:text-foreground"
                >
                  Varial (Freighter)
                </a>{" "}
                browser extension? Install it to pay in one click.
              </p>
            )}

            <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or scan with a mobile wallet
              <span className="h-px flex-1 bg-border" />
            </div>

            {QRCodeSVG && (
              <div className="flex justify-center bg-white p-3 rounded-xl border w-fit mx-auto">
                <QRCodeSVG value={stellarUri} size={156} fgColor="#111" bgColor="#fff" />
              </div>
            )}

            <div className="space-y-2 rounded-lg border bg-muted/30 p-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Send Exactly</span>
                <span className="font-semibold">
                  {intent.amount} {intent.asset_code}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Destination</span>
                <button
                  type="button"
                  onClick={() => copyValue("dest", intent.destination)}
                  className="inline-flex items-center gap-1 font-mono hover:underline"
                >
                  {intent.destination.slice(0, 8)}...{intent.destination.slice(-6)}
                  {copiedField === "dest" ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-muted-foreground">Memo (Text)</span>
                <button
                  type="button"
                  onClick={() => copyValue("memo", intent.memo)}
                  className="inline-flex items-center gap-1 font-mono hover:underline"
                >
                  {intent.memo}
                  {copiedField === "memo" ? (
                    <Check className="h-3 w-3 text-emerald-500" />
                  ) : (
                    <Copy className="h-3 w-3" />
                  )}
                </button>
              </div>
            </div>

            {pollTimedOut ? (
              <div className="rounded-lg border border-dashed p-3 text-xs text-muted-foreground text-center">
                We haven&apos;t detected the payment yet. If you already sent it, paste the transaction hash below.
              </div>
            ) : (
              <div className="flex items-center justify-center gap-2 rounded-lg border border-dashed p-3 text-xs text-muted-foreground">
                <Loader2 className="h-3.5 w-3.5 animate-spin text-emerald-500" />
                <span>Scan QR or send with the memo above. We&apos;ll confirm automatically.</span>
              </div>
            )}

            {showManualVerify ? (
              <div className="space-y-2 pt-1">
                <Label htmlFor="stellar-tx-hash" className="text-xs">
                  Transaction Hash
                </Label>
                <Input
                  id="stellar-tx-hash"
                  placeholder="64-character hex transaction hash..."
                  value={txHash}
                  onChange={(e) => setTxHash(e.target.value)}
                  className="font-mono text-xs"
                  required
                />
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => setShowManualVerify(false)} className="flex-1">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={verifying} className="flex-1">
                    {verifying ? "Verifying..." : "Verify Payment"}
                  </Button>
                </div>
              </div>
            ) : (
              <div className="flex items-center justify-between pt-1">
                <Button type="button" variant="outline" size="sm" onClick={() => setIntent(null)}>
                  Back
                </Button>
                <button
                  type="button"
                  onClick={() => setShowManualVerify(true)}
                  className="text-xs text-muted-foreground hover:text-foreground underline"
                >
                  Verify manually with tx hash
                </button>
              </div>
            )}
          </form>
        )}
      </DialogContent>
    </Dialog>
  )
}
