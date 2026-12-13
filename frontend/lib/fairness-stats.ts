import type { CounterfactualVariant, FairnessStatistics } from '@/types'
import { createRng, round } from '@/lib/random'

const mean = (values: number[]) => values.reduce((a, b) => a + b, 0) / Math.max(values.length, 1)

/**
 * Computes paired-difference statistics for a set of counterfactual variants.
 * Uses an exact sign-flip permutation test (two-sided) when n ≤ 14 and a
 * seeded percentile bootstrap for the 95% confidence interval.
 */
export function computeFairnessStatistics(variants: CounterfactualVariant[]): FairnessStatistics {
  const diffs = variants.map((v) => v.modified - v.original)
  const n = diffs.length
  if (n === 0) {
    return { variants: 0, meanDifference: 0, meanAbsoluteDifference: 0, pValue: 1, ciLow: 0, ciHigh: 0 }
  }

  const observed = Math.abs(mean(diffs))

  let extreme = 0
  let total = 0
  if (n <= 14) {
    const combos = 1 << n
    for (let mask = 0; mask < combos; mask++) {
      let sum = 0
      for (let i = 0; i < n; i++) sum += mask & (1 << i) ? -diffs[i] : diffs[i]
      if (Math.abs(sum / n) >= observed - 1e-12) extreme++
      total++
    }
  } else {
    const rng = createRng(7)
    for (let r = 0; r < 5000; r++) {
      let sum = 0
      for (let i = 0; i < n; i++) sum += rng() < 0.5 ? -diffs[i] : diffs[i]
      if (Math.abs(sum / n) >= observed - 1e-12) extreme++
      total++
    }
  }

  const rng = createRng(42)
  const boot: number[] = []
  for (let r = 0; r < 2000; r++) {
    let sum = 0
    for (let i = 0; i < n; i++) sum += diffs[Math.floor(rng() * n)]
    boot.push(sum / n)
  }
  boot.sort((a, b) => a - b)

  return {
    variants: n,
    meanDifference: round(mean(diffs), 2),
    meanAbsoluteDifference: round(mean(diffs.map(Math.abs)), 2),
    pValue: round(extreme / total, 3),
    ciLow: round(boot[Math.floor(0.025 * boot.length)], 2),
    ciHigh: round(boot[Math.floor(0.975 * boot.length)], 2),
  }
}
