export function Select(props: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={`w-full rounded-lg border border-[#E4E6EB] bg-white px-3 py-2 text-sm text-[#1C1E21] focus:border-[#1877F2] focus:outline-none focus:ring-2 focus:ring-[#1877F2]/20 ${props.className ?? ''}`}
    />
  )
}
