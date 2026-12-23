import { useEffect } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { apiGet, apiPut } from '../lib/api'
import { profileSchema, TRADES, LANGUAGES, type ProfileValues } from '../lib/schemas'
import { Button, Card, CardHeader, Field, Input, Select, Textarea, Spinner, ErrorState, ProgressBar } from '../components/ui'
import { PageHead } from '../components/Layout'
import { useToast } from '../context/AppContext'

const PROVINCES = ['Punjab', 'Sindh', 'Khyber Pakhtunkhwa', 'Balochistan', 'Gilgit-Baltistan', 'Azad Kashmir', 'Islamabad Capital Territory']
const EDUCATION = ['No formal education', 'Primary', 'Middle', 'Matric', 'Intermediate', 'Diploma / DAE', 'Bachelor or above', 'Vocational certificate']

export default function Profile() {
  const toast = useToast(); const qc = useQueryClient()
  const q = useQuery({ queryKey: ['worker-profile'], queryFn: () => apiGet('/api/worker/profile') })
  const { register, handleSubmit, reset, formState: { errors, isSubmitting, isDirty } } =
    useForm<ProfileValues>({ resolver: zodResolver(profileSchema), defaultValues: { years_experience: 0, trade: '' } })

  useEffect(() => {
    if (!q.data) return
    const p: any = q.data.profile ?? q.data
    reset({
      full_name: p.full_name || '', phone: p.phone || '', trade: p.trade || '',
      years_experience: Number(p.years_experience ?? 0), city: p.city || '', province: p.province || '',
      preferred_language: p.preferred_language || '', current_occupation: p.current_occupation || '',
      employer: p.employer || '', education_level: p.education_level || '',
      qualification_goal: p.qualification_goal || '', bio: p.bio || '',
    })
  }, [q.data, reset])

  const save = useMutation({
    mutationFn: (v: ProfileValues) => apiPut('/api/worker/profile', v),
    onSuccess: () => { toast('Profile saved.'); qc.invalidateQueries({ queryKey: ['worker-profile'] }); qc.invalidateQueries({ queryKey: ['worker-dashboard'] }) },
    onError: (e: any) => toast(e.message || 'Could not save your profile.', 'error'),
  })

  if (q.isLoading) return <><PageHead title="My profile" /><Spinner label="Loading your profile…" /></>
  if (q.isError) return <><PageHead title="My profile" /><Card><ErrorState message={(q.error as Error)?.message} onRetry={() => q.refetch()} /></Card></>
  const completion = Number((q.data as any)?.profile_completion ?? (q.data as any)?.profile?.profile_completion ?? 0)

  return <><PageHead title="My profile" subtitle="Assessors use this to understand your background. Keep it accurate and up to date." />
    {completion > 0 && <Card className="mb-5 p-5"><ProgressBar value={completion} label="Profile completion" /></Card>}
    <form onSubmit={handleSubmit(v => save.mutateAsync(v))} noValidate>
      <Card><CardHeader title="Personal details" />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <Field label="Full name" htmlFor="full_name" error={errors.full_name?.message}><Input id="full_name" autoComplete="name" {...register('full_name')} /></Field>
          <Field label="Phone number" htmlFor="phone" error={errors.phone?.message}><Input id="phone" type="tel" autoComplete="tel" placeholder="03XX-XXXXXXX" {...register('phone')} /></Field>
          <Field label="City" htmlFor="city"><Input id="city" {...register('city')} /></Field>
          <Field label="Province / region" htmlFor="province"><Select id="province" {...register('province')}>
            <option value="">Select…</option>{PROVINCES.map(p => <option key={p}>{p}</option>)}</Select></Field>
          <Field label="Preferred language" htmlFor="preferred_language"><Select id="preferred_language" {...register('preferred_language')}>
            <option value="">Select…</option>{LANGUAGES.map(l => <option key={l}>{l}</option>)}</Select></Field>
          <Field label="Education level" htmlFor="education_level"><Select id="education_level" {...register('education_level')}>
            <option value="">Select…</option>{EDUCATION.map(e => <option key={e}>{e}</option>)}</Select></Field>
        </div></Card>

      <Card className="mt-5"><CardHeader title="Trade & experience" />
        <div className="grid gap-5 p-5 sm:grid-cols-2">
          <Field label="Trade *" htmlFor="trade" error={errors.trade?.message}><Select id="trade" {...register('trade')}>
            <option value="">Select your trade…</option>{TRADES.map(t => <option key={t}>{t}</option>)}</Select></Field>
          <Field label="Years of experience *" htmlFor="years_experience" error={errors.years_experience?.message}>
            <Input id="years_experience" type="number" min={0} max={60} {...register('years_experience')} /></Field>
          <Field label="Current occupation" htmlFor="current_occupation"><Input id="current_occupation" placeholder="e.g. Self-employed electrician" {...register('current_occupation')} /></Field>
          <Field label="Employer / business (if any)" htmlFor="employer"><Input id="employer" {...register('employer')} /></Field>
          <Field label="Qualification goal" htmlFor="qualification_goal" hint="The qualification or level you are working towards.">
            <Input id="qualification_goal" placeholder="e.g. Electrician Level 2" {...register('qualification_goal')} /></Field>
        </div>
        <div className="px-5 pb-5"><Field label="Summary of your experience" htmlFor="bio" error={errors.bio?.message}
          hint="Describe the work you do, tools you use and jobs you have completed.">
          <Textarea id="bio" rows={5} {...register('bio')} /></Field></div>
      </Card>
      <div className="mt-5 flex items-center gap-3">
        <Button type="submit" size="lg" loading={isSubmitting || save.isPending}>Save profile</Button>
        {isDirty && <span className="text-sm text-slate-500">You have unsaved changes.</span>}
      </div>
    </form></>
}
