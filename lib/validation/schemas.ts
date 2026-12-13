import { z } from 'zod'

const email = z.string().trim().min(1, 'Email is required').email('Enter a valid email address')

const strongPassword = z
  .string()
  .min(8, 'Use at least 8 characters')
  .regex(/[A-Z]/, 'Include an uppercase letter')
  .regex(/[0-9]/, 'Include a number')

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Password is required'),
  remember: z.boolean(),
})
export type LoginValues = z.infer<typeof loginSchema>

export const signupSchema = z
  .object({
    name: z.string().trim().min(2, 'Enter your full name').max(80, 'Name is too long'),
    email,
    password: strongPassword,
    confirmPassword: z.string().min(1, 'Confirm your password'),
    terms: z.boolean().refine((v) => v, 'You must accept the terms to continue'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
export type SignupValues = z.infer<typeof signupSchema>

export const forgotPasswordSchema = z.object({ email })
export type ForgotPasswordValues = z.infer<typeof forgotPasswordSchema>

export const resetPasswordSchema = z
  .object({
    password: strongPassword,
    confirmPassword: z.string().min(1, 'Confirm your password'),
  })
  .refine((v) => v.password === v.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  })
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>

export const contactSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80),
  email,
  topic: z.enum(['general', 'research', 'partnership', 'privacy'], { message: 'Choose a topic' }),
  message: z.string().trim().min(20, 'Tell us a little more (20 characters minimum)').max(2000, 'Keep it under 2000 characters'),
})
export type ContactValues = z.infer<typeof contactSchema>

export const jobSchema = z.object({
  jobTitle: z.string().trim().min(2, 'Enter the job title').max(120),
  company: z.string().trim().max(120).optional(),
  jobCategory: z.enum(['data-science', 'software-engineering', 'product', 'design', 'marketing', 'operations'], {
    message: 'Choose a category',
  }),
  jobDescription: z
    .string()
    .trim()
    .min(80, 'Paste the full job description (at least 80 characters)')
    .max(12000, 'Job description is too long'),
})
export type JobValues = z.infer<typeof jobSchema>

export const profileSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80),
  email,
  role: z.string().trim().max(80),
})
export type ProfileValues = z.infer<typeof profileSchema>

const optionalUrl = z
  .string()
  .trim()
  .max(200, 'Keep URLs under 200 characters')
  .refine((v) => v === '' || /^https?:\/\/[^\s.]+\.[^\s]+$/i.test(v), 'Enter a full URL starting with https://')

export const PROFILE_BIO_MAX = 280
export const PROFILE_SKILLS_MAX = 15

export const profileDetailsSchema = z.object({
  name: z.string().trim().min(2, 'Enter your name').max(80, 'Keep it under 80 characters'),
  email,
  headline: z.string().trim().max(100, 'Keep it under 100 characters'),
  role: z.string().trim().max(80, 'Keep it under 80 characters'),
  targetRole: z.string().trim().max(80, 'Keep it under 80 characters'),
  location: z.string().trim().max(80, 'Keep it under 80 characters'),
  bio: z.string().trim().max(PROFILE_BIO_MAX, `Keep it under ${PROFILE_BIO_MAX} characters`),
  website: optionalUrl,
  linkedin: optionalUrl,
  skills: z
    .array(z.string().trim().min(1).max(40))
    .max(PROFILE_SKILLS_MAX, `Add up to ${PROFILE_SKILLS_MAX} skills`),
  openToWork: z.boolean(),
})
export type ProfileDetailsValues = z.infer<typeof profileDetailsSchema>

export function passwordStrength(password: string) {
  let score = 0
  if (password.length >= 8) score++
  if (password.length >= 12) score++
  if (/[A-Z]/.test(password) && /[a-z]/.test(password)) score++
  if (/[0-9]/.test(password)) score++
  if (/[^A-Za-z0-9]/.test(password)) score++
  const level = Math.min(4, score)
  return { level, label: ['Too weak', 'Weak', 'Fair', 'Good', 'Strong'][level] }
}

export const ACCEPTED_RESUME_TYPES = {
  'application/pdf': '.pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
} as const
export const MAX_RESUME_BYTES = 5 * 1024 * 1024
