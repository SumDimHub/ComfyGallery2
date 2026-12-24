import Foundation
import SwiftUI

@MainActor
final class CompanionModel: ObservableObject {
    @Published var profile = ConnectionProfile()
    @Published var addressInput = ""
    @Published var connectionMessage = "Not connected"
    @Published var isCheckingConnection = false

    private let keychain = KeychainStore()

    func checkAddress() async {
        guard let url = URL(string: addressInput.trimmingCharacters(in: .whitespacesAndNewlines)),
              url.scheme?.lowercased() == "https",
              url.host != nil else {
            connectionMessage = DesktopAPIError.insecureTransport.localizedDescription
            return
        }
        profile.serverURL = url
        isCheckingConnection = true
        defer { isCheckingConnection = false }

        do {
            _ = try DesktopAPIClient(baseURL: url)
            connectionMessage = "Secure address saved. Pairing will be available when the desktop service is ready."
        } catch {
            connectionMessage = error.localizedDescription
        }
    }

    func clearPairing() {
        try? keychain.delete(account: "device-token")
        connectionMessage = "Pairing credentials cleared."
    }
}
