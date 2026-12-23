import { z } from 'zod'
export const loginSchema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
})
export const registerSchema = z.object({
  full_name: z.string().min(2, 'Enter your full name'),
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(8, 'Password must be at least 8 characters'),
  role: z.enum(['worker', 'assessor']),
})
export const profileSchema = z.object({
  full_name: z.string().min(2, 'Enter your full name').optional().or(z.literal('')),
  phone: z.string().optional().or(z.literal('')),
  trade: z.string().min(1, 'Select or enter your trade'),
  years_experience: z.coerce.number().min(0, 'Cannot be negative').max(60, 'Enter a realistic value'),
  city: z.string().optional().or(z.literal('')),
  province: z.string().optional().or(z.literal('')),
  preferred_language: z.string().optional().or(z.literal('')),
  current_occupation: z.string().optional().or(z.literal('')),
  employer: z.string().optional().or(z.literal('')),
  education_level: z.string().optional().or(z.literal('')),
  qualification_goal: z.string().optional().or(z.literal('')),
  bio: z.string().max(1000, 'Keep your summary under 1000 characters').optional().or(z.literal('')),
})
export const evidenceSchema = z.object({
  title: z.string().min(3, 'Give this evidence a clear title'),
  category: z.string().min(1, 'Choose a category'),
  description: z.string().max(1000).optional().or(z.literal('')),
})
export type LoginValues = z.infer<typeof loginSchema>
export type RegisterValues = z.infer<typeof registerSchema>
export type ProfileValues = z.infer<typeof profileSchema>
export const TRADES = ['Electrician', 'Plumber', 'Welder', 'Carpenter', 'Mason', 'HVAC Technician', 'Motor Mechanic', 'Tailor / Garment Worker', 'Cook', 'Beautician', 'IT Support', 'Other']
export const EVIDENCE_CATEGORIES = ['Work photo', 'Certificate', 'Employer letter', 'Job record / invoice', 'Training record', 'Reference letter', 'Video', 'Other document']
export const LANGUAGES = ['English', 'Urdu', 'Punjabi', 'Sindhi', 'Pashto', 'Balochi', 'Other']
