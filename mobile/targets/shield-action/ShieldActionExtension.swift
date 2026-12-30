import ManagedSettings
import UserNotifications

/// Τι κάνουν τα κουμπιά της οθόνης που μπαίνει πάνω από την κλειδωμένη εφαρμογή.
class ShieldActionExtension: ShieldActionDelegate {
  override func handle(
    action: ShieldAction, for application: ApplicationToken, completionHandler: @escaping (ShieldActionResponse) -> Void
  ) { respond(to: action, completionHandler) }

  override func handle(
    action: ShieldAction, for webDomain: WebDomainToken, completionHandler: @escaping (ShieldActionResponse) -> Void
  ) { respond(to: action, completionHandler) }

  override func handle(
    action: ShieldAction, for category: ActivityCategoryToken, completionHandler: @escaping (ShieldActionResponse) -> Void
  ) { respond(to: action, completionHandler) }

  private func respond(to action: ShieldAction, _ done: @escaping (ShieldActionResponse) -> Void) {
    guard action == .primaryButtonPressed else { return done(.close) }
    ScreenTimeCore.expireLock()
    switch ScreenTimeCore.phase {
    case .free:
      // Η ώρα πέρασε αλλά το σύστημα δεν μας ξύπνησε: ξεκλειδώνουμε τώρα.
      ScreenTimeCore.applyRecordingError()
      done(.defer)
    case .locked:
      done(.close)
    case .quiz:
      if #available(iOS 26.5, *) { done(.openParentalControlsApp) } else { notify { done(.close) } }
    }
  }

  private func notify(_ then: @escaping () -> Void) {
    let content = UNMutableNotificationContent()
    content.title = "Ώρα για άσκηση"
    content.body = "Πάτησε εδώ για να τη λύσεις. Έχεις 2 ευκαιρίες."
    content.sound = .default
    UNUserNotificationCenter.current().add(.init(identifier: "quiz", content: content, trigger: nil)) { _ in then() }
  }
}
