/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL: string
  readonly VITE_SUPABASE_PUBLISHABLE_KEY: string
  /** "fake" in the e2e build: use the in-memory backend instead of Supabase. */
  readonly VITE_BACKEND?: 'fake'
}

declare module 'virtual:course' {
  const course: import('./content/types.ts').Course
  export default course
}
