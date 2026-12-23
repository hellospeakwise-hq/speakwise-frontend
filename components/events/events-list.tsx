"use client"
import Link from "next/link"
import Image from "next/image"
import { Calendar, MapPin, ImageIcon, Loader2, LayoutGrid, List } from "@/components/icons"
import { useMemo, useState } from "react"
import { formatDateFromMaybe, isEventUpcoming, isEventPast } from '@/lib/utils/event-utils'
import { getEventImageUrl } from '@/lib/utils/event-utils'
import { useEvents } from "@/hooks/use-events"
import type { Event } from "@/lib/types/api"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"


type Period = "all" | "upcoming" | "past"
type AdmissionFilter = "all" | "free" | "ticketed"

interface EventsListProps {
    countryFilter?: string[]
    search?: string
    period?: Period
    cfpOnly?: boolean
    admission?: AdmissionFilter
}

type ViewMode = "grid" | "list"

export function EventsList({ countryFilter, search = '', period = 'all', cfpOnly = false, admission = 'all' }: EventsListProps) {
    const { events, loading, error } = useEvents()
    const [viewMode, setViewMode] = useState<ViewMode>("grid")

    const filteredEvents = useMemo(() => {
        return events.filter((event) => {
            // Country filter
            if (countryFilter && countryFilter.length > 0) {
                if (!event.country || !countryFilter.some(c => event.country!.toLowerCase() === c.toLowerCase())) return false
            }
            // Search: title, nickname, location, country
            if (search.trim()) {
                const q = search.toLowerCase()
                const hit =
                    event.title?.toLowerCase().includes(q) ||
                    event.event_nickname?.toLowerCase().includes(q) ||
                    event.location?.toLowerCase().includes(q) ||
                    event.country?.toLowerCase().includes(q)
                if (!hit) return false
            }
            // CFP filter
            if (cfpOnly && !event.cfp_open) return false
            if (admission === 'free' && event.is_free !== true) return false
            if (admission === 'ticketed' && event.is_free !== false) return false
            // Period filter
            if (period === 'upcoming' && !isEventUpcoming(event)) return false
            if (period === 'past' && !isEventPast(event)) return false
            return true
        })
    }, [events, countryFilter, search, cfpOnly, period, admission])

    const getDateString = (val?: string | null) => formatDateFromMaybe(val as any)

    const getLocationString = (event: Event) => event.location || 'Location TBD'

    const getCardStatus = (event: Event) => {
        if (isEventPast(event)) {
            return {
                label: 'Past',
                className: 'bg-zinc-800/80 text-white',
            }
        }

        if (event.is_active) {
            return {
                label: 'Active',
                className: 'bg-black/40 text-white',
            }
        }

        return {
            label: 'Inactive',
            className: 'bg-muted text-muted-foreground',
        }
    }

    const getDateRangeString = (event: Event) => {
        if (event.date_range) {
            return `${getDateString(event.date_range.start)} - ${getDateString(event.date_range.end)}`
        }
        return event.date || 'Date TBD'
    }

    if (loading) {
        return (
            <div className="space-y-4">
                <div className="flex items-center justify-between">
                    <div className="h-4 w-36 bg-muted rounded animate-pulse" />
                    <div className="h-10 w-24 bg-muted rounded-xl animate-pulse" />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {Array.from({ length: 6 }).map((_, i) => (
                        <div key={i} className="rounded-3xl border bg-card p-3 shadow-xs space-y-3 animate-pulse">
                            <div className="h-52 w-full rounded-2xl bg-muted" />
                            <div className="p-2 space-y-2.5">
                                <div className="h-5 w-4/5 bg-muted rounded-md" />
                                <div className="h-3.5 w-1/2 bg-muted rounded-md" />
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        )
    }

    return (
        <div className="space-y-4">
            {error && (
                <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                    <p className="text-yellow-800 text-sm">{error}</p>
                </div>
            )}

            <div className="flex items-center justify-between">
                <p className="text-sm text-muted-foreground">
                    Showing {filteredEvents.length} of {events.length} event{events.length !== 1 ? 's' : ''}
                    {filteredEvents.length !== events.length && ' (filtered)'}
                </p>
                <div className="flex items-center gap-1 rounded-xl border bg-muted/40 p-1">
                    <Button
                        variant={viewMode === "grid" ? "default" : "ghost"}
                        size="icon"
                        className={`h-11 w-11 rounded-lg ${viewMode === "grid" ? "bg-foreground text-background shadow-sm hover:bg-foreground/90" : "hover:bg-muted"}`}
                        onClick={() => setViewMode("grid")}
                        aria-label="Grid view"
                        aria-pressed={viewMode === "grid"}
                    >
                        <LayoutGrid className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                        variant={viewMode === "list" ? "default" : "ghost"}
                        size="icon"
                        className={`h-11 w-11 rounded-lg ${viewMode === "list" ? "bg-foreground text-background shadow-sm hover:bg-foreground/90" : "hover:bg-muted"}`}
                        onClick={() => setViewMode("list")}
                        aria-label="List view"
                        aria-pressed={viewMode === "list"}
                    >
                        <List className="h-3.5 w-3.5" />
                    </Button>
                </div>
            </div>

            {filteredEvents.length === 0 && !loading ? (
                <div className="text-center py-12">
                    <p className="text-muted-foreground">
                        No events match your current filters.
                    </p>
                </div>
            ) : viewMode === "grid" ? (
                /* ========== GRID VIEW ========== */
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                    {filteredEvents.map((event) => {
                        const title = event.title
                        const dateStr = getDateRangeString(event)
                        const location = getLocationString(event)
                        const imageUrl = event.event_image ? getEventImageUrl(event.event_image) : null
                        const status = getCardStatus(event)

                        return (
                            <Link
                                key={event.id}
                                href={`/events/${event.slug}`}
                                className="group block rounded-3xl border bg-card shadow-sm hover:shadow-lg transition-all duration-300 overflow-hidden"
                            >
                                {/* Image — inset with padding, rounded corners */}
                                <div className="p-3 pb-0">
                                    <div className="relative h-52 w-full overflow-hidden rounded-2xl bg-zinc-100 dark:bg-zinc-800">
                                        {imageUrl ? (
                                            <Image
                                                src={imageUrl ?? "/fallback.jpg"}
                                                alt={`${title} flyer`}
                                                fill
                                                sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                                                className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                            />
                                        ) : (
                                            <div className="flex h-full items-center justify-center">
                                                <ImageIcon className="h-10 w-10 text-zinc-400" />
                                            </div>
                                        )}

                                        {(event.is_active || status.label === 'Past') && (
                                            <span className={`absolute top-3 right-3 rounded-full px-2.5 py-1 text-[10px] font-medium backdrop-blur-sm ${status.className}`}>
                                                {status.label}
                                            </span>
                                        )}

                                        {event.is_free !== null && (
                                            <span className="absolute top-3 left-3 rounded-full bg-background/95 px-2.5 py-1 text-[10px] font-semibold text-foreground">
                                                {event.is_free ? "Free" : "Ticketed"}
                                            </span>
                                        )}

                                        {/* Date badge — bottom left of image */}
                                        <div className="absolute bottom-3 left-3 rounded-xl bg-white/90 px-3 py-1.5 backdrop-blur-sm dark:bg-zinc-900/90">
                                            <div className="flex items-center gap-1.5 text-xs font-medium text-zinc-800 dark:text-zinc-200">
                                                <Calendar className="h-3 w-3 shrink-0" />
                                                <span className="leading-none">{dateStr}</span>
                                            </div>
                                        </div>
                                    </div>
                                </div>

                                {/* Card body */}
                                <div className="p-4 pt-3">

                                    <h3 className="font-semibold text-base leading-snug line-clamp-2 group-hover:opacity-70 transition-opacity">
                                        {title}
                                    </h3>

                                    <div className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                                        <span className="truncate">{location}</span>
                                    </div>
                                </div>
                            </Link>
                        )
                    })}
                </div>
            ) : (
                /* ========== LIST VIEW ========== */
                <div className="space-y-3">
                    {filteredEvents.map((event) => {
                        const status = getCardStatus(event)

                        return (
                            <Link
                                key={event.id}
                                href={`/events/${event.slug}`}
                                className="block group"
                            >
                            <div className="flex items-stretch rounded-lg border bg-card text-card-foreground shadow-sm hover:shadow-md transition-all hover:border-orange-200 dark:hover:border-orange-800 overflow-hidden">
                                {/* Image thumbnail */}
                                <div className="relative w-32 sm:w-44 shrink-0 bg-gray-100 dark:bg-gray-800">
                                    {event.event_image ? (
                                        <Image
                                            src={getEventImageUrl(event.event_image) || '/placeholder.jpg'}
                                            alt={`${event.title} flyer`}
                                            fill
                                            className="object-cover"
                                            sizes="176px"
                                        />
                                    ) : (
                                        <div className="flex items-center justify-center h-full min-h-[100px]">
                                            <ImageIcon className="h-8 w-8 text-gray-400" />
                                        </div>
                                    )}
                                </div>

                                {/* Content */}
                                <div className="flex-1 p-4 flex flex-col justify-center min-w-0">
                                    <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0 flex-1">
                                            <h3 className="font-semibold text-base sm:text-lg leading-tight line-clamp-1 group-hover:text-orange-600 dark:group-hover:text-orange-400 transition-colors">
                                                {event.title}
                                            </h3>
                                            <p className="text-sm text-muted-foreground mt-1 line-clamp-1 hidden sm:block">
                                                {event.description || 'No description available.'}
                                            </p>
                                        </div>
                                        <Badge variant="secondary" className={`shrink-0 text-[10px] ${status.className}`}>
                                            {status.label}
                                        </Badge>
                                    </div>

                                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-2 text-xs text-muted-foreground">
                                        <div className="flex items-center gap-1">
                                            <Calendar className="h-3.5 w-3.5 text-orange-500" />
                                            <span>{getDateRangeString(event)}</span>
                                        </div>
                                        {event.is_free !== null && (
                                            <Badge variant="outline" className="mt-3 w-fit text-xs">
                                                {event.is_free ? "Free" : "Ticketed"}
                                            </Badge>
                                        )}
                                        <div className="flex items-center gap-1">
                                            <MapPin className="h-3.5 w-3.5 text-orange-500" />
                                            <span className="truncate max-w-[200px]">{getLocationString(event)}</span>
                                        </div>
                                    </div>

                                </div>
                            </div>
                            </Link>
                        )
                    })}
                </div>
            )}
        </div>
    )
}
