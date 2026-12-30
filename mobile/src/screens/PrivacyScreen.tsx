import { useState } from 'react'
import { Linking, Platform, View } from 'react-native'
import type { Screen } from '../App'
import { PRIVACY_DATE, PRIVACY_EMAIL, privacyFor } from '../logic/privacy'
import { Poster } from '../poster'
import { Back, Btn, Notice, Page, Txt } from '../ui'

/** Η πολιτική απορρήτου, μέσα στην εφαρμογή ώστε να ανοίγει και χωρίς διαδίκτυο. */
export function PrivacyScreen({ go }: { go: (screen: Screen) => void }) {
  const [failed, setFailed] = useState(false)
  return (
    <Page bar={<Back title="Αρχική" onPress={() => go('home')} />} top={<Poster label="Απόρρητο" lines={[{ text: 'Απόρρητο' }]} />}>
      <View style={{ gap: 20 }}>
        {privacyFor(Platform.OS).map((s) => (
          <View key={s.title} style={{ gap: 4 }}>
            <Txt size={17} weight="semibold" heading>{s.title}</Txt>
            <Txt color="inkSoft">{s.text}</Txt>
          </View>
        ))}
      </View>
      <Btn
        kind="secondary" title="Επικοινωνία"
        onPress={() => {
          setFailed(false)
          Linking.openURL(`mailto:${PRIVACY_EMAIL}`).catch(() => setFailed(true))
        }}
      />
      {failed && <Notice tone="accent" title="Δεν άνοιξε το email.">{`Γράψε μας στο ${PRIVACY_EMAIL}`}</Notice>}
      <Txt size={14} color="inkSoft">{`Τελευταία ενημέρωση: ${PRIVACY_DATE}`}</Txt>
    </Page>
  )
}
