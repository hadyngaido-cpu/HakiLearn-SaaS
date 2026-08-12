type BadgeProps = {
  children: React.ReactNode
  variant?: 'active' | 'inactive'
}

export function Badge({ children, variant = 'active' }: BadgeProps) {
  const styles = {
    active: 'bg-[#E7F3FF] text-[#1877F2]',
    inactive: 'bg-gray-100 text-gray-500',
  }

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ${styles[variant]}`}
    >
      {children}
    </span>
  )
}
