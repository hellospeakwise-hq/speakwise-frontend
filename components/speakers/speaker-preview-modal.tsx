'use client'

import { useEffect, useState } from 'react'
import { Speaker, getSpeakerSlug } from '@/lib/api/speakerApi'
import { Button } from '@/components/ui/button'
import { X, Calendar, Plus } from "@/components/icons"
import Link from 'next/link'
import Image from 'next/image'
import { getAvatarUrl } from '@/lib/utils'
import { useAuth } from '@/contexts/auth-context'

interface SpeakerPreviewModalProps {
    speaker: Speaker | null
    isOpen: boolean
    onClose: () => void
}

export function SpeakerPreviewModal({ speaker, isOpen, onClose }: Readonly<SpeakerPreviewModalProps>) {
    const { user } = useAuth()
    const [mounted, setMounted] = useState(false)

    useEffect(() => {
        setMounted(true)
    }, [])

    // Close on escape key
    useEffect(() => {
        const handleEscape = (e: KeyboardEvent) => {
            if (e.key === 'Escape') onClose()
        }
        if (isOpen) {
            document.addEventListener('keydown', handleEscape)
            return () => document.removeEventListener('keydown', handleEscape)
        }
    }, [isOpen, onClose])

    if (!mounted || !isOpen || !speaker) return null

    return (
        <>
            {/* Backdrop */}
            <div
                className="fixed inset-0 bg-black/60 z-40 transition-opacity backdrop-blur-sm"
                onClick={onClose}
                onKeyDown={(e) => e.key === 'Enter' && onClose()}
                role="button"
                tabIndex={0}
                aria-label="Close modal"
            />

            {/* Modal */}
            <div className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none">
                <div className="w-full max-w-xs pointer-events-auto animate-in fade-in-0 zoom-in-95 duration-200">
                    {/* Card Container */}
                    <div className="relative rounded-3xl overflow-hidden bg-card border shadow-2xl">
                        {/* Close Button */}
                        <button
                            onClick={onClose}
                            className="absolute right-3 top-3 z-10 p-1.5 rounded-full bg-black/20 hover:bg-black/40 text-white transition-colors backdrop-blur-sm"
                            aria-label="Close"
                        >
                            <X className="h-4 w-4" />
                        </button>

                        {/* Large Image Section */}
                        <div className="relative aspect-[4/5] overflow-hidden bg-gradient-to-b from-gray-100 to-gray-200 dark:from-gray-800 dark:to-gray-900">
                            <Image
                                src={getAvatarUrl(speaker.avatar, speaker.speaker_name || `speaker-${speaker.id}`)}
                                alt={speaker.speaker_name || `Speaker ${speaker.id}`}
                                fill
                                sizes="(max-width: 640px) 100vw, 320px"
                                className="w-full h-full object-cover"
                            />
                            {/* Gradient overlay for text readability */}
                            <div className="absolute inset-x-0 bottom-0 h-32 bg-gradient-to-t from-black/60 to-transparent" />
                        </div>

                        {/* Content Section */}
                        <div className="p-4 space-y-3">
                            {/* Name with Verified Badge */}
                            <div className="flex items-center gap-2">
                                <Link
                                    href={`/speakers/${getSpeakerSlug(speaker)}`}
                                    className="text-lg font-bold hover:text-orange-500 transition-colors truncate"
                                >
                                    {speaker.speaker_name || `Speaker ${speaker.id}`}
                                </Link>
                                {/* Custom verified badge asset */}
                                <Image
                                    src="/verified.png"
                                    alt="Verified"
                                    width={20}
                                    height={20}
                                    className="flex-shrink-0 drop-shadow-sm"
                                />
                            </div>

                            {/* Bio/Description */}
                            <p className="text-sm text-muted-foreground line-clamp-2">
                                {speaker.short_bio || speaker.organization || 'Professional speaker ready to inspire and educate.'}
                            </p>

                            {/* Stats and Action Row */}
                            <div className="flex items-center justify-between pt-2">
                                {/* Stats */}
                                <div className="flex items-center gap-4 text-sm text-muted-foreground">
                                    {/* Followers count */}
                                    <div className="flex items-center gap-1">
                                        <Image
                                            src="/verified.png"
                                            alt="followers"
                                            width={13}
                                            height={13}
                                            className="opacity-60"
                                        />
                                        <span className="font-semibold text-foreground">
                                            {speaker.followers_count ?? 0}
                                        </span>
                                        <span>followers</span>
                                    </div>
                                    {/* Talks / experiences */}
                                    <div className="flex items-center gap-1">
                                        <Calendar className="h-3.5 w-3.5" />
                                        <span className="font-semibold text-foreground">
                                            {speaker.total_talks ?? (speaker as any).experiences?.length ?? 0}
                                        </span>
                                        <span>talks</span>
                                    </div>
                                </div>

                                {/* View Profile Button */}
                                <Link href={`/speakers/${getSpeakerSlug(speaker)}`}>
                                    <Button
                                        size="sm"
                                        className="rounded-full px-4 gap-1 bg-foreground text-background hover:bg-foreground/90"
                                    >
                                        View
                                        <Plus className="h-3.5 w-3.5" />
                                    </Button>
                                </Link>
                            </div>

                            {/* Request Speaker Link */}
                            {speaker.user_account !== user?.id && (
                            <div className="pt-1 text-center">
                                <Link
                                    href={`/speakers/${getSpeakerSlug(speaker)}/request`}
                                    className="text-sm text-orange-500 hover:text-orange-600 hover:underline transition-colors"
                                >
                                    Request This speaker →
                                </Link>
                            </div>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </>
    )
}
