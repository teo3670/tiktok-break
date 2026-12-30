import assert from 'node:assert/strict'
import { existsSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { PRIVACY, PRIVACY_DATE, PRIVACY_EMAIL, privacyFor } from '../src/logic/privacy'

/** Το repo του portfolio (teo3670.github.io), δίπλα σε αυτό. Όπου δεν υπάρχει, ο έλεγχος παραλείπεται. */
const publicPage = new URL('../../../Portfolio/skrolometro-privacy.html', import.meta.url)

test('η δημόσια σελίδα απορρήτου λέει ό,τι και η εφαρμογή', { skip: !existsSync(publicPage) }, () => {
  const page = readFileSync(publicPage, 'utf8').replace(/\s+/g, ' ')
  for (const s of PRIVACY) assert.ok(page.includes(s.text), s.title)
  assert.ok(page.includes(PRIVACY_DATE))
  assert.ok(page.includes(`mailto:${PRIVACY_EMAIL}`))
})

test('κάθε κινητό δείχνει μόνο ό,τι το αφορά', () => {
  const ios = privacyFor('ios').map((s) => s.title)
  const android = privacyFor('android').map((s) => s.title)
  assert.ok(ios.includes('Χρόνος επί οθόνης') && !ios.includes('Προσβασιμότητα'))
  assert.ok(android.includes('Προσβασιμότητα') && !android.includes('Χρόνος επί οθόνης'))
})
