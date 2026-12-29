import React, { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import {
  AlertCircle,
  BookOpen,
  Calendar,
  CheckCircle2,
  Compass,
  FileText,
  LayoutDashboard,
  LoaderCircle,
  LogOut,
  Mail,
  RefreshCw,
  Sparkles,
  User,
  Users,
} from 'lucide-react'
import { Button } from '../components/ui/Button'
import { CareerOnboarding } from '../components/profile/CareerOnboarding'
import { CareerProfileSummary } from '../components/profile/CareerProfileSummary'
import { CareerCounsellor } from '../components/career/CareerCounsellor'
import { CareerExploration } from '../components/career/CareerExploration'
import { CareerInsightsPanel } from '../components/career/CareerInsightsPanel'
import { FamilyDecisionLab } from '../components/career/FamilyDecisionLab'
import { useAuth } from '../context/AuthContext'
import { loadCareerProfile, saveCareerProfile } from '../lib/careerProfiles'
import { loadCareerRecommendations } from '../lib/phase4Services'
import type { CareerProfileData, CareerProfileRecord } from '../types/careerProfile'
import type { CareerRecommendation } from '../types/careerInsights'
import { useSearchParams } from 'react-router-dom'
import studentSilhouette from '../assets/student-silhouette.png'

const currentYear = new Date().getFullYear()

export const DashboardPage: React.FC = () => {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const { user, signOut } = useAuth()
  const [profile, setProfile] = useState<CareerProfileRecord | null>(null)
  const [recommendations, setRecommendations] = useState<CareerRecommendation[]>([])
  const [isInsightsLoading, setIsInsightsLoading] = useState(false)
  const [insightsError, setInsightsError] = useState<string | null>(null)
  const [selectedCareerSlug, setSelectedCareerSlug] = useState('software-engineer')
  const [isLoading, setIsLoading] = useState(true)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [isEditing, setIsEditing] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const [reloadKey, setReloadKey] = useState(0)

  const userId = user?.id
  const metadataName = user?.user_metadata?.full_name
  const displayName =
    (typeof metadataName === 'string' && metadataName) ||
    user?.email?.split('@')[0] ||
    'Student'
  const email = user?.email || 'Not available'
  const dashboardSections = [
    { id: 'overview', label: 'Dashboard', icon: LayoutDashboard },
    { id: 'explore', label: 'Career exploration', icon: BookOpen },
    { id: 'counsellor', label: 'AI counsellor', icon: Sparkles },
    { id: 'family', label: 'Family Decision Lab', icon: Users },
    { id: 'profile', label: 'Career profile', icon: FileText },
  ] as const
  const requestedSection = searchParams.get('view')
  const activeSection = dashboardSections.some((section) => section.id === requestedSection)
    ? requestedSection as (typeof dashboardSections)[number]['id']
    : 'overview'
  const joinedDate = user?.created_at
    ? new Date(user.created_at).toLocaleDateString()
    : 'Today'

  useEffect(() => {
    if (!userId) return

    let isCurrent = true

    loadCareerProfile(userId)
      .then((savedProfile) => {
        if (!isCurrent) return
        setProfile(savedProfile)
        setIsEditing(!savedProfile?.onboarding_completed)
      })
      .catch((error: unknown) => {
        if (!isCurrent) return
        setLoadError(
          error instanceof Error
            ? error.message
            : 'We could not load your career profile. Please try again.',
        )
      })
      .finally(() => {
        if (isCurrent) setIsLoading(false)
      })

    return () => {
      isCurrent = false
    }
  }, [userId, reloadKey])

  useEffect(() => {
    if (!profile?.onboarding_completed) {
      setRecommendations([])
      setInsightsError(null)
      setIsInsightsLoading(false)
      return
    }

    let isCurrent = true
    setIsInsightsLoading(true)
    setInsightsError(null)
    loadCareerRecommendations(profile)
      .then((savedRecommendations) => {
        if (!isCurrent) return
        setRecommendations(savedRecommendations)
        setSelectedCareerSlug((current) =>
          savedRecommendations.some(({ career }) => career.slug === current)
            ? current
            : savedRecommendations[0]?.career.slug ?? 'software-engineer',
        )
      })
      .catch((error: unknown) => {
        if (!isCurrent) return
        setInsightsError(
          error instanceof Error
            ? error.message
            : 'We could not build your career insights. Please try again.',
        )
      })
      .finally(() => {
        if (isCurrent) setIsInsightsLoading(false)
      })

    return () => {
      isCurrent = false
    }
  }, [profile])

  const handleSectionChange = (section: string) => {
    const nextParams = new URLSearchParams(searchParams)
    if (section === 'overview') nextParams.delete('view')
    else nextParams.set('view', section)
    setSearchParams(nextParams)
  }

  const handleAssessCareer = (slug: string) => {
    setSelectedCareerSlug(slug)
    handleSectionChange('overview')
  }

  const handleLogout = async () => {
    await signOut()
    navigate('/')
  }

  const handleRetry = () => {
    setIsLoading(true)
    setLoadError(null)
    setReloadKey((current) => current + 1)
  }

  const handleSaveProfile = async (
    data: CareerProfileData,
    completed: boolean,
    currentStep: number,
  ) => {
    if (!userId) throw new Error('Your session has expired. Sign in again to save your profile.')

    const savedProfile = await saveCareerProfile(userId, data, completed, currentStep)
    setProfile(savedProfile)
    setNotice(
      completed
        ? 'Your career profile has been completed and saved.'
        : 'Your progress has been saved to your account.',
    )
    if (completed) setIsEditing(false)
    return savedProfile
  }

  return (
    <div className="dashboard-shell theme-teal teal-gradient relative isolate flex min-h-screen w-full flex-col">
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden">
        <img
          src={studentSilhouette}
          alt=""
          className="absolute right-[-5rem] top-16 h-[86vh] w-[78vw] max-w-[1100px] object-contain object-right opacity-35 mix-blend-multiply sm:opacity-[0.32] md:right-[-7rem] md:top-8 md:h-[92vh]"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-theme-background/55 via-theme-soft-lemon/45 to-theme-soft-teal/30" />
      </div>

      <header className="teal-gradient relative z-10 sticky top-0 border-b border-white/20 text-white shadow-2xs">
        <div className="flex h-16 w-full items-center justify-between bg-theme-teal/90 px-4 sm:px-6 lg:px-8 xl:px-10">
          <Link to="/" className="group flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-white/15 text-white shadow-xs transition-transform group-hover:scale-105">
              <Compass className="h-5 w-5 stroke-[2.2]" />
            </div>
            <div className="flex flex-col">
              <span className="text-base font-bold text-white transition-colors group-hover:text-white/80">
                Advisora
              </span>
              <span className="-mt-1 text-[9px] font-semibold uppercase tracking-wider text-white/75">
                Student Portal
              </span>
            </div>
          </Link>

          <div className="flex min-w-0 items-center gap-2 sm:gap-3">
            <div className="hidden max-w-xs items-center gap-2 truncate rounded-full border border-white/25 bg-white/10 px-3 py-1.5 text-xs font-medium text-white/90 sm:flex">
              <span className="h-2 w-2 shrink-0 animate-pulse rounded-full bg-white" />
              <span className="truncate">{email}</span>
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={handleLogout}
              icon={<LogOut className="h-4 w-4 text-stone-500" />}
              className="border-theme-border text-stone-700 hover:border-theme-teal/30"
            >
              Sign Out
            </Button>
          </div>
        </div>
        <nav aria-label="Student dashboard" className="w-full overflow-x-auto border-t border-white/20 bg-theme-teal/90 px-4 sm:px-6 lg:px-8 xl:px-10">
          <div className="flex min-w-max items-center gap-1 py-2">
            {dashboardSections.map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                type="button"
                aria-current={activeSection === id ? 'page' : undefined}
                onClick={() => handleSectionChange(id)}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold transition sm:text-sm ${
                  activeSection === id
                    ? 'bg-white text-theme-text shadow-sm'
                    : 'text-white/90 hover:bg-white/15 hover:text-white'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                {label}
              </button>
            ))}
          </div>
        </nav>
      </header>

      <main className="relative z-10 w-full flex-1 space-y-6 px-4 py-6 sm:px-6 sm:py-8 lg:px-8 xl:px-10">
        {activeSection === 'overview' && (
          <>
        <section className="teal-gradient relative overflow-hidden rounded-2xl border border-theme-border/70 p-5 text-theme-text shadow-xl sm:p-7">
          <div className="pointer-events-none absolute right-0 top-0 h-64 w-64 rounded-full bg-theme-teal/20 blur-3xl" />
          <div className="relative z-10 flex flex-col gap-5 rounded-xl bg-white/75 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/70 px-3 py-1 text-xs font-semibold text-theme-text">
                <CheckCircle2 className="h-3.5 w-3.5 text-theme-text" />
                Authenticated student account
              </div>
              <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">
                Welcome, {displayName}!
              </h1>
              <p className="max-w-3xl text-sm leading-relaxed text-theme-text/80 sm:text-base">
                {profile?.onboarding_completed
                  ? 'Your career profile is saved. Review your information or update it whenever your plans change.'
                  : 'Build your career profile one step at a time. Your progress is saved to your account, so you can return whenever you need.'}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-3">
              <div className="rounded-xl border border-white/30 bg-white/65 p-3 text-center backdrop-blur-md">
                <span className="block text-xs uppercase tracking-wider text-theme-text/90">
                  Profile status
                </span>
                <span className="font-bold text-theme-text">
                  {profile?.onboarding_completed ? 'Complete' : 'In progress'}
                </span>
              </div>
            </div>
          </div>
        </section>

        <section className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <AccountCard
            icon={<User className="h-5 w-5" />}
            label="Account name"
            value={displayName}
            iconClass="bg-theme-teal/10 text-theme-teal"
          />
          <AccountCard
            icon={<Mail className="h-5 w-5" />}
            label="Registered email"
            value={email}
            iconClass="bg-theme-teal/10 text-theme-teal"
          />
          <AccountCard
            icon={<Calendar className="h-5 w-5" />}
            label="Member since"
            value={joinedDate}
            iconClass="bg-theme-soft-teal text-stone-700"
          />
        </section>
          </>
        )}

        {notice && (
          <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
            {notice}
          </p>
        )}

        {activeSection === 'family' ? (
          userId
            ? <FamilyDecisionLab userId={userId} ownProfile={profile} />
            : <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-800">Your account session is unavailable. Please sign in again.</p>
        ) : activeSection === 'explore' ? (
          <CareerExploration recommendations={recommendations} onAssessCareer={handleAssessCareer} />
        ) : activeSection === 'counsellor' ? (
          isLoading ? (
            <ProfileLoading />
          ) : loadError ? (
            <ProfileLoadError error={loadError} onRetry={handleRetry} />
          ) : profile?.onboarding_completed ? (
            <CareerCounsellor />
          ) : (
            <FeatureUnavailable
              title="Complete your career profile first"
              description="The counsellor uses your saved interests, skills, education and goals to make its guidance relevant."
              onComplete={() => handleSectionChange('profile')}
            />
          )
        ) : activeSection === 'profile' ? (
          isLoading ? (
            <ProfileLoading />
          ) : loadError ? (
            <ProfileLoadError error={loadError} onRetry={handleRetry} />
          ) : isEditing || !profile?.onboarding_completed ? (
            <CareerOnboarding
              initialProfile={profile}
              initialName={displayName}
              isCompleted={Boolean(profile?.onboarding_completed)}
              onSave={handleSaveProfile}
              onComplete={() => setNotice('Your career profile has been completed and saved.')}
              onCancel={
                profile?.onboarding_completed
                  ? () => {
                      setIsEditing(false)
                      setNotice(null)
                    }
                  : undefined
              }
            />
          ) : (
            <CareerProfileSummary
              profile={profile}
              onEdit={() => {
                setNotice(null)
                setIsEditing(true)
              }}
            />
          )
        ) : isLoading ? (
          <ProfileLoading />
        ) : loadError ? (
          <ProfileLoadError error={loadError} onRetry={handleRetry} />
        ) : isEditing || !profile?.onboarding_completed ? (
          <>
            {profile && (
              <p className="rounded-xl border border-theme-border bg-white/85 px-4 py-3 text-sm text-stone-700">
                Your saved insights will appear here after you finish the profile.
              </p>
            )}
            <CareerOnboarding
              initialProfile={profile}
              initialName={displayName}
              isCompleted={Boolean(profile?.onboarding_completed)}
              onSave={handleSaveProfile}
              onComplete={() => setNotice('Your career profile has been completed and saved.')}
              onCancel={
                profile?.onboarding_completed
                  ? () => {
                      setIsEditing(false)
                      setNotice(null)
                    }
                  : undefined
              }
            />
          </>
        ) : (
          <>
            {isInsightsLoading ? (
              <ProfileLoading message="Building personalized career insights..." />
            ) : insightsError ? (
              <section className="rounded-2xl border border-rose-200 bg-white/90 p-5 shadow-sm sm:p-7">
                <div className="flex items-start gap-3">
                  <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
                  <div className="min-w-0">
                    <h2 className="font-bold text-theme-text">Career insights are unavailable</h2>
                    <p role="alert" className="mt-2 break-words text-sm text-rose-700">{insightsError}</p>
                    <p className="mt-3 text-sm leading-relaxed text-stone-600">
                      Apply <code className="rounded bg-theme-soft-teal/60 px-1.5 py-0.5 text-xs">supabase/migrations/20261229000000_phase4_career_insights_and_family_lab.sql</code> to enable saved recommendations and assessments.
                    </p>
                    <Button variant="outline" size="sm" className="mt-4" onClick={handleRetry} icon={<RefreshCw className="h-4 w-4" />}>
                      Retry insights
                    </Button>
                  </div>
                </div>
              </section>
            ) : (
              <CareerInsightsPanel
                profile={profile}
                recommendations={recommendations}
                selectedCareerSlug={selectedCareerSlug}
                onSelectCareer={setSelectedCareerSlug}
                onExplore={() => handleSectionChange('explore')}
                onCounsel={() => handleSectionChange('counsellor')}
              />
            )}
          </>
        )}
      </main>

      <footer className="teal-gradient relative z-10 mt-auto border-t border-white/20 py-4 text-white">
        <div className="flex w-full flex-col items-center justify-between gap-2 bg-theme-teal/90 px-4 py-2 text-xs text-white/90 sm:flex-row sm:px-6 lg:px-8 xl:px-10">
          <p>© {currentYear} Advisora Platform. All rights reserved.</p>
          <p className="text-white/90">Your profile is private to your account.</p>
        </div>
      </footer>
    </div>
  )
}

