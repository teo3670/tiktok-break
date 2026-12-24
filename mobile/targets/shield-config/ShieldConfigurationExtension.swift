import ManagedSettings
import ManagedSettingsUI
import UIKit

/// Η οθόνη που μπαίνει πάνω από το TikTok: το «κλειστό τετράδιο».
class ShieldConfigurationExtension: ShieldConfigurationDataSource {
  override func configuration(shielding application: Application) -> ShieldConfiguration { screen() }
  override func configuration(shielding application: Application, in category: ActivityCategory) -> ShieldConfiguration { screen() }
  override func configuration(shielding webDomain: WebDomain) -> ShieldConfiguration { screen() }
  override func configuration(shielding webDomain: WebDomain, in category: ActivityCategory) -> ShieldConfiguration { screen() }

  private func screen() -> ShieldConfiguration {
    if ScreenTimeCore.phase == .locked {
      if ScreenTimeCore.lockLeftMs() <= 0 {
        return screen("Το TikTok ξεκλείδωσε", "Η ώρα πέρασε.", button: "Άνοιγμα")
      }
      let end = Date().addingTimeInterval(ScreenTimeCore.lockLeftMs() / 1000)
      let time = end.formatted(date: .omitted, time: .shortened)
      return screen("Το TikTok είναι κλειδωμένο", "Έκανες δύο λάθη. Ανοίγει ξανά στις \(time).", button: "Το κατάλαβα")
    }
    var subtitle = "Λύσε μια άσκηση για να συνεχίσεις. Έχεις 2 ευκαιρίες."
    if #unavailable(iOS 26.5) { subtitle += " Θα σου έρθει ειδοποίηση: πάτησέ την." }
    return screen("Ώρα για άσκηση", subtitle, button: "Λύσε την άσκηση", other: "Αρκετά για τώρα")
  }

  private func screen(_ title: String, _ subtitle: String, button: String, other: String? = nil) -> ShieldConfiguration {
    let cover = UIColor(red: 0x1B / 255, green: 0x47 / 255, blue: 0x90 / 255, alpha: 1)
    return ShieldConfiguration(
      // Χωρίς σκούρο blur το iOS ξασπρίζει το μπλε και τα λευκά γράμματα δεν διαβάζονται.
      backgroundBlurStyle: .systemThickMaterialDark,
      backgroundColor: cover,
      icon: UIImage(systemName: "book.closed.fill")?.withTintColor(.white, renderingMode: .alwaysOriginal),
      title: .init(text: title, color: .white),
      subtitle: .init(text: subtitle, color: .white),
      primaryButtonLabel: .init(text: button, color: .white),
      primaryButtonBackgroundColor: UIColor(red: 0x1D / 255, green: 0x4F / 255, blue: 0xA8 / 255, alpha: 1),
      secondaryButtonLabel: other.map { .init(text: $0, color: .white) })
  }
}
