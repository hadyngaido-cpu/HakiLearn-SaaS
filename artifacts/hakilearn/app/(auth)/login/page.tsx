import { login } from './actions'

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>
}) {
  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F5F7FA]">
      <div className="w-full max-w-sm">
        <div className="mb-8 text-center">
          <h1 className="text-2xl font-bold text-[#1C1E21]">HakiLearn</h1>
          <p className="mt-1 text-sm text-[#65676B]">Sign in to your account</p>
        </div>
        <div className="rounded-xl border border-[#E4E6EB] bg-white p-8 shadow-sm">
          <form className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="email" className="text-sm font-medium text-[#1C1E21]">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="w-full rounded-lg border border-[#E4E6EB] px-3 py-2 text-sm focus:border-[#1877F2] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/20"
            />
          </div>
            <div className="space-y-1.5">
              <label htmlFor="password" className="text-sm font-medium text-[#1C1E21]">
              Password
            </label>
            <input
              id="password"
              name="password"
              type="password"
              required
              autoComplete="current-password"
              className="w-full rounded-lg border border-[#E4E6EB] px-3 py-2 text-sm focus:border-[#1877F2] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/20"
            />
          </div>
          <button
            formAction={login}
            className="w-full rounded-lg bg-[#1877F2] px-3 py-2.5 text-sm font-medium text-white transition-colors hover:bg-[#1664D9]"
          >
            Sign in
          </button>
          </form>
        </div>
        <p className="mt-4 text-center text-xs text-[#65676B]">
          Access is by invitation only.
        </p>
      </div>
    </main>
  )
}
