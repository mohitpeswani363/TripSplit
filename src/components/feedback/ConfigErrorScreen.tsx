import { Alert } from '@/components/ui/Alert'
import { Card } from '@/components/ui/Card'
import { Logo } from '@/components/ui/Logo'

/** Shown instead of the app when Supabase environment variables are missing or invalid. */
export function ConfigErrorScreen({ message }: { message: string }) {
  return (
    <div className="flex min-h-dvh items-center justify-center bg-void-950 px-5 py-12">
      <Card className="w-full max-w-lg p-8">
        <Logo />
        <h1 className="mt-8 font-display text-3xl text-ink-50">TripSplit can’t connect to Supabase</h1>
        <p className="mt-2 text-sm text-ink-300">The app’s connection settings need attention before you can sign in.</p>
        <Alert tone="error" className="mt-6">
          {message}
        </Alert>
        <ol className="mt-6 list-decimal space-y-1.5 pl-5 text-sm text-ink-200">
          <li>
            Open <code className="rounded bg-void-700 px-1 font-mono text-[0.85em] text-ink-50">.env.local</code> next to{' '}
            <code className="rounded bg-void-700 px-1 font-mono text-[0.85em] text-ink-50">package.json</code>.
          </li>
          <li>
            Set <code className="rounded bg-void-700 px-1 font-mono text-[0.85em] text-ink-50">VITE_SUPABASE_URL</code> and{' '}
            <code className="rounded bg-void-700 px-1 font-mono text-[0.85em] text-ink-50">VITE_SUPABASE_PUBLISHABLE_KEY</code>.
          </li>
          <li>
            Stop the dev server (Ctrl + C) and run <code className="rounded bg-void-700 px-1 font-mono text-[0.85em] text-ink-50">npm run dev</code> again.
          </li>
        </ol>
      </Card>
    </div>
  )
}
