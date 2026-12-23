"use client"

import Link from "next/link"
import Image from "next/image"
import { useState, useMemo, useEffect } from "react"
import { usePathname } from "next/navigation"
import { cn } from "@/lib/utils"
import { Menu, X, LogOut, User, ChevronDown, Bell, Building2 } from "@/components/icons"
import { useAuth } from "@/contexts/auth-context"
import { userApi } from "@/lib/api/userApi"
import { speakerApi } from "@/lib/api/speakerApi"
// import { OrganizationBadge } from "@/components/organization-badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"

const NAV_LINKS = [
  { href: "/events", label: "Events" },
  { href: "/speakers", label: "Speakers" },
  { href: "/organizations", label: "Organizations" },
  { href: "/blog", label: "Blog" },
  { href: "/about", label: "About" },
  { href: "/pricing", label: "Pricing" },
]

export function MainNav() {
  const pathname = usePathname()
  const [isMenuOpen, setIsMenuOpen] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [speakerSlug, setSpeakerSlug] = useState<string | null>(null)
  const [unreadNotificationCount, setUnreadNotificationCount] = useState(0)
  const { user, logout, isAuthenticated } = useAuth()

  useEffect(() => {
    setMounted(true)
  }, [])

  useEffect(() => {
    const fetchProfileData = async () => {
      if (isAuthenticated) {
        // Check localStorage first for speaker slug (set during login)
        const storedUser = localStorage.getItem('user')
        if (storedUser) {
          try {
            const userData = JSON.parse(storedUser)
            if (userData.speaker_slug) {
              setSpeakerSlug(userData.speaker_slug)
              console.log('✅ Speaker slug from localStorage:', userData.speaker_slug)
              return
            }
          } catch (e) {
            console.error('Failed to parse stored user:', e)
          }
        }

        // Fallback: check if profile_type is speaker, then fetch from speaker API
        const profileType = localStorage.getItem('profile_type')
        if (profileType === 'speaker') {
          // For speaker users, show My Profile even if we don't have slug yet
          // They can access via /speakers/me which doesn't need slug
          setSpeakerSlug('me') // Use 'me' as a placeholder
          console.log('✅ User is a speaker, showing My Profile link')
        }
      }
    }
    if (mounted && isAuthenticated) fetchProfileData()
  }, [mounted, isAuthenticated])

  useEffect(() => {
    if (!mounted || !isAuthenticated) {
      setUnreadNotificationCount(0)
      return
    }

    let isCurrent = true
    const checkNotifications = async () => {
      try {
        const count = await speakerApi.getUnreadNotificationCount()
        if (isCurrent) setUnreadNotificationCount(count)
      } catch (error) {
        console.error("Failed to check for unread notifications:", error)
      }
    }

    void checkNotifications()
    const intervalId = window.setInterval(checkNotifications, 60_000)
    window.addEventListener("speakwise-notifications-updated", checkNotifications)
    return () => {
      isCurrent = false
      window.clearInterval(intervalId)
      window.removeEventListener("speakwise-notifications-updated", checkNotifications)
    }
  }, [mounted, isAuthenticated, pathname])

  const dashboardHref = useMemo(() => {
    const storedProfileType = mounted ? localStorage.getItem('profile_type') : null
    const currentRole = user?.role?.role || user?.userType || 'speaker'
    const effectiveRole =
      storedProfileType === 'organization'
        ? 'organizer'
        : storedProfileType === 'speaker'
          ? 'speaker'
          : currentRole

    const map: Record<string, string> = {
      speaker: "/dashboard/speaker",
      organizer: "/dashboard/organizer",
    }
    return map[effectiveRole] ?? "/dashboard/speaker"
  }, [user, mounted])

  const displayName = user
    ? `${user.first_name || ""} ${user.last_name || ""}`.trim() || "Account"
    : "Account"

  return (
    <header className="sticky top-0 z-50 w-full border-b border-white/5 bg-zinc-950">
      <div className="container flex h-16 items-center justify-between gap-4">

        {/* Left — logo + pill nav */}
        <div className="flex items-center gap-4">
          <Link href="/" className="flex items-center flex-shrink-0">
            <Image
              src="/logo-white.png"
              alt="SpeakWise"
              width={80}
              height={80}
              className="h-14 w-auto"
            />
          </Link>

          {/* Pill nav — desktop */}
          <nav className="hidden md:flex items-center gap-1 rounded-full bg-zinc-800/70 px-2 py-1.5">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href))
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                    active
                      ? "bg-zinc-700 text-white"
                      : "text-zinc-400 hover:text-white"
                  )}
                >
                  {link.label}
                </Link>
              )
            })}
            {mounted && isAuthenticated && (
              <Link
                href={dashboardHref}
                className={cn(
                  "rounded-full px-4 py-1.5 text-sm font-medium transition-colors",
                  pathname.startsWith("/dashboard")
                    ? "bg-zinc-700 text-white"
                    : "text-zinc-400 hover:text-white"
                )}
              >
                Dashboard
              </Link>
            )}
          </nav>
        </div>

        {/* Right — CTAs */}
        <div className="hidden md:flex items-center gap-2">
          {/* {mounted && isAuthenticated && <OrganizationBadge />} */}

          {mounted && isAuthenticated ? (
            <>
              <Link
                href="/notifications"
                aria-label={
                  unreadNotificationCount > 0
                    ? `Notifications, ${unreadNotificationCount} unread`
                    : "Notifications"
                }
                title="Notifications"
                className="relative flex h-10 w-10 items-center justify-center rounded-full border border-white/10 bg-zinc-800/60 text-zinc-300 transition-colors hover:border-white/20 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-zinc-950"
              >
                <Bell className="h-4 w-4" aria-hidden="true" />
                {unreadNotificationCount > 0 && (
                  <span
                    aria-hidden="true"
                    className="absolute -right-1 -top-1 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-semibold leading-none text-white ring-2 ring-zinc-950"
                  >
                    {unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
                  </span>
                )}
              </Link>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <button className="flex items-center gap-2 rounded-full border border-white/10 bg-zinc-800/60 px-4 py-2 text-sm font-medium text-zinc-300 transition-colors hover:border-white/20 hover:text-white">
                    <User className="h-3.5 w-3.5" />
                    {displayName}
                    <ChevronDown className="h-3.5 w-3.5 opacity-50" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="bg-zinc-900 border-zinc-800 text-zinc-200">
                  <DropdownMenuLabel className="text-zinc-400">My Account</DropdownMenuLabel>
                  <DropdownMenuSeparator className="bg-zinc-800" />
                  {speakerSlug && (
                    <DropdownMenuItem className="hover:bg-zinc-800 focus:bg-zinc-800">
                      <Link href="/speakers/me" className="w-full">My Profile</Link>
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem className="hover:bg-zinc-800 focus:bg-zinc-800">
                    <Link href={dashboardHref} className="w-full">Dashboard</Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="hover:bg-zinc-800 focus:bg-zinc-800">
                    <Link href="/profile#organizations" className="w-full flex items-center justify-between">
                      <span>My Organizations</span>
                      {/* <Building2 className="h-3.5 w-3.5 opacity-60" /> */}
                    </Link>
                  </DropdownMenuItem>
                  <DropdownMenuItem className="hover:bg-zinc-800 focus:bg-zinc-800">
                    <Link href="/profile" className="w-full">Settings</Link>
                  </DropdownMenuItem>
                  <DropdownMenuSeparator className="bg-zinc-800" />
                  <DropdownMenuItem
                    onClick={logout}
                    className="text-red-400 hover:bg-zinc-800 focus:bg-zinc-800 cursor-pointer"
                  >
                    <LogOut className="h-4 w-4 mr-2" />
                    Sign out
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </>
          ) : mounted ? (
            <>
              <Link
                href="/signin"
                className="rounded-full px-5 py-2 text-sm font-medium text-zinc-400 transition-colors hover:text-white"
              >
                Sign In
              </Link>
              <Link
                href="/signup"
                className="rounded-full bg-white px-5 py-2 text-sm font-semibold text-zinc-900 transition-opacity hover:opacity-90"
              >
                Get Started
              </Link>
            </>
          ) : null}
        </div>

        {/* Mobile — hamburger */}
        <button
          className="md:hidden flex h-11 w-11 items-center justify-center rounded-full border border-white/10 text-zinc-400 transition-colors hover:text-white"
          onClick={() => setIsMenuOpen(!isMenuOpen)}
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMenuOpen}
          aria-controls="mobile-navigation"
        >
          {isMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
        </button>
      </div>

      {/* Mobile menu */}
        <div id="mobile-navigation" hidden={!isMenuOpen} className="md:hidden border-t border-white/5 bg-zinc-950 px-4 py-4">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active = pathname === link.href || (link.href !== "/" && pathname.startsWith(link.href))
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "flex min-h-11 items-center rounded-xl px-4 py-2.5 text-sm font-medium transition-colors",
                    active ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-white"
                  )}
                  onClick={() => setIsMenuOpen(false)}
                >
                  {link.label}
                </Link>
              )
            })}
            {mounted && isAuthenticated && (
              <Link
                href={dashboardHref}
                className={cn(
                  "flex min-h-11 items-center rounded-xl px-4 py-2.5 text-sm font-medium transition-colors",
                  pathname.startsWith("/dashboard") ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-white"
                )}
                onClick={() => setIsMenuOpen(false)}
              >
                Dashboard
              </Link>
            )}
            {mounted && isAuthenticated && (
              <Link
                href="/notifications"
                className={cn(
                  "flex min-h-11 items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium transition-colors",
                  pathname.startsWith("/notifications") ? "bg-zinc-800 text-white" : "text-zinc-400 hover:text-white"
                )}
                onClick={() => setIsMenuOpen(false)}
                aria-label={
                  unreadNotificationCount > 0
                    ? `Updates, ${unreadNotificationCount} unread`
                    : "Updates"
                }
              >
                <Bell className="h-4 w-4" />
                Updates
                {unreadNotificationCount > 0 && (
                  <span className="ml-auto rounded-full bg-red-500 px-2 py-0.5 text-xs font-medium text-white">
                    {unreadNotificationCount > 9 ? "9+" : unreadNotificationCount}
                  </span>
                )}
              </Link>
            )}
          </nav>

          <div className="mt-4 flex flex-col gap-2 border-t border-white/5 pt-4">
            {mounted && isAuthenticated ? (
              <>
                <p className="px-4 text-xs text-zinc-500">Signed in as <span className="text-zinc-300 font-medium">{displayName}</span></p>
                <Link
                  href="/profile#organizations"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex min-h-11 items-center justify-between rounded-xl border border-white/10 px-4 py-2.5 text-left text-sm font-medium text-zinc-300 transition-colors hover:text-white"
                >
                  <span>My Organizations</span>
                  {/* <Building2 className="h-4 w-4 opacity-60" /> */}
                </Link>
                <Link
                  href="/profile"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex min-h-11 items-center rounded-xl border border-white/10 px-4 py-2.5 text-left text-sm font-medium text-zinc-300 transition-colors hover:text-white"
                >
                  Settings
                </Link>
                <button
                  onClick={() => { logout(); setIsMenuOpen(false) }}
                  className="min-h-11 w-full rounded-xl px-4 py-2.5 text-left text-sm font-medium text-red-400 transition-colors hover:text-red-300"
                >
                  Sign Out
                </button>
              </>
            ) : mounted ? (
              <>
                <Link
                  href="/signin"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex min-h-11 items-center rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-zinc-300 transition-colors hover:text-white"
                >
                  Sign In
                </Link>
                <Link
                  href="/signup"
                  onClick={() => setIsMenuOpen(false)}
                  className="flex min-h-11 items-center rounded-xl bg-white px-4 py-2.5 text-sm font-semibold text-zinc-900 transition-opacity hover:opacity-90"
                >
                  Get Started
                </Link>
              </>
            ) : null}
          </div>
        </div>
    </header>
  )
}
