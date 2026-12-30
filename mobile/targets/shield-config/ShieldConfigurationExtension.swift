import ManagedSettings
import ManagedSettingsUI
import UIKit

/// Η οθόνη που μπαίνει πάνω από την κλειδωμένη εφαρμογή: το «κλειστό τετράδιο».
class ShieldConfigurationExtension: ShieldConfigurationDataSource {
  override func configuration(shielding application: Application) -> ShieldConfiguration {
    screen(for: application.localizedDisplayName)
  }
  override func configuration(shielding application: Application, in category: ActivityCategory) -> ShieldConfiguration {
    screen(for: application.localizedDisplayName)
  }
  override func configuration(shielding webDomain: WebDomain) -> ShieldConfiguration { screen(for: webDomain.domain) }
  override func configuration(shielding webDomain: WebDomain, in category: ActivityCategory) -> ShieldConfiguration {
    screen(for: webDomain.domain)
  }

  /// Το όνομα, π.χ. "Instagram", το δίνει το iOS μόνο σε αυτό το extension.
  private func screen(for name: String?) -> ShieldConfiguration {
    if ScreenTimeCore.phase == .locked {
      if ScreenTimeCore.lockLeftMs() <= 0 {
        return screen(name.map { "Το \($0) ξεκλείδωσε" } ?? "Η εφαρμογή ξεκλείδωσε", "Η ώρα πέρασε.", button: "Άνοιγμα")
      }
      let end = Date().addingTimeInterval(ScreenTimeCore.lockLeftMs() / 1000)
      let time = end.formatted(date: .omitted, time: .shortened)
      return screen(
        name.map { "Το \($0) είναι κλειδωμένο" } ?? "Η εφαρμογή είναι κλειδωμένη",
        "Έκανες δύο λάθη. Ανοίγει ξανά στις \(time).", button: "Το κατάλαβα")
    }
    var subtitle = "Λύσε μια άσκηση για να συνεχίσεις. Έχεις 2 ευκαιρίες."
    if #unavailable(iOS 26.5) { subtitle += " Θα σου έρθει ειδοποίηση: πάτησέ την." }
    return screen("Ώρα για άσκηση", subtitle, button: "Λύσε την άσκηση", other: "Αρκετά για τώρα")
  }

  private func screen(_ title: String, _ subtitle: String, button: String, other: String? = nil) -> ShieldConfiguration {
    let cover = UIColor(red: 0x18 / 255, green: 0x73 / 255, blue: 0x84 / 255, alpha: 1)
    return ShieldConfiguration(
      // Χωρίς σκούρο blur το iOS ξασπρίζει το χρώμα και τα λευκά γράμματα δεν διαβάζονται.
      backgroundBlurStyle: .systemThickMaterialDark,
      backgroundColor: cover,
      icon: UIImage(systemName: "book.closed.fill")?.withTintColor(.white, renderingMode: .alwaysOriginal),
      title: .init(text: title, color: .white),
      subtitle: .init(text: subtitle, color: .white),
      primaryButtonLabel: .init(text: button, color: .white),
      primaryButtonBackgroundColor: UIColor(red: 0x12 / 255, green: 0x32 / 255, blue: 0x60 / 255, alpha: 1),
      secondaryButtonLabel: other.map { .init(text: $0, color: .white) })
  }
}
