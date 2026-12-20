'use client'

import { motion } from 'framer-motion'
import { usePathname } from 'next/navigation'

export function WorkspaceTransition({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  return (
    <motion.div
      key={pathname}
      initial={{ opacity: 0, y: 12, scale: 0.982 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ type: 'spring', stiffness: 320, damping: 26, mass: 0.85 }}
    >
      {children}
    </motion.div>
  )
}
