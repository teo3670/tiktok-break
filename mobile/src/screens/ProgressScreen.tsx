import Ionicons from '@expo/vector-icons/Ionicons'
import { useEffect, useState } from 'react'
import { StyleSheet, View } from 'react-native'
import type { Screen } from '../App'
import { BADGES, FREEZE_EVERY, levelOf, MAX_FREEZES, STAR_NAMES, starsOf, streakNow, weekly, weekOf, type Badge } from '../logic/progress'
import { SUBJECT_IDS, SUBJECTS, type Subject } from '../logic/question'
import { markWeekSeen, progress, subjects, today } from '../state'
import { SUBJECT_ICONS } from '../SubjectGrid'
import { LevelRoad } from '../LevelRoad'
import { Poster } from '../poster'
import { marker, radius, useColors } from '../theme'
import { Back, Card, Heading, IconTile, Page, Tabs, Txt, type IconName } from '../ui'

/** Όλη η πρόοδος του μαθητή. */
export function ProgressScreen({ lastWeek, go }: { lastWeek: boolean; go: (screen: Screen) => void }) {
  const p = progress()
  useEffect(() => {
    if (lastWeek) markWeekSeen()
  }, [lastWeek])

  const practiced = SUBJECT_IDS.filter((s) => p.subjects[s] || subjects().includes(s))
  return (
    <Page
      bar={<Back title="Αρχική" onPress={() => go('home')} />}
      top={
        <>
          <Poster label={`Επίπεδο ${levelOf(p.xp)}`} lines={[{ text: `Επίπεδο ${levelOf(p.xp)}` }]} />
          <Txt size={17} color="inkSoft">{`${p.xp} XP συνολικά`}</Txt>
          <LevelRoad />
        </>
      }
    >
      <Streaks />
      <WeekCard lastWeek={lastWeek} />

      <Heading>Μαθήματα</Heading>
      <View style={{ gap: 18 }}>
        {practiced.map((s) => <SubjectRow key={s} subject={s} />)}
      </View>

      <Heading>{`Παράσημα ${p.badges.length}/${BADGES.length}`}</Heading>
      <View style={styles.badges}>
        {BADGES.map((b) => <BadgeTile key={b.id} badge={b} won={p.badges.includes(b.id)} />)}
      </View>
    </Page>
  )
}

function Streaks() {
  const p = progress()
  const streak = streakNow(p, today())
  return (
    <>
      <View style={styles.tiles}>
        <Stat icon="flame" value={streak.days} label={streak.days === 1 ? 'ημέρα σερί' : 'ημέρες σερί'} hint={`Ρεκόρ ${p.bestDayStreak}`} />
        <Stat icon="flash" value={p.run} label="σωστές στη σειρά" hint={`Ρεκόρ ${p.bestRun}`} />
        <Stat icon="snow" value={streak.freezes} label={streak.freezes === 1 ? 'πάγωμα' : 'παγώματα'} hint={`Έως ${MAX_FREEZES}`} />
      </View>
      <Txt size={14} color="inkSoft">
        {`Το σερί ανεβαίνει με μία σωστή απάντηση τη μέρα, ακόμη κι αν δεν άνοιξες TikTok ή Instagram. Κάθε ${FREEZE_EVERY} μέρες κερδίζεις ένα πάγωμα, που σώζει μία χαμένη μέρα.`}
      </Txt>
    </>
  )
}

function Stat({ icon, value, label, hint }: { icon: IconName; value: number; label: string; hint: string }) {
  const c = useColors()
  return (
    <View accessible accessibilityLabel={`${value} ${label}. ${hint}`} style={[styles.stat, { borderTopColor: c.ink }]}>
      <View style={styles.value}>
        <Txt size={36} weight="poster" maxScale={1.2}>{String(value)}</Txt>
        <Ionicons name={icon} size={20} color={c.accent} />
      </View>
      <Txt size={14} maxScale={1.3}>{label}</Txt>
      <Txt size={14} color="inkSoft" maxScale={1.3}>{hint}</Txt>
    </View>
  )
}

const WEEKS = [['now', 'Αυτή η εβδομάδα'], ['last', 'Προηγούμενη']] as const
const DAY_LETTERS = ['Δε', 'Τρ', 'Τε', 'Πε', 'Πα', 'Σα', 'Κυ']
const BAR = 72

