'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import {
  MapPin, Globe, Twitter, Linkedin, Github as GithubIcon,
  Loader2, ExternalLink, Building2, UserPlus, UserMinus,
  Users, Mic, Zap, Award,
  Star, ChevronRight, Sparkles, Link as LinkIcon,
} from "@/components/icons";
import { speakerApi, type Speaker, type FollowPerson } from '@/lib/api/speakerApi';
import { experiencesApi } from '@/lib/api/experiencesApi';
import { badgesApi, type BackendSpeakerBadge } from '@/lib/api/badgesApi';
import { useAuth } from '@/contexts/auth-context';
import { ExperiencesList } from './experiences-list';
import { BadgesGallery, type UserBadgeState } from '@/components/badges/badges-gallery';
import { AwardBadgeIcon } from '@/components/badges/award-badge-icon';
import { GiftSpeakerModal } from './gift-speaker-modal';
import { giftsApi, type SpeakerGiftOptions } from '@/lib/api/giftsApi';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000';

interface SpeakerProfileProps {
  id: string;
  initialData?: Speaker | null;
}

export function SpeakerProfile({ id, initialData }: SpeakerProfileProps) {
  const { isAuthenticated, user } = useAuth();
  const [speaker, setSpeaker] = useState<Speaker | null>(initialData || null);
  const [loading, setLoading] = useState(!initialData);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'overview' | 'talks' | 'badges' | 'reviews' | 'contact' | 'followers' | 'following'>('overview');
  const [totalTalks, setTotalTalks] = useState(initialData?.total_talks ?? 0);
  const [isFollowing, setIsFollowing] = useState(Boolean(initialData?.is_following));
  const [followersCount, setFollowersCount] = useState(initialData?.followers_count ?? 0);
  const [followingCount, setFollowingCount] = useState(initialData?.following_count ?? 0);
  const [followLoading, setFollowLoading] = useState(false);
  const [giftModalOpen, setGiftModalOpen] = useState(false);
  const [giftOptions, setGiftOptions] = useState<SpeakerGiftOptions | null>(null);
  const [giftTalkId, setGiftTalkId] = useState<string | null>(null);

  const isOwnProfile = useMemo(() => Boolean(
    isAuthenticated &&
      user &&
      speaker &&
      (speaker.user_account === user.id ||
        String(speaker.user_account) === String(user.id) ||
        (speaker.slug && (user as any).slug && speaker.slug === (user as any).slug) ||
        (speaker.username && user.email && speaker.username.toLowerCase() === user.email.split('@')[0].toLowerCase()))
  ), [isAuthenticated, user, speaker]);

  // Sync tab with URL query param if present
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const talk = params.get('talk');
      const tab = params.get('tab');
      if (talk) {
        setActiveTab('talks');
      } else if (tab && ['overview', 'talks', 'badges', 'reviews', 'contact', 'followers', 'following'].includes(tab)) {
        setActiveTab(tab as any);
      }
    }
  }, []);

  // Only offer "Gift on Stellar" when the speaker's wallet can receive payments
  useEffect(() => {
    const slug = speaker?.slug || id;
    if (!slug) return;
    let active = true;
    giftsApi
      .getSpeakerGiftOptions(slug)
      .then((opts) => {
        if (active) setGiftOptions(opts);
      })
      .catch(() => {
        if (active) setGiftOptions(null);
      });
    return () => {
      active = false;
    };
  }, [speaker?.slug, id]);

  // Pre-select the talk when arriving from a talk link (?talk=<id>)
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const talk = new URLSearchParams(window.location.search).get('talk');
    if (talk) setGiftTalkId(talk);
  }, []);

  const prefersReduced = useReducedMotion();
  const [liveSpeakerBadges, setLiveSpeakerBadges] = useState<BackendSpeakerBadge[]>([]);

  // Fetch real speaker badges from backend
  useEffect(() => {
    const slug = speaker?.slug || id;
    if (!slug) return;
    badgesApi
      .getSpeakerBadges(slug)
      .then((items) => {
        if (items && Array.isArray(items)) {
          setLiveSpeakerBadges(items);
        }
      })
      .catch(() => {});
  }, [speaker?.slug, id]);

  // Dynamic badges state derived from live on-chain/backend records
  const dynamicBadgesState: Record<number, UserBadgeState> = useMemo(() => {
    if (!liveSpeakerBadges.length) {
      return {
        1: { badgeId: 1, status: totalTalks >= 1 ? 'minted' : 'locked' },
        2: { badgeId: 2, status: 'locked' },
        3: { badgeId: 3, status: 'locked' },
        4: { badgeId: 4, status: totalTalks >= 3 ? 'minted' : 'locked' },
        5: { badgeId: 5, status: 'locked' },
        6: { badgeId: 6, status: 'locked' },
      };
    }
    const map: Record<number, UserBadgeState> = {};
    liveSpeakerBadges.forEach((b) => {
      map[b.badge.token_id] = {
        badgeId: b.badge.token_id,
        status: b.status === 'claimed' ? 'minted' : b.status === 'eligible' ? 'eligible' : 'locked',
        txHash: b.tx_hash || undefined,
        claimedAt: b.claimed_at || undefined,
      };
    });
    return map;
  }, [liveSpeakerBadges, totalTalks]);

  const claimedBadgesCount = useMemo(() => {
    return liveSpeakerBadges.filter((b) => b.status === 'claimed').length;
  }, [liveSpeakerBadges]);

  const eligibleBadgesCount = useMemo(() => {
    return liveSpeakerBadges.filter((b) => b.status === 'eligible').length;
  }, [liveSpeakerBadges]);

  // Dynamic achievements based on speaker activity
  const achievements = [
    {
      emoji: '🎤',
      label: 'Speaker',
      hint: totalTalks >= 1 ? 'Speaker (1 Talk Presentation - Achieved!)' : 'Speaker (Deliver 1 talk to achieve)',
      unlocked: totalTalks >= 1,
      colorClass: 'bg-amber-500/15 border-amber-500/50 text-amber-300 ring-1 ring-amber-500/30 shadow-[0_0_12px_rgba(245,158,11,0.25)]',
    },
    {
      emoji: '⭐',
      label: 'Rising Star',
      hint: followersCount >= 1 || totalTalks >= 2 ? 'Rising Star (Achieved!)' : 'Rising Star (Get 1 follower or 2 talks)',
      unlocked: followersCount >= 1 || totalTalks >= 2,
      colorClass: 'bg-yellow-500/15 border-yellow-500/50 text-yellow-300 ring-1 ring-yellow-500/30 shadow-[0_0_12px_rgba(234,179,8,0.25)]',
    },
    {
      emoji: '🌍',
      label: 'Global Voice',
      hint: totalTalks >= 3 ? 'Global Voice (3+ Talks - Achieved!)' : 'Global Voice (Speak at 3+ events to achieve)',
      unlocked: totalTalks >= 3,
      colorClass: 'bg-sky-500/15 border-sky-500/50 text-sky-300 ring-1 ring-sky-500/30 shadow-[0_0_12px_rgba(14,165,233,0.25)]',
    },
    {
      emoji: '🔥',
      label: 'Trending',
      hint: totalTalks >= 5 ? 'Trending (5+ Talks - Achieved!)' : 'Trending (Speak at 5+ events to achieve)',
      unlocked: totalTalks >= 5,
      colorClass: 'bg-orange-500/15 border-orange-500/50 text-orange-400 ring-1 ring-orange-500/30 shadow-[0_0_12px_rgba(249,115,22,0.25)]',
    },
  ];

  const unlockedCount = achievements.filter((a) => a.unlocked).length;

  // Followers / following list
  const [followList, setFollowList] = useState<FollowPerson[]>([]);
  const [followListLoading, setFollowListLoading] = useState(false);
  const followListRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (initialData) {
      setSpeaker(initialData);
      setFollowersCount(initialData.followers_count ?? 0);
      setFollowingCount(initialData.following_count ?? 0);
      setIsFollowing(Boolean(initialData.is_following));
      if (initialData.total_talks !== undefined) {
        setTotalTalks(initialData.total_talks);
      }
      return;
    }
    const load = async () => {
      try {
        setLoading(true);
        setError(null);
        const data = await speakerApi.getSpeakerByIdOrUsername(id);
        setSpeaker(data);
        setFollowersCount(data.followers_count ?? 0);
        setFollowingCount(data.following_count ?? 0);
        setIsFollowing(Boolean(data.is_following));
        if (data.total_talks !== undefined) {
          setTotalTalks(data.total_talks);
        }
      } catch {
        setError('Failed to load speaker profile');
      } finally {
        setLoading(false);
      }
    };
    if (id) load();
  }, [id, initialData]);

  useEffect(() => {
    if (!speaker) return;
    setFollowersCount(speaker.followers_count ?? 0);
    setFollowingCount(speaker.following_count ?? 0);
    if (speaker.is_following !== undefined) {
      setIsFollowing(Boolean(speaker.is_following));
      return;
    }
    if (!isAuthenticated || isOwnProfile) return;
    const slug = speaker.slug || id;
    speakerApi.getFollowStatus(slug)
      .then((s) => {
        setIsFollowing(s.is_following);
        setFollowersCount(s.followers_count);
        setFollowingCount(s.following_count);
      })
      .catch(() => {});
  }, [speaker, isAuthenticated, isOwnProfile, id]);

  const handleFollow = useCallback(async () => {
    if (!speaker) return;
    const slug = speaker.slug || id;
    setFollowLoading(true);
    try {
      if (isFollowing) {
        const res = await speakerApi.unfollowSpeaker(slug);
        setIsFollowing(false);
        setFollowersCount(res.followers_count);
        setFollowingCount(res.following_count);
      } else {
        const res = await speakerApi.followSpeaker(slug);
        setIsFollowing(true);
        setFollowersCount(res.followers_count);
        setFollowingCount(res.following_count);
      }
    } catch (err) {
      console.error('Follow error:', err);
    } finally {
      setFollowLoading(false);
    }
  }, [speaker, id, isFollowing]);

  const showFollowList = useCallback(async (type: 'followers' | 'following') => {
    if (!speaker) return;
    const slug = speaker.slug || id;
    setActiveTab(type);
    setFollowListLoading(true);
    setFollowList([]);
    try {
      if (type === 'followers') {
        const res = await speakerApi.getSpeakerFollowers(slug);
        setFollowList(res.followers);
      } else {
        const res = await speakerApi.getSpeakerFollowing(slug);
        setFollowList(res.following);
      }
    } catch {
      setFollowList([]);
    } finally {
      setFollowListLoading(false);
      // Auto-scroll to the list on mobile after content renders
      setTimeout(() => {
        followListRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    }
  }, [speaker, id]);

  const getAvatarUrl = (avatarPath?: string) => {
    if (!avatarPath) return undefined;
    if (avatarPath.startsWith('http://') || avatarPath.startsWith('https://')) return avatarPath;
    return `${API_BASE_URL}${avatarPath.startsWith('/') ? '' : '/'}${avatarPath}`;
  };

  const getInitials = (name: string) =>
    name.split(' ').map((n) => n[0]).join('').toUpperCase().slice(0, 2);

  const getSocial = (platform: string) =>
    speaker?.social_links?.find((l) => l.name.toLowerCase().includes(platform))?.link;

  const otherLinks = speaker?.social_links?.filter((l) =>
    !['twitter', 'linkedin', 'github'].some((p) => l.name.toLowerCase().includes(p))
  ) ?? [];

  // ── Loading ──────────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col md:flex-row gap-8 animate-pulse">
          <div className="w-full md:w-[296px] space-y-4">
            <div className="aspect-square w-full rounded-full bg-muted" />
            <div className="h-5 bg-muted rounded w-3/4" />
            <div className="h-4 bg-muted rounded w-1/2" />
            <div className="h-8 bg-muted rounded" />
            <div className="h-8 bg-muted rounded" />
          </div>
          <div className="flex-1 space-y-4">
            <div className="grid grid-cols-3 gap-3">
              {[0, 1, 2].map(i => <div key={i} className="h-20 bg-muted rounded-lg" />)}
            </div>
            <div className="h-8 bg-muted rounded w-1/2" />
            {[100, 90, 95, 80].map((w, i) => (
              <div key={i} className="h-4 bg-muted rounded" style={{ width: `${w}%` }} />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // ── Error ────────────────────────────────────────────────────────────────────
  if (error || !speaker) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <p className="text-muted-foreground">{error || 'Speaker not found'}</p>
          <Link href="/speakers">
            <Button variant="outline">← Back to Speakers</Button>
          </Link>
        </div>
      </div>
    );
  }

  const speakerName = speaker.speaker_name || `Speaker ${speaker.id}`;
  const twitter  = getSocial('twitter');
  const linkedin = getSocial('linkedin');
  const github   = getSocial('github');

  return (
    <div className="min-h-screen bg-background text-foreground" style={{ fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif' }}>

      {/* ── Back nav ──────────────────────────────────────────────────────────── */}
      <div className="border-b border-border bg-card">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-3">
          <Link
            href="/speakers"
            className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground transition-colors"
          >
            <ChevronRight className="h-3.5 w-3.5 rotate-180" />
            Back to Speakers
          </Link>
        </div>
      </div>

      {/* ── Main layout ───────────────────────────────────────────────────────── */}
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8">
        <div className="flex flex-col md:flex-row gap-8">

          {/* ══════════════════════════════════════════════════════════════════════
              LEFT SIDEBAR
          ══════════════════════════════════════════════════════════════════════ */}
          <motion.aside
            className="w-full md:w-[296px] flex-shrink-0 space-y-5"
            initial={prefersReduced ? {} : { opacity: 0, x: -8 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] as const }}
          >

            {/* Avatar & name */}
            <div className="flex flex-col items-center md:items-start gap-4">
              <div className="relative w-[296px] md:w-full aspect-square">
                <Avatar className="w-full h-full rounded-full border-2 border-border shadow-2xl">
                  <AvatarImage src={getAvatarUrl(speaker.avatar)} alt={speakerName} className="object-cover" />
                  <AvatarFallback className="text-5xl font-bold bg-muted text-foreground rounded-full">
                    {getInitials(speakerName)}
                  </AvatarFallback>
                </Avatar>
                {/* Verified badge — pinned to the 45° bottom-right edge */}
                <span className="absolute bottom-7 right-7" title="Verified Speaker">
                  <Image src="/verified.png" alt="Verified" width={36} height={36} className="drop-shadow-lg" />
                </span>
              </div>

              {/* Name block */}
              <div className="w-full md:text-left text-center">
                <h1 className="text-2xl font-bold leading-tight">{speakerName}</h1>
                {(speaker.username || speaker.slug) && (
                  <p className="text-lg text-muted-foreground font-normal mt-0.5">@{speaker.username || speaker.slug}</p>
                )}
                {speaker.organization && (
                  <p className="text-sm text-muted-foreground mt-1">{speaker.organization}</p>
                )}
                {claimedBadgesCount > 0 && (
                  <button
                    onClick={() => setActiveTab('badges')}
                    className="inline-flex items-center gap-1.5 mt-2.5 px-2.5 py-1 rounded-full text-xs font-medium bg-amber-500/10 text-amber-400 border border-amber-500/25 hover:bg-amber-500/20 transition-all hover:scale-105"
                    title="View on-chain verified badges on Base"
                  >
                    <Award className="w-3.5 h-3.5 text-amber-500" />
                    <span>{claimedBadgesCount} Verified Soulbound Badge{claimedBadgesCount > 1 ? 's' : ''} on Base</span>
                  </button>
                )}
              </div>
            </div>

            {/* Follow / Request buttons */}
            <div className="space-y-2 w-full">
              {!isOwnProfile && (
                isAuthenticated ? (
                  <Button
                    onClick={handleFollow}
                    disabled={followLoading}
                    variant="outline"
                    className={`w-full h-8 text-sm font-medium rounded-md transition-all gap-1.5 ${
                      isFollowing
                        ? 'hover:border-red-500 hover:text-red-400'
                        : 'hover:border-muted-foreground'
                    }`}
                  >
                    {followLoading ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : isFollowing ? (
                      <UserMinus className="h-3.5 w-3.5" />
                    ) : (
                      <UserPlus className="h-3.5 w-3.5" />
                    )}
                    {followLoading ? 'Updating…' : isFollowing ? 'Unfollow' : 'Follow'}
                  </Button>
                ) : (
                  <Link href="/signin" className="block">
                    <Button variant="outline" className="w-full h-8 text-sm font-medium rounded-md gap-1.5">
                      <UserPlus className="h-3.5 w-3.5" />
                      Follow
                    </Button>
                  </Link>
                )
              )}

              {/* Own profile: show whether visitors can see the gift button */}
              {isOwnProfile && (
                <Link
                  href="/dashboard/speaker?tab=wallet"
                  className="block text-xs text-muted-foreground hover:text-foreground transition-colors"
                >
                  {giftOptions?.accepts_gifts
                    ? "✓ Visitors can gift you on Stellar. Manage wallet →"
                    : "Set up your gift wallet so visitors can tip you →"}
                </Link>
              )}

              {/* Request as speaker */}
              {isOwnProfile ? null : isAuthenticated ? (
                <Link href={`/speakers/${id}/request`} className="block mt-2">
                  <Button className="w-full h-8 text-sm font-medium rounded-md bg-foreground text-background hover:bg-foreground/90 border-0 gap-1.5">
                    <Mic className="h-3.5 w-3.5" />
                    Request as Speaker
                  </Button>
                </Link>
              ) : (
                <Link href="/signin" className="block mt-2">
                  <Button className="w-full h-8 text-sm font-medium rounded-md bg-foreground text-background hover:bg-foreground/90 border-0 gap-1.5">
                    <Mic className="h-3.5 w-3.5" />
                    Request as Speaker
                  </Button>
                </Link>
              )}

              {/* Gift / Support on Stellar */}
              {!isOwnProfile && giftOptions?.accepts_gifts && (
              <motion.div
                className="mt-2 flex justify-center"
                animate={prefersReduced ? {} : { y: [0, -3, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: "easeInOut" }}
                whileHover={prefersReduced ? {} : { scale: 1.02 }}
                whileTap={prefersReduced ? {} : { scale: 0.98 }}
              >
                <Button
                  variant="ghost"
                  onClick={() => setGiftModalOpen(true)}
                  className="w-full h-10 px-0 justify-center items-center text-base font-semibold rounded-md gap-2 bg-transparent hover:bg-transparent hover:opacity-80 text-foreground border-0 transition-opacity"
                >
                  <span>Gift on</span>
                  <Image
                    src="/stellar.svg"
                    alt="Stellar"
                    width={48}
                    height={20}
                    className="h-5 w-auto dark:invert"
                  />
                </Button>
              </motion.div>
              )}
            </div>

            {/* Bio */}
            {speaker.short_bio && (
              <p className="text-sm text-foreground leading-relaxed">{speaker.short_bio}</p>
            )}

            {/* Followers / Following stats */}
            <div className="flex items-center gap-4 text-sm">
              <button
                onClick={() => showFollowList('followers')}
                className="flex items-center gap-1.5 hover:text-foreground transition-colors"
              >
                <Users className="h-4 w-4 text-muted-foreground" />
                <span className="font-bold">{followersCount}</span>
                <span className="text-muted-foreground">followers</span>
              </button>
              <span className="text-border">·</span>
              <button
                onClick={() => showFollowList('following')}
                className="flex items-center gap-1.5 hover:text-foreground transition-colors"
              >
                <span className="font-bold">{followingCount}</span>
                <span className="text-muted-foreground">following</span>
              </button>
            </div>

            {/* Meta info */}
            <div className="space-y-2 text-sm text-muted-foreground">
              {speaker.organization && (
                <div className="flex items-center gap-2">
                  <Building2 className="h-4 w-4 flex-shrink-0" />
                  <span>{speaker.organization}</span>
                </div>
              )}
              {speaker.country && (
                <div className="flex items-center gap-2">
                  <MapPin className="h-4 w-4 flex-shrink-0" />
                  <span>{speaker.country}</span>
                </div>
              )}
              {otherLinks[0] && (
                <div className="flex items-center gap-2">
                  <LinkIcon className="h-4 w-4 flex-shrink-0" />
                  <a href={otherLinks[0].link} target="_blank" rel="noopener noreferrer"
                    className="text-muted-foreground hover:text-foreground hover:underline truncate">
                    {otherLinks[0].link.replace(/^https?:\/\//, '')}
                  </a>
                </div>
              )}
              {twitter && (
                <div className="flex items-center gap-2">
                  <Twitter className="h-4 w-4 flex-shrink-0" />
                  <a href={twitter} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground hover:underline">
                    @{twitter.split('/').pop()}
                  </a>
                </div>
              )}
              {linkedin && (
                <div className="flex items-center gap-2">
                  <Linkedin className="h-4 w-4 flex-shrink-0" />
                  <a href={linkedin} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground hover:underline">
                    LinkedIn
                  </a>
                </div>
              )}
              {github && (
                <div className="flex items-center gap-2">
                  <GithubIcon className="h-4 w-4 flex-shrink-0" />
                  <a href={github} target="_blank" rel="noopener noreferrer" className="text-muted-foreground hover:text-foreground hover:underline">
                    {github.split('/').pop()}
                  </a>
                </div>
              )}
            </div>

            {/* Skill Tags */}
            {speaker.skill_tags && speaker.skill_tags.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Expertise</p>
                <div className="flex flex-wrap gap-1.5">
                  {speaker.skill_tags.map((skill) => (
                    <span
                      key={skill.id}
                      className="px-2.5 py-0.5 rounded-full text-xs font-medium bg-muted border border-border text-muted-foreground hover:border-foreground/40 hover:text-foreground transition-colors cursor-default"
                    >
                      {skill.name}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Achievements */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Achievements</p>
                  <span className="text-[10px] text-amber-500 font-semibold bg-amber-500/10 border border-amber-500/25 px-1.5 py-0.5 rounded-full">
                    {liveSpeakerBadges.length > 0 
                      ? `${claimedBadgesCount + (isOwnProfile ? eligibleBadgesCount : 0)}/${liveSpeakerBadges.length}`
                      : `${unlockedCount}/${achievements.length}`}
                  </span>
                </div>
                <button 
                  onClick={() => setActiveTab('badges')}
                  className="text-[10px] text-amber-500 hover:text-amber-400 border border-amber-500/30 bg-amber-500/10 hover:bg-amber-500/20 px-2 py-0.5 rounded-full flex items-center gap-1 transition-colors"
                >
                  <Award className="h-2.5 w-2.5" /> View Badges
                </button>
              </div>
              <div 
                onClick={() => setActiveTab('badges')}
                className="flex flex-wrap gap-2 cursor-pointer group"
                title="View on-chain badges on Base"
              >
                {liveSpeakerBadges.length > 0 ? (
                  liveSpeakerBadges.map((b) => {
                    const isClaimed = b.status === 'claimed';
                    const isEligible = b.status === 'eligible';
                    return (
                      <div
                        key={b.badge.token_id}
                        title={`${b.badge.name} (${isClaimed ? 'Verified on Base' : isEligible ? 'Eligible to Claim' : 'Locked'})`}
                        className={`relative w-10 h-10 rounded-full border flex items-center justify-center p-0.5 hover:scale-110 transition-all ${
                          isClaimed
                            ? 'bg-amber-500/15 border-amber-500/50 shadow-[0_0_12px_rgba(245,158,11,0.25)]'
                            : isEligible
                            ? 'bg-blue-500/15 border-blue-500/50 shadow-[0_0_10px_rgba(59,130,246,0.25)]'
                            : 'bg-muted/30 border-border/40 opacity-30 grayscale hover:opacity-50'
                        }`}
                      >
                        <AwardBadgeIcon
                          badgeId={b.badge.token_id}
                          tier={b.badge.tier}
                          isLocked={!isClaimed && !isEligible}
                          size={28}
                        />
                      </div>
                    );
                  })
                ) : (
                  achievements.map((a) => (
                    <div
                      key={a.label}
                      title={a.hint}
                      className={`relative w-10 h-10 rounded-full border flex items-center justify-center text-lg hover:scale-110 transition-all ${
                        a.unlocked
                          ? a.colorClass
                          : 'bg-muted/30 border-border/40 opacity-30 grayscale hover:opacity-50'
                      }`}
                    >
                      {a.emoji}
                    </div>
                  ))
                )}
                <div className="w-10 h-10 rounded-full border-2 border-dashed border-border group-hover:border-amber-500/60 flex items-center justify-center text-muted-foreground group-hover:text-amber-500 transition-colors" title="View all badges">
                  <span className="text-xs font-bold">+</span>
                </div>
              </div>
              <p className="text-[11px] text-muted-foreground leading-snug">
                {claimedBadgesCount > 0
                  ? `Earned ${claimedBadgesCount} verified on-chain badge${claimedBadgesCount > 1 ? 's' : ''} on Base. Click to view.`
                  : 'Earn verifiable on-chain Soulbound badges for speaking milestones on Base. Click to view.'}
              </p>
            </div>
          </motion.aside>

          {/* ══════════════════════════════════════════════════════════════════════
              RIGHT MAIN CONTENT
          ══════════════════════════════════════════════════════════════════════ */}
          <motion.main
            className="flex-1 min-w-0 space-y-5"
            initial={prefersReduced ? {} : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.35, delay: 0.08, ease: [0.16, 1, 0.3, 1] as const }}
          >

            {/* Stats strip */}
            {(() => {
              const avgRating = speaker?.average_rating ?? speaker?.feedback_summary?.overall_rating?.average ?? null;
              const reviewsCount = speaker?.total_reviews ?? speaker?.feedback_summary?.total_count ?? 0;

              return (
                <div className="grid grid-cols-3 gap-3">
                  {[
                    {
                      icon: Users,
                      label: 'Followers',
                      value: followersCount,
                      subtitle: 'Community',
                      onClick: () => showFollowList('followers'),
                    },
                    {
                      icon: Mic,
                      label: 'Talk Presentations',
                      value: totalTalks,
                      subtitle: 'Experiences',
                      onClick: () => setActiveTab('talks'),
                    },
                    {
                      icon: Star,
                      label: 'Rating',
                      value: avgRating !== null ? (
                        <span className="flex items-baseline gap-1">
                          <span className="text-yellow-500 text-xl leading-none">★</span>
                          <span>{Number(avgRating).toFixed(1)}</span>
                          <span className="text-xs text-muted-foreground font-normal">/10</span>
                        </span>
                      ) : (
                        '—'
                      ),
                      subtitle: reviewsCount > 0 ? `${reviewsCount} verified review${reviewsCount !== 1 ? 's' : ''}` : 'No reviews yet',
                      onClick: reviewsCount > 0 ? () => setActiveTab('reviews') : undefined,
                    },
                  ].map(({ icon: Icon, label, value, subtitle, onClick }) => (
                    <div
                      key={label}
                      onClick={onClick}
                      className={`bg-card border border-border rounded-lg p-4 flex flex-col justify-between gap-1 transition-all ${
                        onClick ? 'cursor-pointer hover:border-foreground/30 hover:bg-muted/40 shadow-sm' : ''
                      }`}
                    >
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Icon className="h-3.5 w-3.5 text-muted-foreground" />
                        {label}
                      </div>
                      <div className="text-2xl font-bold text-foreground">{value}</div>
                      <div className="text-[11px] text-muted-foreground truncate">{subtitle}</div>
                    </div>
                  ))}
                </div>
              );
            })()}

            {/* Tab bar */}
            <div className="border-b border-border flex gap-0 overflow-x-auto">
              {(['overview', 'talks', 'badges', 'reviews', 'contact'] as const).map((tab) => {
                const reviewsCount = speaker?.total_reviews ?? speaker?.feedback_summary?.total_count ?? 0;
                return (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-4 py-2 text-sm font-medium capitalize border-b-2 transition-all whitespace-nowrap flex items-center gap-1.5 ${
                      activeTab === tab
                        ? 'border-foreground text-foreground'
                        : 'border-transparent text-muted-foreground hover:text-foreground hover:border-muted-foreground'
                    }`}
                  >
                    {tab === 'overview' ? (
                      'Overview'
                    ) : tab === 'talks' ? (
                      'Speaking History'
                    ) : tab === 'badges' ? (
                      <>
                        <Award className="h-4 w-4 text-amber-500" />
                        <span>Badges</span>
                        <span className="text-[10px] bg-amber-500/15 text-amber-500 border border-amber-500/30 px-1.5 py-0.2 rounded-full font-bold ml-0.5">
                          Web3
                        </span>
                      </>
                    ) : tab === 'reviews' ? (
                      <>
                        <Star className="h-4 w-4 text-yellow-500" />
                        <span>Reviews</span>
                        {reviewsCount > 0 && (
                          <span className="text-[10px] bg-yellow-500/15 text-yellow-500 border border-yellow-500/30 px-1.5 py-0.2 rounded-full font-bold ml-0.5">
                            {reviewsCount}
                          </span>
                        )}
                      </>
                    ) : (
                      'Contact'
                    )}
                  </button>
                );
              })}
            </div>

            {/* ── OVERVIEW TAB ────────────────────────────────────────────────── */}
            {activeTab === 'overview' && (
              <div className="space-y-5">
                {/* README-style About card */}
                <div className="bg-card border border-border rounded-lg overflow-hidden">
                  <div className="flex items-center gap-2 border-b border-border px-4 py-2.5">
                    <GithubIcon className="h-4 w-4 text-muted-foreground" />
                    <span className="text-sm text-muted-foreground">
                      <span className="text-foreground font-medium">{speaker.slug || speakerName}</span>
                      {' '}/{' '}
                      <span className="text-foreground font-medium">README.md</span>
                    </span>
                  </div>
                  <div className="p-5 space-y-4">
                    <h2 className="text-xl font-bold">
                      Hey, I&apos;m {speakerName.split(' ')[0]} 👋
                    </h2>
                    {speaker.long_bio ? (
                      <p className="text-muted-foreground leading-relaxed whitespace-pre-wrap text-sm">
                        {speaker.long_bio}
                      </p>
                    ) : speaker.short_bio ? (
                      <p className="text-muted-foreground leading-relaxed text-sm">{speaker.short_bio}</p>
                    ) : (
                      <p className="text-muted-foreground italic text-sm">This speaker hasn&apos;t written a bio yet.</p>
                    )}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                      {[
                        speaker.organization && { icon: Building2, text: speaker.organization },
                        speaker.country     && { icon: MapPin,    text: speaker.country },
                      ].filter(Boolean).map((item: any, i) => (
                        <div key={i} className="flex items-center gap-2 text-sm text-muted-foreground">
                          <item.icon className="h-4 w-4 text-muted-foreground flex-shrink-0" />
                          {item.text}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Skills section */}
                {speaker.skill_tags && speaker.skill_tags.length > 0 && (
                  <div className="bg-card border border-border rounded-lg p-5 space-y-3">
                    <h3 className="text-sm font-semibold flex items-center gap-2">
                      <Award className="h-4 w-4 text-muted-foreground" />
                      Skills &amp; Expertise
                    </h3>
                    <div className="flex flex-wrap gap-2">
                      {speaker.skill_tags.map((skill) => (
                        <div
                          key={skill.id}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-background border border-border rounded-md text-sm hover:border-foreground/40 transition-colors group"
                        >
                          <span className="w-2 h-2 rounded-full bg-muted-foreground/50 group-hover:bg-foreground transition-colors" />
                          <span className="text-foreground">{skill.name}</span>
                          {skill.duration && (
                            <span className="text-muted-foreground text-xs">· {skill.duration}yr{skill.duration > 1 ? 's' : ''}</span>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Web3 Achievements & Badges Card */}
                <div className="bg-card border border-primary/20 bg-gradient-to-br from-card via-card to-primary/5 rounded-xl p-4 sm:p-5 shadow-xs space-y-3.5">
                  <div className="flex items-start gap-3">
                    <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-primary/10 border border-primary/20 flex items-center justify-center flex-shrink-0 text-primary mt-0.5">
                      <Award className="h-4 w-4 sm:h-5 sm:w-5" />
                    </div>

                    <div className="flex-1 min-w-0 space-y-1.5">
                      {/* Title & Status Pill */}
                      <div className="flex flex-wrap items-center justify-between gap-1.5 sm:gap-2">
                        <h3 className="text-sm font-semibold text-foreground leading-tight">
                          Web3 Badges &amp; On-Chain Reputation
                        </h3>
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-400 bg-emerald-500/10 border border-emerald-500/25 px-2.5 py-0.5 rounded-full whitespace-nowrap flex-shrink-0">
                          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse" />
                          Live on Base
                        </span>
                      </div>

                      <p className="text-xs text-muted-foreground leading-relaxed">
                        Speakers earn permanent, non-transferable Soulbound tokens for stage milestones and audience reviews. Share your verified credentials directly to LinkedIn and X.
                      </p>

                      {/* Feature Pills */}
                      <div className="flex flex-wrap gap-1.5 sm:gap-2 pt-1">
                        {[
                          { label: 'Soulbound Tokens', icon: '🏅' },
                          { label: 'Base L2', icon: '⚡' },
                          { label: 'Audience Proofs', icon: '⭐' },
                          { label: 'LinkedIn Verifiable', icon: '🔗' },
                        ].map((t) => (
                          <span
                            key={t.label}
                            className="inline-flex items-center gap-1 text-[11px] text-muted-foreground border border-border/80 bg-background/60 px-2.5 py-0.5 rounded-full whitespace-nowrap shadow-2xs"
                          >
                            <span>{t.icon}</span>
                            <span>{t.label}</span>
                          </span>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Action Row */}
                  <div className="flex items-center justify-end pt-2 border-t border-border/40">
                    <Button 
                      size="sm" 
                      onClick={() => setActiveTab('badges')}
                      className="w-full sm:w-auto text-xs h-8 bg-primary/10 hover:bg-primary/20 text-primary border border-primary/30 font-medium"
                      variant="outline"
                    >
                      View Badges →
                    </Button>
                  </div>
                </div>
              </div>
            )}

            {/* ── SPEAKING HISTORY TAB ──────────────────────────────────────── */}
            {activeTab === 'talks' && (
              <div className="bg-card border border-border rounded-lg p-5">
                <h3 className="text-sm font-semibold mb-4 flex items-center gap-2">
                  <Mic className="h-4 w-4 text-muted-foreground" />
                  Stage History
                </h3>
                <ExperiencesList
                  speakerSlug={speaker?.slug || id}
                  speakerId={speaker?.id}
                  speakerName={speakerName}
                  onCountChange={setTotalTalks}
                />
              </div>
            )}

            {/* ── BADGES TAB ────────────────────────────────────────────────── */}
            {activeTab === 'badges' && (
              <div className="space-y-4">
                <BadgesGallery 
                  userBadges={dynamicBadgesState}
                  speakerSlug={speaker?.slug || id}
                  isOwner={isOwnProfile}
                  compact={true}
                />
              </div>
            )}

            {/* ── REVIEWS TAB ────────────────────────────────────────────────── */}
            {activeTab === 'reviews' && (() => {
              const avgRating = speaker?.average_rating ?? speaker?.feedback_summary?.overall_rating?.average ?? null;
              const reviewsCount = speaker?.total_reviews ?? speaker?.feedback_summary?.total_count ?? 0;

              return (
                <div className="space-y-5">
                  <div className="bg-card border border-border rounded-lg p-5 sm:p-6 space-y-6">
                    {/* Header */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-border pb-5">
                      <div>
                        <h3 className="text-base font-bold flex items-center gap-2 text-foreground">
                          <Star className="h-4 w-4 text-yellow-500 fill-yellow-500" />
                          Audience Ratings &amp; Feedback
                        </h3>
                        <p className="text-xs text-muted-foreground mt-1">
                          Verified ratings submitted via QR code during {speakerName.split(' ')[0]}&apos;s stage presentations.
                        </p>
                      </div>
                      {avgRating !== null && (
                        <div className="flex items-center gap-3 bg-muted/40 border border-border px-4 py-2 rounded-xl flex-shrink-0">
                          <div className="text-2xl font-black text-foreground flex items-baseline gap-1">
                            <span className="text-yellow-500">★</span>
                            <span>{Number(avgRating).toFixed(1)}</span>
                            <span className="text-xs text-muted-foreground font-normal">/10</span>
                          </div>
                          <div className="text-right text-xs text-muted-foreground">
                            <p className="font-semibold text-foreground">{reviewsCount} Verified</p>
                            <p>Audience Reviews</p>
                          </div>
                        </div>
                      )}
                    </div>

                    {reviewsCount === 0 ? (
                      <div className="text-center py-12 space-y-2">
                        <Star className="h-10 w-10 text-muted-foreground mx-auto opacity-30" />
                        <h4 className="text-sm font-semibold">No Audience Reviews Yet</h4>
                        <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                          When attendees scan QR codes during this speaker&apos;s talks, their verified ratings and insights will appear here.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-6">
                        {/* Criteria Breakdown Grid */}
                        <div className="space-y-3">
                          <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                            Performance Criteria Breakdown (1 - 10)
                          </h4>
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                            {[
                              {
                                label: 'Speaker Knowledge',
                                icon: '🧠',
                                score: speaker?.feedback_summary?.speaker_knowledge?.average ?? avgRating,
                              },
                              {
                                label: 'Content Depth',
                                icon: '💡',
                                score: speaker?.feedback_summary?.content_depth?.average ?? avgRating,
                              },
                              {
                                label: 'Audience Engagement',
                                icon: '🔥',
                                score: speaker?.feedback_summary?.engagement?.average ?? avgRating,
                              },
                              {
                                label: 'Practical Relevance',
                                icon: '🎯',
                                score: speaker?.feedback_summary?.practical_relevance?.average ?? avgRating,
                              },
                              {
                                label: 'Clarity & Delivery',
                                icon: '🗣️',
                                score: speaker?.feedback_summary?.clarity?.average ?? avgRating,
                              },
                              {
                                label: 'Overall Rating',
                                icon: '⭐',
                                score: avgRating,
                              },
                            ].map((item) => {
                              const val = typeof item.score === 'number' ? Number(item.score.toFixed(1)) : 0;
                              const pct = Math.min(Math.max((val / 10) * 100, 0), 100);
                              return (
                                <div
                                  key={item.label}
                                  className="bg-background border border-border rounded-lg p-3.5 space-y-2"
                                >
                                  <div className="flex items-center justify-between text-xs">
                                    <span className="font-medium text-foreground flex items-center gap-1.5">
                                      <span>{item.icon}</span>
                                      {item.label}
                                    </span>
                                    <span className="font-bold text-foreground">
                                      {val} <span className="text-muted-foreground font-normal">/ 10</span>
                                    </span>
                                  </div>
                                  <div className="w-full bg-muted rounded-full h-2 overflow-hidden">
                                    <div
                                      className="bg-primary h-2 rounded-full transition-all duration-500"
                                      style={{ width: `${pct}%` }}
                                    />
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>

                        {/* Info footer banner */}
                        <div className="bg-muted/30 border border-border/80 rounded-lg p-3.5 text-xs text-muted-foreground flex items-center gap-2">
                          <span className="text-base">🛡️</span>
                          <span>
                            Ratings are cryptographically hashed and rate-limited to ensure authentic feedback from verified attendees.
                          </span>
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })()}

            {/* ── CONTACT TAB ───────────────────────────────────────────────── */}
            {activeTab === 'contact' && (
              <div className="space-y-4">
                <div className="bg-card border border-border rounded-lg p-5 space-y-4">
                  <h3 className="text-sm font-semibold flex items-center gap-2">
                    <Globe className="h-4 w-4 text-muted-foreground" />
                    Connect with {speakerName.split(' ')[0]}
                  </h3>

                  {speaker.social_links && speaker.social_links.length > 0 ? (
                    <div className="space-y-2">
                      {speaker.social_links.map((link, i) => (
                        <a
                          key={i}
                          href={link.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="flex items-center justify-between p-3 bg-background border border-border rounded-md hover:border-foreground/30 transition-all group"
                        >
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center flex-shrink-0">
                              <ExternalLink className="h-4 w-4 text-muted-foreground" />
                            </div>
                            <div>
                              <p className="text-sm font-medium">{link.name}</p>
                              <p className="text-xs text-muted-foreground truncate max-w-[260px]">{link.link}</p>
                            </div>
                          </div>
                          <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground transition-colors" />
                        </a>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground italic">
                      {isOwnProfile ? (
                        <>
                          You haven&apos;t added any contact links yet.{' '}
                          <Link href="/profile" className="text-orange-500 hover:underline not-italic">
                            Add them in your settings
                          </Link>
                          .
                        </>
                      ) : (
                        'No contact links added yet.'
                      )}
                    </p>
                  )}
                </div>

                {/* Request to speak */}
                {isOwnProfile ? null : isAuthenticated ? (
                  <Link href={`/speakers/${id}/request`}>
                    <div className="bg-card border border-border rounded-lg p-5 flex items-center justify-between hover:border-foreground/40 transition-colors cursor-pointer group">
                      <div>
                        <p className="text-sm font-semibold flex items-center gap-2">
                          <Mic className="h-4 w-4 text-muted-foreground" />
                          Invite to your event
                        </p>
                        <p className="text-xs text-muted-foreground mt-1">Send a speaker request via organization or email</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                    </div>
                  </Link>
                ) : (
                  <Link href="/signin">
                    <div className="bg-card border border-border rounded-lg p-5 flex items-center justify-between hover:border-foreground/40 transition-colors cursor-pointer group">
                      <div>
                        <p className="text-sm font-semibold">Sign in to invite this speaker</p>
                        <p className="text-xs text-muted-foreground mt-1">Join SpeakWise to request speakers for your events</p>
                      </div>
                      <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:translate-x-1 transition-transform" />
                    </div>
                  </Link>
                )}
              </div>
            )}

            {/* ── FOLLOWERS / FOLLOWING PAGE ─────────────────────────────────── */}
            {(activeTab === 'followers' || activeTab === 'following') && (
              <div ref={followListRef} className="space-y-4">
                {/* Header with back button */}
                <div className="flex items-center gap-3">
                  <button
                    onClick={() => setActiveTab('overview')}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1"
                  >
                    ← Back to profile
                  </button>
                </div>

                <div className="flex items-center gap-3 pb-2 border-b border-border">
                  <Users className="h-5 w-5 text-muted-foreground" />
                  <h2 className="text-lg font-semibold capitalize">{activeTab}</h2>
                  <span className="text-sm text-muted-foreground">
                    {activeTab === 'followers' ? followersCount : followingCount}
                  </span>
                </div>

                {followListLoading ? (
                  <div className="flex justify-center py-16">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : followList.length === 0 ? (
                  <div className="text-center py-16 space-y-2">
                    <Users className="h-10 w-10 text-muted-foreground mx-auto opacity-40" />
                    <p className="text-sm text-muted-foreground">
                      {activeTab === 'followers'
                        ? `${speakerName.split(' ')[0]} doesn’t have any followers yet.`
                        : `${speakerName.split(' ')[0]} isn’t following anyone yet.`}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {followList.map((person) => (
                      <div
                        key={person.id}
                        className="bg-card border border-border rounded-lg p-4 flex items-start gap-4 hover:bg-muted/30 transition-colors"
                      >
                        {/* Avatar */}
                        <Link href={person.slug ? `/speakers/${person.slug}` : '#'}>
                          <Avatar className="h-12 w-12 flex-shrink-0">
                            <AvatarImage
                              src={person.avatar ? getAvatarUrl(person.avatar) : undefined}
                              alt={person.full_name}
                            />
                            <AvatarFallback className="bg-muted text-muted-foreground text-sm font-bold">
                              {getInitials(person.full_name)}
                            </AvatarFallback>
                          </Avatar>
                        </Link>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <Link
                            href={person.slug ? `/speakers/${person.slug}` : '#'}
                            className="text-sm font-semibold hover:text-foreground transition-colors"
                          >
                            {person.full_name}
                          </Link>
                          <p className="text-xs text-muted-foreground">
                            @{person.username}
                          </p>
                          {person.short_bio && (
                            <p className="text-sm text-muted-foreground mt-1 line-clamp-2">
                              {person.short_bio}
                            </p>
                          )}
                          <div className="flex items-center gap-3 mt-2 text-xs text-muted-foreground">
                            {person.organization && (
                              <span className="flex items-center gap-1">
                                <Building2 className="h-3 w-3" />
                                {person.organization}
                              </span>
                            )}
                            {person.country && (
                              <span className="flex items-center gap-1">
                                <MapPin className="h-3 w-3" />
                                {person.country}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* View profile button */}
                        {person.slug && (
                          <Link href={`/speakers/${person.slug}`}>
                            <Button variant="outline" size="sm" className="text-xs flex-shrink-0">
                              View
                            </Button>
                          </Link>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </motion.main>
        </div>
      </div>

      <GiftSpeakerModal
        open={giftModalOpen}
        onOpenChange={setGiftModalOpen}
        speakerSlug={speaker?.slug || id}
        speakerName={speakerName}
        talkId={giftTalkId}
        acceptsUsdc={Boolean(giftOptions?.accepts_usdc)}
        acceptsMobileMoney={Boolean(giftOptions?.accepts_mobile_money)}
      />
    </div>
  );
}
