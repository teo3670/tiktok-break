import DeviceActivity

/// Το ξυπνά το σύστημα, ακόμη κι αν η εφαρμογή είναι κλειστή.
class DeviceActivityMonitorExtension: DeviceActivityMonitor {
  /// Συμπληρώθηκε το μισάωρο στις επιλεγμένες εφαρμογές.
  override func eventDidReachThreshold(_ event: DeviceActivityEvent.Name, activity: DeviceActivityName) {
    super.eventDidReachThreshold(event, activity: activity)
    guard activity == ScreenTimeCore.usage else { return }
    ScreenTimeCore.enterQuiz()
    ScreenTimeCore.applyRecordingError()
  }

  /// Τελείωσε η ώρα του κλειδώματος. Αν απλώς άλλαξε το ρολόι, το lockLeftMs() το δείχνει και μένει κλειδωμένο.
  override func intervalDidEnd(for activity: DeviceActivityName) {
    super.intervalDidEnd(for: activity)
    guard activity == ScreenTimeCore.lock, ScreenTimeCore.phase == .locked else { return }
    ScreenTimeCore.applyRecordingError()
  }
}
