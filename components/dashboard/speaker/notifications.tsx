"use client"

import { useCallback, useState, useEffect } from "react"
import { ArrowRight, Bell, Check, Loader2, X } from "@/components/icons"
import { Button } from "@/components/ui/button"
import Image from "next/image"
import Link from "next/link"
import { speakerApi, type SpeakerNotification } from "@/lib/api/speakerApi"
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs"

type NotificationView = "unread" | "read"

function extractSpeakerSlug(link?: string | null): string | null {
  if (!link) return null
  const match = link.match(/^\/speakers\/([^/?#]+)/)
  return match ? match[1] : null
}

function resolveAvatarUrl(avatar?: string | null): string | null {
  if (!avatar) return null
  if (avatar.startsWith("http://") || avatar.startsWith("https://") || avatar.startsWith("/")) {
    return avatar
  }
  const baseUrl = process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8000"
  return `${baseUrl.replace(/\/$/, "")}/${avatar.replace(/^\//, "")}`
}

export function Notifications({
  pageSize = 5,
  showReadHistory = false,
}: {
  pageSize?: number
  showReadHistory?: boolean
}) {
  const [notifications, setNotifications] = useState<SpeakerNotification[]>([])
  const [view, setView] = useState<NotificationView>("unread")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState("")
  const [markingRead, setMarkingRead] = useState<string | null>(null)
  const [avatarsBySlug, setAvatarsBySlug] = useState<Record<string, string | null>>({})

  const loadNotifications = useCallback(async () => {
    setLoading(true)
    setError("")
    try {
      const data = await speakerApi.getNotifications(
        pageSize,
        showReadHistory && view === "read",
      )
      setNotifications(data)

      const slugs = Array.from(
        new Set(
          data
            .map((item) => extractSpeakerSlug(item.link))
            .filter((slug): slug is string => Boolean(slug)),
        ),
      )

      if (slugs.length > 0) {
        const entries = await Promise.all(
          slugs.map(async (slug) => {
            const speaker = await speakerApi.getSpeakerBySlug(slug).catch(() => null)
            return [slug, resolveAvatarUrl(speaker?.avatar)] as const
          }),
        )
        setAvatarsBySlug((prev) => {
          const next = { ...prev }
          for (const [slug, avatarUrl] of entries) {
            next[slug] = avatarUrl
          }
          return next
        })
      }
    } catch {
      setError("We couldn't load your updates. Please try again.")
    } finally {
      setLoading(false)
    }
  }, [pageSize, showReadHistory, view])

  useEffect(() => {
    void loadNotifications()
  }, [loadNotifications])

  const markAsRead = async (notification: SpeakerNotification) => {
    setMarkingRead(notification.id)
    try {
      await speakerApi.markNotificationRead(notification.id)
      setNotifications((current) => current.filter((item) => item.id !== notification.id))
      window.dispatchEvent(new Event("speakwise-notifications-updated"))
    } catch {
      setError("We couldn't update this notification. Please try again.")
    } finally {
      setMarkingRead(null)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2.5 rounded-[22px] border border-border/70 bg-card dark:bg-[#131318] px-5 py-4 text-sm text-muted-foreground" aria-live="polite">
        <Loader2 className="h-4 w-4 animate-spin text-[#72A847]" />
        Loading your updates
      </div>
    )
  }

  return (
    <section className="space-y-3" aria-label="Updates from speakers you follow">
      <div className="flex items-center gap-2">
        <Bell className="h-4 w-4 text-muted-foreground" />
        <h2 className="text-sm font-semibold">Updates from speakers you follow</h2>
      </div>
      {showReadHistory && (
        <Tabs
          value={view}
          onValueChange={(value) => setView(value as NotificationView)}
          className="w-full"
        >
          <TabsList aria-label="Filter notifications">
            <TabsTrigger value="unread">Unread</TabsTrigger>
            <TabsTrigger value="read">Read</TabsTrigger>
          </TabsList>
        </Tabs>
      )}
      {error && (
        <div className="flex items-center justify-between gap-3 rounded-lg border border-destructive/30 px-4 py-3 text-sm" role="alert">
          <span>{error}</span>
          <Button variant="outline" size="sm" onClick={() => void loadNotifications()}>
            Try again
          </Button>
        </div>
      )}
      {!error && notifications.length === 0 && (
        <p className="rounded-[22px] border border-dashed border-border/60 bg-card/50 dark:bg-[#131318]/60 px-5 py-4 text-sm text-muted-foreground">
          {view === "read"
            ? "Notifications you have read will be kept here."
            : "Follow speakers to see their new talks and upcoming event announcements here."}
        </p>
      )}
      {notifications.map((notification) => {
        const slug = extractSpeakerSlug(notification.link)
        const speakerAvatar = slug ? avatarsBySlug[slug] : null

        return (
        <article
          key={notification.id}
          className="relative flex items-start gap-4 rounded-[22px] border border-border/70 bg-card dark:bg-[#131318] p-4 sm:p-5 shadow-sm hover:border-border transition-colors"
        >
          {/* Left Speaker / Brand Picture Tile */}
          <div className="relative h-12 w-12 shrink-0">
            <div className="relative h-full w-full rounded-2xl overflow-hidden border border-border/60 bg-muted/60 dark:bg-white/[0.04] flex items-center justify-center">
              {speakerAvatar ? (
                <Image
                  src={speakerAvatar}
                  alt="Speaker"
                  fill
                  sizes="48px"
                  className="object-cover"
                />
              ) : (
                <>
                  <Image
                    src="/logo-black.png"
                    alt="SpeakWise"
                    width={28}
                    height={28}
                    className="block dark:hidden object-contain"
                  />
                  <Image
                    src="/logo-white.png"
                    alt="SpeakWise"
                    width={28}
                    height={28}
                    className="hidden dark:block object-contain"
                  />
                </>
              )}
            </div>
            {view === "unread" && (
              <span
                className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-[#72A847] ring-2 ring-card dark:ring-[#131318]"
                aria-label="Unread"
              />
            )}
          </div>

          {/* Center Content + Pill Actions */}
          <div className="min-w-0 flex-1 space-y-2.5 pr-6">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-foreground leading-tight">
                  Speaker Update
                </h3>
                <time
                  className="text-[11px] text-muted-foreground font-medium"
                  dateTime={notification.created_at}
                >
                  · {new Intl.DateTimeFormat(undefined, { dateStyle: "medium" }).format(new Date(notification.created_at))}
                </time>
              </div>
              <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">
                {notification.message}
              </p>
            </div>

            {(notification.link || view === "unread") && (
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {notification.link && (
                  <Link
                    href={notification.link}
                    onClick={() => void markAsRead(notification)}
                    className="inline-flex items-center gap-1.5 rounded-full bg-[#72A847] hover:bg-[#5E8D38] text-white px-4 py-1.5 text-xs font-semibold transition-colors shadow-xs"
                  >
                    <span>View Update</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
                {view === "unread" && (
                  <button
                    type="button"
                    disabled={markingRead === notification.id}
                    onClick={() => void markAsRead(notification)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-border/70 bg-background/50 hover:bg-muted px-4 py-1.5 text-xs font-medium text-foreground transition-colors disabled:opacity-50"
                  >
                    {markingRead === notification.id ? (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    ) : (
                      <Check className="h-3 w-3" />
                    )}
                    <span>Mark as read</span>
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Top-right Dismiss / Read Badge */}
          {view === "unread" ? (
            <button
              type="button"
              disabled={markingRead === notification.id}
              onClick={() => void markAsRead(notification)}
              aria-label="Dismiss notification"
              className="absolute top-3.5 right-3.5 h-7 w-7 rounded-full flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors"
            >
              {markingRead === notification.id ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <X className="h-4 w-4" />
              )}
            </button>
          ) : (
            <span className="shrink-0 self-start rounded-full bg-muted/60 px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              Read
            </span>
          )}
        </article>
        )
      })}
    </section>
  )
}
