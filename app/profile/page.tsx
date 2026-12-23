"use client"

import { useAuth } from "@/contexts/auth-context"
import NextImage from "next/image"
import { ProtectedRoute } from "@/components/auth/protected-route"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { useState, useEffect, Suspense } from "react"
import { toast } from "sonner"
import { userApi, UserProfileResponse } from "@/lib/api/userApi"
import { speakerApi, SkillTag } from "@/lib/api/speakerApi"
import { Upload, X, ArrowRight, Award, Sparkles, Loader2, Pencil, Check, Link2, Building2, Plus, Clock, ExternalLink } from "@/components/icons"
import { CreateOrganizationDialog } from "@/components/organization/create-organization-dialog"
import { organizationApi, type OrganizationProfile, type CreateOrganizationData } from "@/lib/api/organizationApi"
import Link from "next/link"
import { OnboardingTour } from "@/components/onboarding/onboarding-tour"
import { profileOnboardingSteps } from "@/components/onboarding/onboarding-steps"
import { useOnboarding } from "@/hooks/use-onboarding"
import { AddExperienceDialog } from "@/components/speakers/add-experience-dialog"
import { ProfileCompletionTracker } from "@/components/profile/profile-completion-tracker"
import { SkillsCombobox } from "@/components/profile/skills-combobox"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { useRouter, useSearchParams } from "next/navigation"
import { getDefaultAvatar, getAvatarUrl, cn } from "@/lib/utils"
import { AvatarCropDialog } from "@/components/profile/avatar-crop-dialog"
import { getApiErrorMessage, getApiFieldErrors } from "@/lib/utils/api-errors"

// Platforms shown on the Contact tab of a speaker's public profile
const SOCIAL_PLATFORMS = [
    { name: "LinkedIn", placeholder: "https://linkedin.com/in/your-name" },
    { name: "Twitter", placeholder: "https://x.com/your-handle" },
    { name: "GitHub", placeholder: "https://github.com/your-username" },
    { name: "Instagram", placeholder: "https://instagram.com/your-handle" },
    { name: "YouTube", placeholder: "https://youtube.com/@your-channel" },
    { name: "Website", placeholder: "https://your-website.com" },
] as const

const isValidUrl = (value: string) => {
    try {
        const { protocol } = new URL(value)
        return protocol === "http:" || protocol === "https:"
    } catch {
        return false
    }
}

