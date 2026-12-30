import DeviceActivity
import FamilyControls
import Foundation
import ManagedSettings

/// Ό,τι μοιράζονται η εφαρμογή και τα τρία extensions. Στον φάκελο targets/_shared υπάρχει symlink προς αυτό το αρχείο.
///
/// Η κατάσταση ζει στο App Group, με τα ίδια κλειδιά που γράφει το guard.ts:
/// phase (0 ελεύθερο, 1 άσκηση, 2 κλειδωμένο), attempts, endWall, endBoot, boot, quizAt.
enum ScreenTimeCore {
  static let defaults = UserDefaults(suiteName: "group.gr.askisi.app")!
  static let usage = DeviceActivityName("usage")
  static let lock = DeviceActivityName("lock")

  private static let store = ManagedSettingsStore(named: .init("askisi"))
  private static let center = DeviceActivityCenter()

  enum Phase: Int { case free, quiz, locked }

  static var phase: Phase { Phase(rawValue: defaults.integer(forKey: "phase")) ?? .free }

  // MARK: Επιλεγμένες εφαρμογές

  static var selection: FamilyActivitySelection {
    get {
      guard let data = defaults.data(forKey: "selection") else { return .init() }
      return (try? JSONDecoder().decode(FamilyActivitySelection.self, from: data)) ?? .init()
    }
    set { defaults.set(try? JSONEncoder().encode(newValue), forKey: "selection") }
  }

  static func isEmpty(_ s: FamilyActivitySelection) -> Bool {
    s.applicationTokens.isEmpty && s.categoryTokens.isEmpty && s.webDomainTokens.isEmpty
  }

  // MARK: Χρόνος

  /// Χιλιοστά από την εκκίνηση. Μετράει και όσο το κινητό κοιμάται, και δεν αλλάζει από τις ρυθμίσεις ώρας.
  static func sinceBootMs() -> Double { Double(clock_gettime_nsec_np(CLOCK_MONOTONIC_RAW) / 1_000_000) }

  /// Αριθμός που αλλάζει σε κάθε εκκίνηση του κινητού.
  static func bootId() -> Double {
    var size = 0
    guard sysctlbyname("kern.bootsessionuuid", nil, &size, nil, 0) == 0, size > 0 else { return 0 }
    var bytes = [UInt8](repeating: 0, count: size)
    guard sysctlbyname("kern.bootsessionuuid", &bytes, &size, nil, 0) == 0 else { return 0 }
    return Double(bytes.reduce(UInt32(5381)) { $0 &* 33 &+ UInt32($1) })
  }

  /// Ίδιος υπολογισμός με το lockLeftMs() του guard.ts.
  static func lockLeftMs() -> Double {
    defaults.double(forKey: "boot") == bootId()
      ? defaults.double(forKey: "endBoot") - sinceBootMs()
      : defaults.double(forKey: "endWall") - Date().timeIntervalSince1970 * 1000
  }

  // MARK: Αλλαγές κατάστασης

  static func enterQuiz() {
    guard phase == .free else { return }
    defaults.set(1, forKey: "phase")
    defaults.set(0, forKey: "attempts")
    defaults.set(Date().timeIntervalSince1970 * 1000, forKey: "quizAt")
    defaults.removeObject(forKey: "testMinutes")
  }

  /// Αν πέρασε η ώρα του κλειδώματος, επιστρέφει στην ελεύθερη κατάσταση.
  static func expireLock() {
    guard phase == .locked, lockLeftMs() <= 0 else { return }
    for key in ["phase", "attempts", "usage"] { defaults.set(0, forKey: key) }
  }

  // MARK: Εφαρμογή στο σύστημα

  /// Φέρνει το σύστημα σε συμφωνία με την κατάσταση. Μπορεί να κληθεί όσες φορές χρειαστεί.
  static func apply() throws {
    expireLock()
    switch phase {
    case .free:
      store.clearAllSettings()
      center.stopMonitoring([lock])
      if !isEmpty(selection), !center.activities.contains(usage) { try startUsage() }
    case .quiz:
      shield()
      center.stopMonitoring([usage, lock])
    case .locked:
      shield()
      center.stopMonitoring([usage])
      if !center.activities.contains(lock) { try startLock() }
    }
  }

  /// Ξεκινά το μέτρημα από το μηδέν.
  static func restartUsage() throws {
    center.stopMonitoring([usage])
    try apply()
  }

  /// Για τα extensions, που δεν έχουν οθόνη: το λάθος το δείχνει η εφαρμογή.
  static func applyRecordingError() {
    do {
      try apply()
      defaults.removeObject(forKey: "lastError")
    } catch {
      defaults.set(error.localizedDescription, forKey: "lastError")
    }
  }

  private static func shield() {
    let s = selection
    store.shield.applications = s.applicationTokens.isEmpty ? nil : s.applicationTokens
    store.shield.applicationCategories = s.categoryTokens.isEmpty ? nil : .specific(s.categoryTokens)
    store.shield.webDomains = s.webDomainTokens.isEmpty ? nil : s.webDomainTokens
  }

  /// Ένα όριο για όλες τις επιλεγμένες εφαρμογές μαζί.
  private static func startUsage() throws {
    let s = selection
    let saved = [defaults.integer(forKey: "testMinutes"), defaults.integer(forKey: "limitMinutes"), 30]
    let threshold = DateComponents(minute: saved.first { $0 > 0 })
    let event: DeviceActivityEvent
    if #available(iOS 17.4, *) {
      // Μετράει μόνο ό,τι γίνεται από εδώ και πέρα, όχι όσο είχαν ήδη παίξει σήμερα οι εφαρμογές.
      event = DeviceActivityEvent(
        applications: s.applicationTokens, categories: s.categoryTokens, webDomains: s.webDomainTokens,
        threshold: threshold, includesPastActivity: false)
    } else {
      event = DeviceActivityEvent(
        applications: s.applicationTokens, categories: s.categoryTokens, webDomains: s.webDomainTokens,
        threshold: threshold)
    }
    // Το Screen Time μετράει ανά ημέρα: τα μεσάνυχτα ο χρόνος ξεκινά πάλι από το μηδέν.
    let day = DeviceActivitySchedule(
      intervalStart: DateComponents(hour: 0, minute: 0, second: 0),
      intervalEnd: DateComponents(hour: 23, minute: 59, second: 59), repeats: true)
    try center.startMonitoring(usage, during: day, events: [.init("limit"): event])
  }

  private static func startLock() throws {
    // Δύο δευτερόλεπτα μετά τη λήξη, ώστε το extension να βρει τον χρόνο σίγουρα μηδενισμένο.
    let end = Date().addingTimeInterval(lockLeftMs() / 1000 + 2)
    // Το ελάχιστο διάστημα της Apple είναι 15 λεπτά, γι' αυτό η αρχή μπαίνει πάντα μία ώρα πριν το τέλος.
    let parts: Set<Calendar.Component> = [.year, .month, .day, .hour, .minute, .second]
    let calendar = Calendar.current
    let interval = DeviceActivitySchedule(
      intervalStart: calendar.dateComponents(parts, from: end.addingTimeInterval(-3600)),
      intervalEnd: calendar.dateComponents(parts, from: end), repeats: false)
    try center.startMonitoring(lock, during: interval)
  }
}
