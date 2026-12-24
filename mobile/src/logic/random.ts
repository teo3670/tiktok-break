/** Τυχαίοι αριθμοί. Στα τεστ παίρνει δική του πηγή, ώστε να βγαίνουν πάντα οι ίδιοι. */
export class Random {
  constructor(private readonly source: () => number = Math.random) {}

  /** Ακέραιος από from μέχρι until, χωρίς το until. */
  int(from: number, until: number): number {
    return from + Math.floor(this.source() * (until - from))
  }

  nonZero(from: number, to: number): number {
    while (true) {
      const n = this.int(from, to + 1)
      if (n !== 0) return n
    }
  }

  bool(): boolean {
    return this.source() < 0.5
  }

  pick<T>(items: readonly T[]): T {
    return items[this.int(0, items.length)]
  }

  shuffled<T>(items: readonly T[]): T[] {
    const out = [...items]
    for (let i = out.length - 1; i > 0; i--) {
      const j = this.int(0, i + 1)
      ;[out[i], out[j]] = [out[j], out[i]]
    }
    return out
  }
}
