import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || ''
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || ''
const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY || ''

/**
 * Public Supabase client for client-side and general server operations
 */
export const supabase = createClient(
  supabaseUrl,
  supabaseAnonKey
)

/**
 * Admin Supabase client with service role for privileged backend tasks (e.g. storage management, bypass RLS)
 */
export const supabaseAdmin = createClient(
  supabaseUrl,
  supabaseServiceRoleKey || supabaseAnonKey,
  {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  }
)

export const SUPABASE_BUCKETS = {
  TEACHER_DOCUMENTS: 'teacher-documents',
  SCHOOL_DOCUMENTS: 'school-documents',
  AVATARS: 'avatars',
  SERVICE_REGISTERS: 'service-registers',
} as const

/**
 * Helper to upload a buffer/file to Supabase Storage
 */
export async function uploadToStorage({
  bucket,
  path,
  file,
  contentType,
  upsert = true,
}: {
  bucket: string
  path: string
  file: Buffer | ArrayBuffer | Blob
  contentType?: string
  upsert?: boolean
}) {
  const client = supabaseServiceRoleKey ? supabaseAdmin : supabase
  const { data, error } = await client.storage
    .from(bucket)
    .upload(path, file, {
      contentType,
      upsert,
    })

  if (error) {
    throw new Error(`Supabase storage upload error: ${error.message}`)
  }

  const { data: publicUrlData } = client.storage.from(bucket).getPublicUrl(path)
  return {
    path: data.path,
    publicUrl: publicUrlData.publicUrl,
  }
}

/**
 * Helper to generate a signed URL for private documents
 */
export async function getSignedFileUrl({
  bucket,
  path,
  expiresIn = 3600, // 1 hour default
}: {
  bucket: string
  path: string
  expiresIn?: number
}) {
  const client = supabaseServiceRoleKey ? supabaseAdmin : supabase
  const { data, error } = await client.storage
    .from(bucket)
    .createSignedUrl(path, expiresIn)

  if (error) {
    throw new Error(`Supabase signed URL error: ${error.message}`)
  }

  return data.signedUrl
}

/**
 * Helper to delete a file from Supabase Storage
 */
export async function deleteFromStorage({
  bucket,
  path,
}: {
  bucket: string
  path: string
}) {
  const client = supabaseServiceRoleKey ? supabaseAdmin : supabase
  const { error } = await client.storage.from(bucket).remove([path])

  if (error) {
    throw new Error(`Supabase storage delete error: ${error.message}`)
  }

  return { success: true }
}