function WeekCard({ lastWeek }: { lastWeek: boolean }) {
  const c = useColors()
  const [which, setWhich] = useState<'now' | 'last'>(lastWeek ? 'last' : 'now')
  const monday = weekOf(today())
  const w = weekly(progress(), which === 'now' ? monday : monday - 7)
  const most = Math.max(...w.perDay, 1)
  const rate = w.solved ? `${Math.round((w.right / w.solved) * 100)}%` : '–'

  return (
    <Card style={{ gap: 16 }}>
      <Tabs tabs={WEEKS} value={which} onChange={setWhich} />
      <View style={styles.bars}>
        {w.perDay.map((count, i) => (
          <View
            key={DAY_LETTERS[i]} style={styles.day} accessible
            accessibilityLabel={`${DAY_LETTERS[i]}: ${count === 1 ? '1 άσκηση' : `${count} ασκήσεις`}${w.underDays[i] ? ', κάτω από το όριο' : ''}`}
          >
            <Txt size={13} weight="semibold" color="inkSoft" maxScale={1.2}>{count ? String(count) : ''}</Txt>
            <View style={{ width: '100%', maxWidth: 26, height: count ? Math.max((count / most) * BAR, 8) : 4, borderRadius: 4, backgroundColor: count ? c.fill : c.border }} />
            <Txt size={13} color="inkSoft" maxScale={1.2}>{DAY_LETTERS[i]}</Txt>
            <Ionicons name="leaf" size={14} color={c.green} style={!w.underDays[i] && { opacity: 0 }} />
          </View>
        ))}
      </View>
      <View style={{ gap: 8 }}>
        <Line label="Ασκήσεις" value={String(w.solved)} />
        <Line label="Σωστές" value={rate} />
        <Line label="XP" value={String(w.xp)} />
        <Line label="Το πιο δυνατό μάθημα" value={w.best ? SUBJECTS[w.best].title : '–'} />
        <Line icon="leaf" label="Μέρες κάτω από το όριο" value={String(w.under)} />
      </View>
    </Card>
  )
}

function Line({ icon, label, value }: { icon?: IconName; label: string; value: string }) {
  const c = useColors()
  return (
    <View style={styles.line} accessible accessibilityLabel={`${label}: ${value === '–' ? 'δεν υπάρχει ακόμη' : value}`}>
      {icon && <Ionicons name={icon} size={16} color={c.green} />}
      <Txt size={15} color="inkSoft" style={{ flex: 1 }}>{label}</Txt>
      <Txt size={15} weight="semibold">{value}</Txt>
    </View>
  )
}

function SubjectRow({ subject }: { subject: Subject }) {
  const c = useColors()
  const { stars, next } = starsOf(progress(), subject)
  const about = stars === 0 || next === 0 ? STAR_NAMES[stars] : `${STAR_NAMES[stars]}, ${next === 1 ? '1 σωστή' : `${next} σωστές`} για το επόμενο`
  return (
    <View style={styles.row} accessible accessibilityLabel={`${SUBJECTS[subject].title}: ${stars} από 5 αστέρια. ${about}`}>
      <IconTile icon={SUBJECT_ICONS[subject]} />
      <View style={{ flex: 1, gap: 2 }}>
        <View style={styles.titleLine}>
          <Txt weight="semibold">{SUBJECTS[subject].title}</Txt>
          <View style={{ flexDirection: 'row', gap: 2 }}>
            {[1, 2, 3, 4, 5].map((n) => (
              <Ionicons key={n} name={n <= stars ? 'star' : 'star-outline'} size={16} color={n <= stars ? c.accent : c.edge} />
            ))}
          </View>
        </View>
        <Txt size={14} color="inkSoft">{about}</Txt>
      </View>
    </View>
  )
}

function BadgeTile({ badge, won }: { badge: Badge; won: boolean }) {
  const c = useColors()
  return (
    <View
      accessible accessibilityLabel={`${badge.title}. ${badge.text}. ${won ? 'Το έχεις κερδίσει' : 'Δεν το έχεις ακόμη'}`}
      style={[styles.badge, { backgroundColor: won ? c.surface : 'transparent', borderColor: c.border }]}
    >
      <View style={[styles.medal, won ? { backgroundColor: marker.fill, borderColor: marker.ink } : { backgroundColor: c.muted, borderColor: c.border }]}>
        <Ionicons name={won ? badge.icon : 'lock-closed'} size={24} color={won ? marker.ink : c.inkSoft} />
      </View>
      <Txt size={15} weight="semibold" color={won ? 'ink' : 'inkSoft'} style={styles.center}>{badge.title}</Txt>
      <Txt size={13} color="inkSoft" style={styles.center}>{badge.text}</Txt>
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  center: { textAlign: 'center' },
  tiles: { flexDirection: 'row', gap: 14 },
  stat: { flex: 1, borderTopWidth: 2, paddingTop: 8 },
  value: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', gap: 6 },
  day: { flex: 1, alignItems: 'center', gap: 4 },
  line: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  titleLine: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', justifyContent: 'space-between', columnGap: 8 },
  badges: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  badge: { flexBasis: '45%', flexGrow: 1, alignItems: 'center', gap: 6, borderWidth: 1, borderRadius: radius.md, borderCurve: 'continuous', padding: 14 },
  medal: { width: 56, height: 56, borderRadius: 28, borderWidth: 2.5, alignItems: 'center', justifyContent: 'center' },
})