function ProfilePageContent() {
    const { user } = useAuth()
    const router = useRouter()
    const searchParams = useSearchParams()
    const [mounted, setMounted] = useState(false)
    const [isEditing, setIsEditing] = useState(false)
    const [profileData, setProfileData] = useState<UserProfileResponse | null>(null)
    // const [isCreateOrgDialogOpen, setIsCreateOrgDialogOpen] = useState(false)
    const [isLoadingProfile, setIsLoadingProfile] = useState(true)
    const [isSaving, setIsSaving] = useState(false)
    const [isUploadingAvatar, setIsUploadingAvatar] = useState(false)
    const [currentAvatarUrl, setCurrentAvatarUrl] = useState<string | null>(null)
    const [rawImageSrc, setRawImageSrc] = useState<string | null>(null)
    const [cropDialogOpen, setCropDialogOpen] = useState(false)
    // const [organizations, setOrganizations] = useState<Organization[]>([])
    // const [isLoadingOrgs, setIsLoadingOrgs] = useState(false)
    const [showWelcomeBanner, setShowWelcomeBanner] = useState(false)
    const [profileSetupMode, setProfileSetupMode] = useState<"welcome" | "resume" | null>(null)
    const [isOrgUser, setIsOrgUser] = useState(false)
    const [orgProfile, setOrgProfile] = useState<OrganizationProfile | null>(null)
    const [myOrganizations, setMyOrganizations] = useState<OrganizationProfile[]>([])
    const [isLoadingMyOrgs, setIsLoadingMyOrgs] = useState(false)
    const [isLoadingOrg, setIsLoadingOrg] = useState(false)
    const [isSavingOrg, setIsSavingOrg] = useState(false)
    const [orgForm, setOrgForm] = useState({ name: "", description: "", website: "", contact_email: "" })
    const [orgBrandingFile, setOrgBrandingFile] = useState<File | null>(null)
    const [orgBrandingPreview, setOrgBrandingPreview] = useState<string | null>(null)
    const [isEditingOrg, setIsEditingOrg] = useState(false)

    // Welcome OAuth users to profile setup, then remove the query so refreshes don't repeat the toast.
    useEffect(() => {
        const setupMode = searchParams.get('setup')
        const legacyWelcome = searchParams.get('welcome') === 'true' ||
            sessionStorage.getItem('newOAuthUser') === 'true'
        if (setupMode === 'welcome' || setupMode === 'resume' || legacyWelcome) {
            const mode = setupMode === 'resume' ? 'resume' : 'welcome'
            setProfileSetupMode(mode)
            setShowWelcomeBanner(true)
            setIsEditing(true)
            toast.success(
                mode === 'welcome'
                    ? "Welcome to SpeakWise,let's set up your profile."
                    : "Let's finish setting up your profile."
            )
            sessionStorage.removeItem('newOAuthUser')
            if (setupMode) router.replace('/profile')
        }
    }, [router, searchParams])

    // Onboarding
    const { shouldShowOnboarding, completeOnboarding } = useOnboarding('PROFILE')

    // Form state
    const [firstName, setFirstName] = useState('')
    const [lastName, setLastName] = useState('')
    const [username, setUsername] = useState('')
    const [nationality, setNationality] = useState('')
    const [accountFieldErrors, setAccountFieldErrors] = useState<Record<string, string>>({})
    const [organization, setOrganization] = useState("")
    const [shortBio, setShortBio] = useState("")
    const [longBio, setLongBio] = useState("")
    const [country, setCountry] = useState("")
    const [socialLinks, setSocialLinks] = useState<Record<string, string>>({})
    const [skillTags, setSkillTags] = useState<SkillTag[]>([])
    const [avatarKey, setAvatarKey] = useState(Date.now()) // Cache buster for avatar image

    // Mark component as mounted to prevent hydration mismatches
    useEffect(() => {
        setMounted(true)
    }, [])

    // Load profile data on mount
    useEffect(() => {
        if (mounted) {
            loadProfile()
            loadUserOrganizations()
            const profileType = localStorage.getItem('profile_type')
            if (profileType === 'organization') {
                setIsOrgUser(true)
            }
        }
    }, [mounted])

    // Update form state when profile data loads
    useEffect(() => {
        if (profileData) {
            const data = profileData as any
            
            // Handle user data - could be nested under 'user' or at root level
            const userData = data.user || data
            if (userData) {
                setFirstName(userData.first_name || '')
                setLastName(userData.last_name || '')
                setUsername(userData.username || '')
                setNationality(userData.nationality || '')
            }

            // Handle speaker data - could be nested object, array, or at root
            let speakerData = data.speaker
            if (Array.isArray(speakerData) && speakerData.length > 0) {
                speakerData = speakerData[0] // Take first speaker if array
            }
            
            if (speakerData) {
                setOrganization(speakerData.organization || "")
                setShortBio(speakerData.short_bio || "")
                setLongBio(speakerData.long_bio || "")
                setCountry(speakerData.country || "")
                setSocialLinks(
                    Object.fromEntries(
                        ((speakerData.social_links || []) as { name: string; link: string }[]).map((l) => [l.name, l.link]),
                    ),
                )
                // Don't set skillTags here - we load them from /speakers/skills/ endpoint
            }
            
            const hasSpeakerProfile = Array.isArray(data.speaker)
                ? data.speaker.length > 0
                : Boolean(data.speaker)
            if (hasSpeakerProfile) {
                speakerApi.getSkills()
                    .then((skills) => setSkillTags(Array.isArray(skills) ? skills : (skills as any)?.results || []))
                    .catch((error) => {
                        console.error('Failed to load skills:', error)
                        setSkillTags([])
                    })
            } else {
                setSkillTags([])
            }
        }
    }, [profileData])

    const loadProfile = async () => {
        try {
            setIsLoadingProfile(true)
            const userData = await userApi.refreshUserProfile()
            if (localStorage.getItem('profile_type') === 'speaker') {
                try {
                    const speaker = await speakerApi.getProfile()
                    setProfileData({ ...userData, speaker })
                } catch (error: any) {
                    const missingSpeaker =
                        error?.response?.status === 404 ||
                        error?.message?.toLowerCase().includes('speaker profile not found')
                    if (!missingSpeaker) throw error
                    setProfileData(userData)
                }
            } else {
                setProfileData(userData)
            }
        } catch (error) {
            console.error('Failed to load profile:', error)
            toast.error("Failed to load profile")
        } finally {
            setIsLoadingProfile(false)
        }
    }

    const handleSelectOrg = (org: OrganizationProfile) => {
        setOrgProfile(org)
        setOrgForm({
            name: org.name ?? "",
            description: org.description ?? "",
            website: org.website ?? "",
            contact_email: org.contact_email ?? "",
        })
        setOrgBrandingPreview(org.branding || null)
        setIsEditingOrg(false)
        localStorage.setItem("current_organization_id", org.id.toString())
    }

    const handleOrgCreated = (newOrg: OrganizationProfile) => {
        setMyOrganizations(prev => {
            const exists = prev.some(o => o.id === newOrg.id)
            return exists ? prev : [...prev, newOrg]
        })
        handleSelectOrg(newOrg)
        localStorage.setItem("cached_org_profile", JSON.stringify(newOrg))
        toast.success(`Organization "${newOrg.name}" created successfully!`)
    }

    const loadUserOrganizations = async () => {
        try {
            setIsLoadingMyOrgs(true)
            const orgs = await organizationApi.getMyOrganizations()
            setMyOrganizations(orgs)

            if (orgs.length > 0) {
                const currentOrgId = localStorage.getItem("current_organization_id")
                const activeOrg = orgs.find(o => o.id.toString() === currentOrgId) || orgs[0]
                setOrgProfile(activeOrg)
                setOrgForm({
                    name: activeOrg.name ?? "",
                    description: activeOrg.description ?? "",
                    website: activeOrg.website ?? "",
                    contact_email: activeOrg.contact_email ?? "",
                })
                if (activeOrg.branding) setOrgBrandingPreview(activeOrg.branding)
                localStorage.setItem("cached_org_profile", JSON.stringify(activeOrg))
            } else {
                const cached = localStorage.getItem("cached_org_profile")
                if (cached) {
                    try {
                        const org = JSON.parse(cached)
                        if (org?.id) {
                            setOrgProfile(org)
                            setMyOrganizations([org])
                            setOrgForm({
                                name: org.name ?? "",
                                description: org.description ?? "",
                                website: org.website ?? "",
                                contact_email: org.contact_email ?? "",
                            })
                            if (org.branding) setOrgBrandingPreview(org.branding)
                        }
                    } catch { /* ignore */ }
                }
            }
        } catch (error) {
            console.error("Failed to load organizations:", error)
        } finally {
            setIsLoadingMyOrgs(false)
        }
    }

    const handleSaveOrg = async () => {
        if (!orgProfile?.id) return
        setIsSavingOrg(true)
        try {
            const updated = await organizationApi.updateOrganization(orgProfile.id, {
                name: orgForm.name,
                description: orgForm.description || undefined,
                website: orgForm.website || undefined,
                contact_email: orgForm.contact_email || undefined,
                branding: orgBrandingFile ?? undefined,
            })
            setOrgProfile(updated)
            setMyOrganizations(prev => prev.map(o => o.id === updated.id ? updated : o))
            localStorage.setItem("cached_org_profile", JSON.stringify(updated))
            setOrgBrandingFile(null)
            toast.success("Organization profile updated")
            setIsEditingOrg(false)
        } catch (err: any) {
            const detail = err?.response?.data?.detail
            toast.error(typeof detail === "string" ? detail : "Failed to update organization profile")
        } finally {
            setIsSavingOrg(false)
        }
    }

    // const loadOrganizations = async () => {
    //     try {
    //         setIsLoadingOrgs(true)
    //         const data = await organizationApi.getUserOrganizations()
    //         setOrganizations(data)
    //     } catch (error: any) {
    //         if (error?.response?.status !== 404) {
    //             console.error('Failed to load organizations:', error)
    //         }
    //         setOrganizations([])
    //     } finally {
    //         setIsLoadingOrgs(false)
    //     }
    // }

    const handleSaveProfile = async () => {
        const missingRequiredFields = [
            !firstName.trim() && ['first_name', 'First name'],
            !lastName.trim() && ['last_name', 'Last name'],
            !nationality.trim() && ['nationality', 'Nationality'],
        ].filter((field): field is [string, string] => Boolean(field))

        if (missingRequiredFields.length) {
            const errors = Object.fromEntries(
                missingRequiredFields.map(([field, label]) => [field, `${label} is required.`]),
            )
            setAccountFieldErrors(errors)
            toast.error(Object.values(errors).join(' '))
            return
        }

        const socialEntries = Object.entries(socialLinks)
            .map(([name, link]) => [name, link.trim()] as const)
            .filter(([, link]) => link)
        const invalidLink = socialEntries.find(([, link]) => !isValidUrl(link))
        if (invalidLink) {
            toast.error(`Enter a full URL starting with https:// for ${invalidLink[0]}`)
            return
        }

        setAccountFieldErrors({})
        setIsSaving(true)
        try {
            const data = profileData as any
            const speakerData = Array.isArray(data?.speaker) ? data?.speaker[0] : data?.speaker

            const updateData = {
                first_name: firstName,
                last_name: lastName,
                username: username,
                nationality: nationality,
            }

            let updatedSpeaker = speakerData
            if (speakerData?.id) {
                updatedSpeaker = await speakerApi.updateProfile({
                    organization: organization,
                    short_bio: shortBio,
                    long_bio: longBio,
                    country: country,
                    social_links: socialEntries.map(([name, link]) => ({ name, link })),
                })
            }

            const updatedProfile = await userApi.updateUserProfile(updateData)
            setProfileData({ ...updatedProfile, speaker: updatedSpeaker })
            toast.success("Profile updated successfully")
            setIsEditing(false)
        } catch (error: any) {
            console.error('Failed to update profile:', error)
            console.error('Error response:', error.response?.data)
            const data = error.response?.data
            const fieldErrors = getApiFieldErrors(data)
            setAccountFieldErrors(fieldErrors)
            const errorMessage =
                getApiErrorMessage(data) ??
                (error instanceof Error ? error.message : "We couldn't save your profile. Please try again.")
            toast.error(errorMessage)
        } finally {
            setIsSaving(false)
        }
    }

    // Step 1 — user picks a file → open the crop dialog
    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0]
        if (!file) return
        const objectUrl = URL.createObjectURL(file)
        setRawImageSrc(objectUrl)
        setCropDialogOpen(true)
        // Reset input so the same file can be re-selected after cancel
        event.target.value = ''
    }

    // Step 2 — user confirms crop → upload the cropped blob
    const handleCropConfirmed = async (croppedBlob: Blob, previewUrl: string) => {
        setIsUploadingAvatar(true)
        setCurrentAvatarUrl(previewUrl) // optimistic preview

        try {
            const data = profileData as any
            const croppedFile = new File([croppedBlob], 'avatar.jpg', { type: 'image/jpeg' })
            const formData = new FormData()
            formData.append('avatar', croppedFile)

            const response = await fetch(
                `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'}/api/speakers/me/`,
                {
                    method: 'PATCH',
                    headers: { Authorization: `Bearer ${localStorage.getItem('accessToken')}` },
                    body: formData,
                },
            )

            if (!response.ok) {
                const err = await response.json()
                throw new Error(
                    getApiErrorMessage(err, response.status) ??
                        'We couldn’t upload your profile picture. Please try again.',
                )
            }

            const freshSpeaker = await speakerApi.getProfile()
            const newAvatarPath = freshSpeaker?.avatar

            if (newAvatarPath) {
                const apiBase = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'
                const absoluteUrl = newAvatarPath.startsWith('http')
                    ? newAvatarPath
                    : `${apiBase}${newAvatarPath}`
                const newKey = Date.now()
                setAvatarKey(newKey)
                setCurrentAvatarUrl(`${absoluteUrl}?t=${newKey}`)
            }

            setProfileData({ ...data, speaker: freshSpeaker })
            toast.success('Profile picture updated!')
            window.dispatchEvent(new CustomEvent('avatarUpdated'))
        } catch (error: any) {
            console.error('Failed to upload avatar:', error)
            toast.error(error.message || 'Failed to upload avatar')
            setCurrentAvatarUrl(null)
        } finally {
            setIsUploadingAvatar(false)
        }
    }

    // Add an EXISTING skill to user's profile by creating it via POST
    const addSkillTag = async (skill: SkillTag) => {
        // Check if already added
        if (skillTags.some(s => s.id === skill.id)) {
            toast.error("Skill already added")
            return
        }
        
        try {
            // POST to /speakers/skills/ to add the skill to user's profile
            await speakerApi.createSkill({ name: skill.name })
            
            // Update local state
            setSkillTags(prev => [...prev, skill])
            toast.success("Skill added successfully")
        } catch (error) {
            console.error('Failed to add skill:', error)
            toast.error("Failed to add skill")
        }
    }

    // CREATE a brand new skill (that doesn't exist in the system yet)
    const createNewSkill = async (name: string): Promise<SkillTag | null> => {
        try {
            // This creates a new skill tag in the system AND adds it to the user
            const newTag = await speakerApi.createSkill({ name })
            setSkillTags(prev => [...prev, newTag])
            toast.success("Skill created and added")
            return newTag
        } catch (error) {
            console.error('Failed to create skill:', error)
            toast.error("Failed to create skill")
            return null
        }
    }

    // Remove a skill from user's profile
    const removeSkillTag = async (skillId: string) => {
        try {
            // DELETE /speakers/skills/{id}/ to remove from user's profile
            await speakerApi.deleteSkill(skillId)
            
            // Update local state
            setSkillTags(prev => prev.filter(tag => tag.id !== skillId))
            toast.success("Skill removed")
        } catch (error) {
            console.error('Failed to remove skill:', error)
            toast.error("Failed to remove skill")
        }
    }

    const renderOrganizationsCard = () => (
        <Card id="organizations" data-tour="organizations" className="overflow-hidden">
            <CardHeader className="p-4 sm:p-6 pb-2 sm:pb-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="space-y-1">
                        <div className="flex items-center gap-2">
                            <CardTitle className="text-xl sm:text-2xl font-bold">
                                My Organizations
                            </CardTitle>
                            <Badge variant="outline" className="text-xs font-normal">
                                {myOrganizations.length} / 3
                            </Badge>
                        </div>
                        <CardDescription className="text-xs sm:text-sm">
                            Manage your event organizations. You can own up to 3 organizations.
                        </CardDescription>
                    </div>
                    {myOrganizations.length < 3 && (
                        <div>
                            <CreateOrganizationDialog
                                onSuccess={handleOrgCreated}
                                trigger={
                                    <button
                                        type="button"
                                        className="inline-flex items-center justify-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-zinc-900 transition-opacity hover:opacity-90 cursor-pointer shadow-sm w-full sm:w-auto"
                                    >
                                        <Plus className="h-3.5 w-3.5" />
                                        Create Organization
                                    </button>
                                }
                            />
                        </div>
                    )}
                </div>
            </CardHeader>
            <CardContent className="p-4 sm:p-6 pt-0 sm:pt-0">
                {isLoadingMyOrgs && myOrganizations.length === 0 ? (
                    <div className="flex items-center gap-3 text-muted-foreground py-6">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span className="text-sm">Loading organizations…</span>
                    </div>
                ) : myOrganizations.length === 0 ? (
                    <div className="flex flex-col items-center justify-center py-8 px-4 text-center border-2 border-dashed rounded-2xl border-white/10 bg-zinc-900/30">
                        <div className="w-12 h-12 rounded-2xl bg-zinc-800 text-zinc-300 border border-white/10 flex items-center justify-center mb-3">
                            <Building2 className="w-6 h-6" />
                        </div>
                        <h3 className="font-medium text-base text-zinc-200">No organizations yet</h3>
                        <p className="text-sm text-zinc-400 max-w-sm mt-1 mb-5">
                            Create an organization to host events, review speakers, and collaborate with your team.
                        </p>
                        <CreateOrganizationDialog
                            onSuccess={handleOrgCreated}
                            trigger={
                                <button
                                    type="button"
                                    className="inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-semibold text-zinc-900 transition-opacity hover:opacity-90 cursor-pointer shadow-sm"
                                >
                                    <Plus className="w-4 h-4" />
                                    Create Organization
                                </button>
                            }
                        />
                    </div>
                ) : (
                    <div className="space-y-4 sm:space-y-6 pt-2">
                        {/* Multi-org switcher tabs if user owns > 1 */}
                        {myOrganizations.length > 1 && (
                            <div className="flex items-center gap-2 overflow-x-auto [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden py-1">
                                {myOrganizations.map((org) => {
                                    const isSelected = orgProfile?.id === org.id
                                    return (
                                        <button
                                            key={org.id}
                                            type="button"
                                            onClick={() => handleSelectOrg(org)}
                                            className={cn(
                                                "inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-medium transition-all cursor-pointer whitespace-nowrap flex-shrink-0",
                                                isSelected
                                                    ? "bg-white text-zinc-900 font-semibold shadow-sm"
                                                    : "border border-white/10 bg-zinc-900 text-zinc-400 hover:border-white/20 hover:text-white"
                                            )}
                                        >
                                            <span className="max-w-[150px] truncate">{org.name}</span>
                                            {org.status !== 'active' && (
                                                <span
                                                    className={cn(
                                                        "h-1.5 w-1.5 rounded-full flex-shrink-0",
                                                        isSelected ? "bg-amber-600" : "bg-amber-400"
                                                    )}
                                                    title="Under Review"
                                                />
                                            )}
                                        </button>
                                    )
                                })}
                            </div>
                        )}

                        {/* Active org banner & actions */}
                        {orgProfile && (
                            <div className="flex flex-col gap-3 p-3.5 sm:p-4 rounded-2xl bg-zinc-900/60 border border-white/10">
                                <div className="flex items-center justify-between gap-2">
                                    <div className="flex items-center gap-2">
                                        <span className="text-xs font-medium text-zinc-400">Status:</span>
                                        {orgProfile.status === 'active' ? (
                                            <Badge className="bg-emerald-500/10 text-emerald-400 border-emerald-500/20 text-xs">
                                                Active
                                            </Badge>
                                        ) : orgProfile.status === 'rejected' ? (
                                            <Badge variant="destructive" className="text-xs">
                                                Rejected
                                            </Badge>
                                        ) : (
                                            <Badge className="bg-amber-500/10 text-amber-400 border-amber-500/20 text-xs flex items-center gap-1">
                                                <Clock className="w-3 h-3" /> Under Review
                                            </Badge>
                                        )}
                                    </div>

                                    {!isEditingOrg && (
                                        <button
                                            type="button"
                                            onClick={() => setIsEditingOrg(true)}
                                            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-zinc-800/60 px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/20 hover:text-white cursor-pointer"
                                        >
                                            <Pencil className="h-3.5 w-3.5" />
                                            Edit
                                        </button>
                                    )}
                                </div>

                                {!isEditingOrg ? (
                                    <button
                                        type="button"
                                        onClick={() => {
                                            if (orgProfile?.id) {
                                                localStorage.setItem('current_organization_id', orgProfile.id.toString())
                                                localStorage.setItem('profile_type', 'organization')
                                                router.push('/dashboard/organizer')
                                            }
                                        }}
                                        className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-xs font-semibold text-zinc-900 transition-opacity hover:opacity-90 cursor-pointer shadow-sm w-full sm:w-auto self-stretch sm:self-start"
                                    >
                                        <span>Organizer Dashboard</span>
                                        <ArrowRight className="w-3.5 h-3.5" />
                                    </button>
                                ) : (
                                    <div className="grid grid-cols-2 gap-2 pt-1 sm:flex sm:justify-end">
                                        <button
                                            type="button"
                                            onClick={() => setIsEditingOrg(false)}
                                            disabled={isSavingOrg}
                                            className="inline-flex items-center justify-center rounded-xl border border-white/10 bg-zinc-800/60 px-4 py-2 text-xs font-medium text-zinc-300 transition-colors hover:border-white/20 hover:text-white disabled:opacity-50 cursor-pointer"
                                        >
                                            Cancel
                                        </button>
                                        <button
                                            type="button"
                                            onClick={handleSaveOrg}
                                            disabled={isSavingOrg || !orgProfile?.id}
                                            className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-white px-4 py-2 text-xs font-semibold text-zinc-900 transition-opacity hover:opacity-90 disabled:opacity-50 cursor-pointer shadow-sm"
                                        >
                                            {isSavingOrg ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                                            Save
                                        </button>
                                    </div>
                                )}
                            </div>
                        )}

                        {/* Active org details form */}
                        {orgProfile && (
                            <div className="space-y-5">
                                {/* Branding image */}
                                <div className="space-y-2">
                                    <Label>Logo / Branding Image</Label>
                                    <div className="flex items-center gap-4">
                                        <div className="w-20 h-20 rounded-2xl overflow-hidden bg-zinc-800 border border-white/10 flex items-center justify-center flex-shrink-0">
                                            {orgBrandingPreview ? (
                                                <NextImage src={orgBrandingPreview} alt="Branding" width={80} height={80} unoptimized className="w-full h-full object-cover" />
                                            ) : (
                                                <span className="text-xl font-bold text-zinc-300">
                                                    {(orgForm.name || "?").split(" ").map(w => w[0]).join("").slice(0, 2).toUpperCase()}
                                                </span>
                                            )}
                                        </div>
                                        {isEditingOrg && (
                                            <div>
                                                <input
                                                    type="file"
                                                    accept="image/*"
                                                    id="org-branding-upload"
                                                    className="hidden"
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0]
                                                        if (!file) return
                                                        setOrgBrandingFile(file)
                                                        setOrgBrandingPreview(URL.createObjectURL(file))
                                                    }}
                                                />
                                                <label htmlFor="org-branding-upload">
                                                    <span className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 px-4 py-2 text-xs font-medium text-zinc-400 transition-colors hover:border-white/20 hover:text-white cursor-pointer">
                                                        <Upload className="h-3.5 w-3.5" />
                                                        Upload Logo
                                                    </span>
                                                </label>
                                                <p className="text-xs text-muted-foreground mt-1.5">PNG, JPG, WebP — max 5 MB</p>
                                            </div>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="orgName">Organization Name</Label>
                                    <Input
                                        id="orgName"
                                        value={orgForm.name}
                                        onChange={(e) => setOrgForm(f => ({ ...f, name: e.target.value }))}
                                        disabled={!isEditingOrg}
                                        placeholder="Your organization's name"
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="orgDescription">About</Label>
                                    <Textarea
                                        id="orgDescription"
                                        value={orgForm.description}
                                        onChange={(e) => setOrgForm(f => ({ ...f, description: e.target.value }))}
                                        disabled={!isEditingOrg}
                                        placeholder="Describe your organization, mission, and the events you run…"
                                        rows={4}
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="orgWebsite">Website</Label>
                                        <Input
                                            id="orgWebsite"
                                            value={orgForm.website}
                                            onChange={(e) => setOrgForm(f => ({ ...f, website: e.target.value }))}
                                            disabled={!isEditingOrg}
                                            placeholder="https://yourorg.com"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="orgContactEmail">Contact Email</Label>
                                        <Input
                                            id="orgContactEmail"
                                            type="email"
                                            value={orgForm.contact_email}
                                            onChange={(e) => setOrgForm(f => ({ ...f, contact_email: e.target.value }))}
                                            disabled={!isEditingOrg}
                                            placeholder="contact@yourorg.com"
                                        />
                                    </div>
                                </div>
                            </div>
                        )}
                    </div>
                )}
            </CardContent>
        </Card>
    )

    // Prevent hydration mismatch by not rendering until mounted
    if (!mounted || isLoadingProfile || !profileData) {
        return (
            <ProtectedRoute>
                <div className="container py-10">
                    <div className="flex justify-center">
                        <div className="text-lg">Loading profile...</div>
                    </div>
                </div>
            </ProtectedRoute>
        )
    }

    return (
        <ProtectedRoute>
            <div className="container py-10">
                <div className="flex flex-col lg:flex-row gap-6 max-w-6xl mx-auto">
                    {/* Main Content */}
                    <div className="flex-1 flex flex-col space-y-6 max-w-4xl">
                        {/* Org pending approval banner */}
                        {mounted && typeof window !== 'undefined' && localStorage.getItem('profile_type') === 'organization' && orgProfile?.status !== 'active' && (
                            <div className="rounded-xl border border-border bg-muted/20 p-5 flex gap-4">
                                <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-lg bg-muted">
                                    <span className="text-xl">🕐</span>
                                </div>
                                <div>
                                    <p className="font-semibold text-foreground">Organization profile under review</p>
                                    <p className="text-sm text-muted-foreground mt-1">
                                        We review all organization profiles before they go public. This usually takes 1–2 business days. You can update your profile details while you wait.
                                    </p>
                                </div>
                            </div>
                        )}

                        {/* Welcome Banner for new OAuth users */}
                        {showWelcomeBanner && (
                            <Alert className="bg-orange-50 border-orange-200 dark:bg-orange-900/10 dark:border-orange-900/30">
                                <div className="flex items-start justify-between">
                                    <div className="flex">
                                        <Sparkles className="h-5 w-5 text-orange-500 mt-0.5 mr-3" />
                                        <div>
                                            <AlertTitle className="text-orange-800 dark:text-orange-300 text-lg">
                                                {profileSetupMode === 'resume' ? "Let's finish your profile" : "Welcome to SpeakWise"}
                                            </AlertTitle>
                                            <AlertDescription className="text-orange-700 dark:text-orange-400 mt-2">
                                                <p>
                                                    {isOrgUser
                                                        ? "Add your organization's details so people can understand the events you host and how to connect with you."
                                                        : "Add your personal details and professional information so organizers can find you and invite you to speak at their events."}
                                                </p>
                                            </AlertDescription>
                                        </div>
                                    </div>
                                    <Button
                                        variant="ghost"
                                        size="icon"
                                        className="h-6 w-6 text-orange-700 dark:text-orange-400 hover:bg-orange-100 dark:hover:bg-orange-900/20"
                                        onClick={() => setShowWelcomeBanner(false)}
                                    >
                                        <X className="h-4 w-4" />
                                    </Button>
                                </div>
                            </Alert>
                        )}

                        <div className="flex items-start justify-between gap-4">
                            <div className="space-y-1">
                                <h1 className="text-3xl font-bold tracking-tight">Profile</h1>
                                <p className="text-muted-foreground">Manage your personal information</p>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0 pt-1">
                                <TooltipProvider delayDuration={300}>
                                {isEditing ? (
                                    <>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button variant="outline" size="icon" className="rounded-full h-10 w-10" onClick={() => setIsEditing(false)} disabled={isSaving}>
                                                    <X className="h-4 w-4" />
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>Cancel</TooltipContent>
                                        </Tooltip>
                                        <Tooltip>
                                            <TooltipTrigger asChild>
                                                <Button size="icon" className="rounded-full h-10 w-10" onClick={handleSaveProfile} disabled={isSaving}>
                                                    {isSaving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Check className="h-4 w-4" />}
                                                </Button>
                                            </TooltipTrigger>
                                            <TooltipContent>Save Changes</TooltipContent>
                                        </Tooltip>
                                    </>
                                ) : (
                                    <Tooltip>
                                        <TooltipTrigger asChild>
                                            <Button size="icon" className="rounded-full h-10 w-10" onClick={() => setIsEditing(true)}>
                                                <Pencil className="h-4 w-4" />
                                            </Button>
                                        </TooltipTrigger>
                                        <TooltipContent>Edit Profile</TooltipContent>
                                    </Tooltip>
                                )}
                                </TooltipProvider>
                            </div>
                        </div>

                    {/* Profile Picture - First */}
                    <Card data-tour="profile-picture">
                        <CardHeader>
                            <CardTitle>Profile Picture</CardTitle>
                            <CardDescription>Upload your profile picture</CardDescription>
                        </CardHeader>
                        <CardContent>
                            {(() => {
                                const data = profileData as any
                                const speakerData = Array.isArray(data?.speaker) ? data?.speaker[0] : data?.speaker
                                const avatarUrl = speakerData?.avatar

                                // currentAvatarUrl takes priority (optimistic / post-upload)
                                // fallback to the server URL with cache-buster, then default avatar
                                const getAvatarSrc = () => {
                                    if (currentAvatarUrl) return currentAvatarUrl
                                    if (!avatarUrl) return getDefaultAvatar(user?.email || user?.first_name || 'user')
                                    const base = avatarUrl.startsWith('http')
                                        ? avatarUrl
                                        : `${process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8000'}${avatarUrl}`
                                    return `${base}?t=${avatarKey}`
                                }

                                return (
                                    <div className="flex items-center space-x-4">
                                        {/* Avatar preview with upload-progress overlay */}
                                        <div className="relative w-20 h-20 flex-shrink-0">
                                            <NextImage
                                                src={getAvatarSrc()}
                                                alt="Profile"
                                                width={80}
                                                height={80}
                                                unoptimized
                                                className={`w-20 h-20 rounded-full object-cover border-2 border-gray-200 transition-opacity duration-300 ${
                                                    isUploadingAvatar ? 'opacity-40' : 'opacity-100'
                                                }`}
                                            />
                                            {isUploadingAvatar && (
                                                <div className="absolute inset-0 flex items-center justify-center rounded-full bg-black/20">
                                                    <Loader2 className="w-6 h-6 text-white animate-spin" />
                                                </div>
                                            )}
                                        </div>

                                        <div className="flex flex-col space-y-2">
                                            <input
                                                type="file"
                                                accept="image/*"
                                                onChange={handleFileSelect}
                                                className="hidden"
                                                id="avatar-upload"
                                                disabled={isUploadingAvatar}
                                            />
                                            <label htmlFor="avatar-upload">
                                                <Button
                                                    variant="outline"
                                                    className="cursor-pointer"
                                                    asChild
                                                    disabled={isUploadingAvatar}
                                                >
                                                    <span>
                                                        {isUploadingAvatar ? (
                                                            <>
                                                                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                                                                Uploading...
                                                            </>
                                                        ) : (
                                                            <>
                                                                <Upload className="w-4 h-4 mr-2" />
                                                                {avatarUrl ? 'Change Picture' : 'Upload Picture'}
                                                            </>
                                                        )}
                                                    </span>
                                                </Button>
                                            </label>
                                            {avatarUrl && !isUploadingAvatar && (
                                                <p className="text-xs text-muted-foreground">
                                                    Current image: {avatarUrl.split('/').pop()}
                                                </p>
                                            )}
                                            {isUploadingAvatar && (
                                                <p className="text-xs text-orange-500 font-medium animate-pulse">
                                                    Uploading your picture…
                                                </p>
                                            )}
                                        </div>
                                    </div>
                                )
                            })()}
                        </CardContent>
                    </Card>                    {/* Personal Information */}
                    <Card data-tour="personal-info">
                        <CardHeader>
                            <CardTitle>Personal Information</CardTitle>
                            <CardDescription>Your basic account information</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="firstName">
                                            First Name <span aria-hidden="true" className="text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="firstName"
                                            value={firstName}
                                            onChange={(e) => {
                                                const value = e.target.value
                                                setFirstName(value)
                                                if (value.trim()) {
                                                    setAccountFieldErrors((errors) => ({ ...errors, first_name: '' }))
                                                }
                                            }}
                                            disabled={!isEditing}
                                            placeholder="Enter your first name"
                                            required
                                            aria-invalid={Boolean(accountFieldErrors.first_name)}
                                            aria-describedby={accountFieldErrors.first_name ? "firstName-error" : undefined}
                                        />
                                        {accountFieldErrors.first_name && (
                                            <p id="firstName-error" className="text-sm text-destructive" role="alert">
                                                {accountFieldErrors.first_name}
                                            </p>
                                        )}
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="lastName">
                                            Last Name <span aria-hidden="true" className="text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="lastName"
                                            value={lastName}
                                            onChange={(e) => {
                                                const value = e.target.value
                                                setLastName(value)
                                                if (value.trim()) {
                                                    setAccountFieldErrors((errors) => ({ ...errors, last_name: '' }))
                                                }
                                            }}
                                            disabled={!isEditing}
                                            placeholder="Enter your last name"
                                            required
                                            aria-invalid={Boolean(accountFieldErrors.last_name)}
                                            aria-describedby={accountFieldErrors.last_name ? "lastName-error" : undefined}
                                        />
                                        {accountFieldErrors.last_name && (
                                            <p id="lastName-error" className="text-sm text-destructive" role="alert">
                                                {accountFieldErrors.last_name}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="email">Email</Label>
                                    <Input
                                        id="email"
                                        type="email"
                                        value={(profileData as any)?.user?.email || (profileData as any)?.email || ''}
                                        disabled
                                    />
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="username">Username</Label>
                                        <Input
                                            id="username"
                                            value={username}
                                            onChange={(e) => setUsername(e.target.value)}
                                            disabled={!isEditing}
                                            placeholder="Enter your username"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="nationality">
                                            Nationality <span aria-hidden="true" className="text-destructive">*</span>
                                        </Label>
                                        <Input
                                            id="nationality"
                                            value={nationality}
                                            onChange={(e) => {
                                                const value = e.target.value
                                                setNationality(value)
                                                if (value.trim()) {
                                                    setAccountFieldErrors((errors) => ({ ...errors, nationality: '' }))
                                                }
                                            }}
                                            disabled={!isEditing}
                                            placeholder="Enter your nationality"
                                            required
                                            aria-invalid={Boolean(accountFieldErrors.nationality)}
                                            aria-describedby={accountFieldErrors.nationality ? "nationality-error" : undefined}
                                        />
                                        {accountFieldErrors.nationality && (
                                            <p id="nationality-error" className="text-sm text-destructive" role="alert">
                                                {accountFieldErrors.nationality}
                                            </p>
                                        )}
                                    </div>
                                </div>
                            </form>
                        </CardContent>
                    </Card>

                    {/* Organization Section — shown here for org users */}
                    {isOrgUser && renderOrganizationsCard()}

                    {/* Speaker Profile — hidden for org users */}
                    {!isOrgUser && (
                    <Card data-tour="speaker-profile">
                        <CardHeader>
                            <CardTitle>Speaker Profile</CardTitle>
                            <CardDescription>Professional information and bio</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                    <div className="space-y-2">
                                        <Label htmlFor="organization">Organization</Label>
                                        <Input
                                            id="organization"
                                            value={organization}
                                            onChange={(e) => setOrganization(e.target.value)}
                                            disabled={!isEditing}
                                            placeholder="Your company or organization"
                                        />
                                    </div>
                                    <div className="space-y-2">
                                        <Label htmlFor="country">Country</Label>
                                        <Input
                                            id="country"
                                            value={country}
                                            onChange={(e) => setCountry(e.target.value)}
                                            disabled={!isEditing}
                                            placeholder="Your country"
                                        />
                                    </div>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="shortBio">Short Bio</Label>
                                    <Input
                                        id="shortBio"
                                        value={shortBio}
                                        onChange={(e) => setShortBio(e.target.value)}
                                        disabled={!isEditing}
                                        placeholder="A brief description (255 characters max)"
                                        maxLength={255}
                                    />
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="longBio">Biography</Label>
                                    <Textarea
                                        id="longBio"
                                        value={longBio}
                                        onChange={(e) => setLongBio(e.target.value)}
                                        disabled={!isEditing}
                                        placeholder="Tell us about yourself, your experience, and expertise..."
                                        rows={6}
                                    />
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    )}

                    {/* Contact & social links — hidden for org users */}
                    {!isOrgUser && (
                    <Card data-tour="contact-links">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Link2 className="h-5 w-5" />
                                Contact &amp; Social Links
                            </CardTitle>
                            <CardDescription>
                                Shown on the Contact tab of your public profile. Leave a field empty to hide it.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                {SOCIAL_PLATFORMS.map(({ name, placeholder }) => (
                                    <div key={name} className="space-y-2">
                                        <Label htmlFor={`social-${name}`}>{name}</Label>
                                        <Input
                                            id={`social-${name}`}
                                            type="url"
                                            inputMode="url"
                                            value={socialLinks[name] || ""}
                                            onChange={(e) =>
                                                setSocialLinks((prev) => ({ ...prev, [name]: e.target.value }))
                                            }
                                            disabled={!isEditing}
                                            placeholder={placeholder}
                                        />
                                    </div>
                                ))}
                            </div>
                        </CardContent>
                    </Card>
                    )}

                    {/* Skills Management — hidden for org users */}
                    {!isOrgUser && (
                    <Card data-tour="skills">
                        <CardHeader>
                            <CardTitle>Skills & Expertise</CardTitle>
                            <CardDescription>Add your skills and areas of expertise to help organizers find you</CardDescription>
                        </CardHeader>
                        <CardContent>
                            <div className="space-y-4">
                                {/* Skill Combobox - Search existing or create new */}
                                <SkillsCombobox
                                    selectedSkills={skillTags}
                                    onSkillAdd={addSkillTag}
                                    onCreateSkill={createNewSkill}
                                />

                                {/* Current Skills */}
                                <div className="space-y-2">
                                    <Label className="text-sm text-muted-foreground">Your Skills ({skillTags.length})</Label>
                                    {skillTags.length > 0 ? (
                                        <div className="flex flex-wrap gap-2">
                                            {skillTags.map((skill) => (
                                                <Badge 
                                                    key={skill.id} 
                                                    variant="secondary" 
                                                    className="text-sm py-1.5 px-3 flex items-center gap-1.5"
                                                >
                                                    {skill.name}
                                                    <Button
                                                        variant="ghost"
                                                        size="sm"
                                                        className="h-4 w-4 p-0 hover:bg-destructive/20 rounded-full"
                                                        onClick={() => removeSkillTag(skill.id)}
                                                    >
                                                        <X className="w-3 h-3" />
                                                    </Button>
                                                </Badge>
                                            ))}
                                        </div>
                                    ) : (
                                        <div className="text-center py-8 border-2 border-dashed rounded-lg">
                                            <p className="text-muted-foreground text-sm">No skills added yet</p>
                                            <p className="text-xs text-muted-foreground mt-1">
                                                Search for existing skills or create your own
                                            </p>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </CardContent>
                    </Card>
                    )}

                    {/* Speaking Experiences Summary - Only show for speaker users */}
                    {!isOrgUser && profileData?.speaker && (
                        <Card>
                            <CardHeader>
                                <CardTitle className="flex items-center gap-2">
                                    <Award className="w-5 h-5" />
                                    Speaking Experiences
                                </CardTitle>
                                <CardDescription>Manage your conference talks and presentations</CardDescription>
                            </CardHeader>
                            <CardContent>
                                <div className="space-y-4">
                                    <p className="text-sm text-muted-foreground">
                                        Track your speaking engagements, conference talks, and presentations to showcase your expertise.
                                    </p>
                                    <div className="flex flex-col sm:flex-row gap-2">
                                        <Link href="/dashboard/speaker/experiences" className="flex-1">
                                            <Button variant="outline" className="w-full">
                                                Manage Experiences
                                                <ArrowRight className="w-4 h-4 ml-2" />
                                            </Button>
                                        </Link>
                                        <AddExperienceDialog onSuccess={loadProfile} />
                                    </div>
                                </div>
                            </CardContent>
                        </Card>
                    )}

                    {/* Organizations Section — shown for speaker users */}
                    {!isOrgUser && renderOrganizationsCard()}

                    {/* Edit Profile Button - At the bottom */}
                    <Card>
                        <CardContent className="pt-6">
                            <div className="flex justify-end space-x-2">
                                {isEditing ? (
                                    <>
                                        <Button variant="outline" onClick={() => setIsEditing(false)} disabled={isSaving}>Cancel</Button>
                                        <Button onClick={handleSaveProfile} disabled={isSaving}>
                                            {isSaving && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                                            {isSaving ? "Saving..." : "Save Changes"}
                                        </Button>
                                    </>
                                ) : (
                                    <Button onClick={() => setIsEditing(true)}>Edit Profile</Button>
                                )}
                            </div>
                        </CardContent>
                    </Card>
                    </div>

                    {/* Sticky Sidebar - Profile Completion Tracker */}
                    {!isOrgUser && (
                    <div className="hidden lg:block w-72 flex-shrink-0">
                        <div className="sticky top-24">
                            {(() => {
                                const data = profileData as any
                                const speakerData = Array.isArray(data?.speaker) ? data?.speaker[0] : data?.speaker
                                const trackerData = {
                                    user: data?.user || data,
                                    speaker: speakerData ? { ...speakerData, skill_tags: skillTags } : speakerData
                                }
                                return (
                                    <ProfileCompletionTracker 
                                        profileData={trackerData} 
                                        onEditClick={() => setIsEditing(true)} 
                                    />
                                )
                            })()}
                        </div>
                    </div>
                    )}
                </div>
            </div>

            {/* Create Organization Dialog — temporarily hidden (speaker focus) */}
            {/* <CreateOrganizationDialog
                open={isCreateOrgDialogOpen}
                onOpenChange={setIsCreateOrgDialogOpen}
                onSuccess={handleOrganizationSuccess}
            /> */}

            {/* Onboarding Tour */}
            <OnboardingTour
                steps={profileOnboardingSteps}
                run={shouldShowOnboarding && !isLoadingProfile && !isOrgUser}
                onComplete={completeOnboarding}
            />

            {/* Avatar crop dialog — opens when user picks a file */}
            <AvatarCropDialog
                imageSrc={rawImageSrc}
                open={cropDialogOpen}
                onClose={() => setCropDialogOpen(false)}
                onCropComplete={handleCropConfirmed}
            />
        </ProtectedRoute>
    )
}

export default function ProfilePage() {
    return (
        <Suspense fallback={
            <ProtectedRoute>
                <div className="container py-10">
                    <div className="flex justify-center items-center min-h-[400px]">
                        <Loader2 className="h-8 w-8 animate-spin text-orange-500" />
                    </div>
                </div>
            </ProtectedRoute>
        }>
            <ProfilePageContent />
        </Suspense>
    )
}