const ProfileLoading: React.FC<{ message?: string }> = ({
  message = 'Loading your saved career profile...',
}) => (
  <div className="flex min-h-56 items-center justify-center rounded-2xl border border-theme-border/80 bg-white/85 backdrop-blur-xl">
    <div className="flex items-center gap-3 text-sm font-medium text-stone-600">
      <LoaderCircle className="h-5 w-5 animate-spin text-theme-teal" />
      {message}
    </div>
  </div>
)

const ProfileLoadError: React.FC<{ error: string; onRetry: () => void }> = ({ error, onRetry }) => (
  <section className="rounded-2xl border border-rose-200 bg-white/90 p-5 shadow-lg shadow-theme-teal/[0.04] backdrop-blur-xl sm:p-7">
    <div className="flex items-start gap-3">
      <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
      <div className="min-w-0">
        <h2 className="font-bold text-theme-text">We couldn’t load your career profile</h2>
        <p role="alert" className="mt-2 break-words text-sm text-rose-700">{error}</p>
        <p className="mt-3 text-sm leading-relaxed text-stone-600">
          If the profile table has not been created yet, run
          <code className="mx-1 rounded bg-theme-soft-teal/60 px-1.5 py-0.5 text-xs">supabase/migrations/20261228000000_create_career_profiles.sql</code>
          in your Supabase SQL Editor, then retry.
        </p>
        <Button variant="outline" size="sm" className="mt-4" onClick={onRetry} icon={<RefreshCw className="h-4 w-4" />}>
          Try again
        </Button>
      </div>
    </div>
  </section>
)

