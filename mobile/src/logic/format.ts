import type { Question, Subject } from './question'

/** Κοινά κομμάτια για τις ασκήσεις με τυχαίους αριθμούς. */

/** 2.50 → "2,5", 3 → "3", −4 → "−4" */
export const fmt = (v: number) => String(r2(v)).replace('.', ',').replace('-', '−')

export const r2 = (v: number) => Number(v.toFixed(2)) || 0

/** Προσθετέος με το πρόσημό του: " + 3" ή " − 3" */
export const signed = (v: number) => (v < 0 ? ` − ${-v}` : ` + ${v}`)

/** Συντελεστής μπροστά από μεταβλητή: 1x → x */
export const coef = (v: number) => (v === 1 ? '' : fmt(v))

export const paren = (v: number) => (v < 0 ? `(${fmt(v)})` : `${v}`)

/** Εκθέτης: −3 → ⁻³ */
export const sup = (v: string | number) => fmtSign(v).replace(/[\dx+−]/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹ˣ⁺⁻'['0123456789x+−'.indexOf(c)])

const fmtSign = (v: string | number) => String(v).replace('-', '−').replace(/ /g, '')

export const q = (subject: Subject, section: string, text: string, answer: number, hint: string, solution: string, code?: string): Question => ({
  id: '', subject, text, code, options: [], answer, hint, solution, section, ref: 'με δικούς μας αριθμούς',
})
