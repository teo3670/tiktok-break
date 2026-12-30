import ExpoModulesCore
import FamilyControls
import SwiftUI
import UserNotifications

public class ScreenTimeModule: Module {
  public func definition() -> ModuleDefinition {
    Name("ScreenTime")

    Function("get") { (key: String) in ScreenTimeCore.defaults.double(forKey: key) }
    Function("put") { (values: [String: Double]) in
      for (key, value) in values { ScreenTimeCore.defaults.set(value, forKey: key) }
    }
    Function("lastError") { ScreenTimeCore.defaults.string(forKey: "lastError") }
    Function("sinceBoot") { ScreenTimeCore.sinceBootMs() }
    Function("bootId") { ScreenTimeCore.bootId() }

    Function("isAuthorized") { () -> Bool in
      let status = AuthorizationCenter.shared.authorizationStatus
      if #available(iOS 26.4, *), status == .approvedWithDataAccess { return true }
      return status == .approved
    }
    AsyncFunction("requestAuthorization") {
      try await AuthorizationCenter.shared.requestAuthorization(for: .individual)
      // Πριν το iOS 26.5 η οθόνη κλειδώματος ανοίγει την άσκηση μέσω ειδοποίησης.
      if #unavailable(iOS 26.5) {
        _ = try? await UNUserNotificationCenter.current().requestAuthorization(options: [.alert, .sound])
      }
    }

    Function("hasSelection") { !ScreenTimeCore.isEmpty(ScreenTimeCore.selection) }
    // Πόσες εφαρμογές διάλεξε. Μηδέν αν διάλεξε ολόκληρη κατηγορία, γιατί τότε δεν ξέρουμε πόσες είναι.
    Function("selectedApps") { () -> Int in
      let s = ScreenTimeCore.selection
      return s.categoryTokens.isEmpty ? s.applicationTokens.count : 0
    }
    AsyncFunction("pickApps") { (promise: Promise) in
      guard let top = self.appContext?.utilities?.currentViewController() else {
        promise.reject("ERR_NO_SCREEN", "Δεν υπάρχει ανοιχτή οθόνη")
        return
      }
      let old = ScreenTimeCore.selection
      let picker = AppPicker(selection: old) { [weak top] chosen in
        top?.dismiss(animated: true)
        guard let chosen, chosen != old else { return promise.resolve(nil) }
        ScreenTimeCore.selection = chosen
        do {
          try ScreenTimeCore.restartUsage()
          promise.resolve(nil)
        } catch { promise.reject(error) }
      }
      let host = UIHostingController(rootView: picker)
      host.isModalInPresentation = true
      top.present(host, animated: true)
    }.runOnQueue(.main)

    Function("apply") { try ScreenTimeCore.apply() }
    Function("restartUsage") { try ScreenTimeCore.restartUsage() }
  }
}

/// Η λίστα εφαρμογών της Apple. Δεν μας λέει ποια διάλεξε ο χρήστης, δίνει μόνο ένα κρυφό κλειδί.
private struct AppPicker: View {
  @State var selection: FamilyActivitySelection
  let done: (FamilyActivitySelection?) -> Void

  var body: some View {
    NavigationStack {
      FamilyActivityPicker(selection: $selection)
        .navigationTitle("TikTok και Instagram")
        .navigationBarTitleDisplayMode(.inline)
        .toolbar {
          ToolbarItem(placement: .cancellationAction) { Button("Άκυρο") { done(nil) } }
          ToolbarItem(placement: .confirmationAction) {
            Button("Τέλος") { done(selection) }.disabled(ScreenTimeCore.isEmpty(selection))
          }
        }
    }
  }
}