const FeatureUnavailable: React.FC<{
  title: string
  description: string
  onComplete: () => void
}> = ({ title, description, onComplete }) => (
  <section className="rounded-2xl border border-white/80 bg-white/85 p-6 shadow-sm backdrop-blur-xl sm:p-8">
    <h1 className="text-xl font-extrabold text-theme-text">{title}</h1>
    <p className="mt-2 max-w-2xl text-sm leading-relaxed text-stone-600">{description}</p>
    <Button type="button" size="sm" className="mt-4" onClick={onComplete}>Complete my profile</Button>
  </section>
)

interface AccountCardProps {
  icon: React.ReactNode
  label: string
  value: string
  iconClass: string
}

const AccountCard: React.FC<AccountCardProps> = ({ icon, label, value, iconClass }) => (
  <div className="flex min-w-0 items-center gap-4 rounded-2xl border border-white/80 bg-white/80 p-4 shadow-sm shadow-theme-teal/[0.04] backdrop-blur-lg sm:p-5">
    <div className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconClass}`}>
      {icon}
    </div>
    <div className="min-w-0">
      <p className="text-xs font-semibold uppercase tracking-wider text-stone-400">{label}</p>
      <p className="truncate text-sm font-bold text-theme-text">{value}</p>
    </div>
  </div>
)
