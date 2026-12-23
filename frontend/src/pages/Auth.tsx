import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { Link, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { Button, Card, Field, Input, Select, Logo, DISCLAIMER } from '../components/ui'
import { loginSchema, registerSchema, type LoginValues, type RegisterValues } from '../lib/schemas'
import { apiPost } from '../lib/api'
import { useAuth, useToast, homeForRole } from '../context/AppContext'

function Shell({ title, subtitle, children, footer }: any) {
  return <div className="flex min-h-screen flex-col bg-[#F7F9FC]">
    <header className="mx-auto flex w-full max-w-7xl items-center justify-between px-4 py-4 sm:px-6">
      <Link to="/" aria-label="HunarProof AI home"><Logo /></Link>
      <Link to="/" className="text-sm font-medium text-slate-600 hover:text-teal2-700">← Back to home</Link></header>
    <main className="flex flex-1 items-start justify-center px-4 pb-12 pt-6 sm:pt-12">
      <div className="w-full max-w-md">
        <Card className="p-7 sm:p-8"><h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
          <p className="mt-1.5 text-sm text-slate-500">{subtitle}</p><div className="mt-6">{children}</div></Card>
        <p className="mt-4 text-center text-sm text-slate-600">{footer}</p>
        <p className="mt-5 flex gap-2 text-xs leading-relaxed text-slate-500"><ShieldCheck className="h-4 w-4 shrink-0 text-teal2" />{DISCLAIMER}</p>
      </div></main></div>
}

export function Login() {
  const { user, login } = useAuth(); const toast = useToast(); const nav = useNavigate(); const loc = useLocation()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<LoginValues>({ resolver: zodResolver(loginSchema) })
  if (user) return <Navigate to={homeForRole(user.role)} replace />
  const onSubmit = async (v: LoginValues) => {
    try { const d: any = await apiPost('/api/auth/login', v); login(d.token, d.user); toast(`Welcome back, ${d.user?.full_name || 'there'}.`)
      nav((loc.state as any)?.from || homeForRole(d.user?.role), { replace: true }) }
    catch (e: any) { toast(e.message || 'Sign-in failed. Check your email and password.', 'error') }
  }
  return <Shell title="Sign in" subtitle="Access your evidence portfolio and reviews."
    footer={<>New to HunarProof AI? <Link className="font-semibold text-teal2-700 hover:underline" to="/register">Create an account</Link></>}>
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Field label="Email address" htmlFor="email" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} /></Field>
      <Field label="Password" htmlFor="password" error={errors.password?.message}>
        <Input id="password" type="password" autoComplete="current-password" placeholder="Your password" {...register('password')} /></Field>
      <Button type="submit" loading={isSubmitting} className="w-full" size="lg">Sign in</Button>
    </form></Shell>
}

export function Register() {
  const { user, login } = useAuth(); const toast = useToast(); const nav = useNavigate()
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema), defaultValues: { role: 'worker' } })
  if (user) return <Navigate to={homeForRole(user.role)} replace />
  const onSubmit = async (v: RegisterValues) => {
    try { const d: any = await apiPost('/api/auth/register', v); login(d.token, d.user); toast('Account created. Welcome to HunarProof AI.')
      nav(homeForRole(d.user?.role), { replace: true }) }
    catch (e: any) { toast(e.message || 'Registration failed. Please try again.', 'error') }
  }
  return <Shell title="Create your account" subtitle="Start turning practical skills into verifiable evidence."
    footer={<>Already have an account? <Link className="font-semibold text-teal2-700 hover:underline" to="/login">Sign in</Link></>}>
    <form onSubmit={handleSubmit(onSubmit)} noValidate className="space-y-4">
      <Field label="Full name" htmlFor="full_name" error={errors.full_name?.message}>
        <Input id="full_name" autoComplete="name" placeholder="e.g. Muhammad Ahmad" {...register('full_name')} /></Field>
      <Field label="Email address" htmlFor="email" error={errors.email?.message}>
        <Input id="email" type="email" autoComplete="email" placeholder="you@example.com" {...register('email')} /></Field>
      <Field label="Password" htmlFor="password" error={errors.password?.message} hint="At least 8 characters.">
        <Input id="password" type="password" autoComplete="new-password" placeholder="Choose a password" {...register('password')} /></Field>
      <Field label="I am registering as" htmlFor="role" error={errors.role?.message}
        hint="Assessor accounts may require verification by an assessment centre before cases are assigned.">
        <Select id="role" {...register('role')}>
          <option value="worker">Worker — building my evidence portfolio</option>
          <option value="assessor">Assessor — reviewing worker portfolios</option>
        </Select></Field>
      <Button type="submit" loading={isSubmitting} className="w-full" size="lg">Create account</Button>
    </form></Shell>
}
