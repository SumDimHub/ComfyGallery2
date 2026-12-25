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
        guard let url = URL(string: addressInput.trimmingCharacters(in: .whitespacesAndNewlines)) else {
            connectionMessage = DesktopAPIError.invalidServerAddress.localizedDescription
            return
        }
        isCheckingConnection = true
        defer { isCheckingConnection = false }

        do {
            _ = try DesktopAPIClient(baseURL: url)
            profile.serverURL = url
            connectionMessage = "Address format is valid. Pairing will be available when the desktop service is ready."
        } catch {
            connectionMessage = error.localizedDescription
        }
    }

    func clearPairing() {
        try? keychain.delete(account: "device-token")
        connectionMessage = "Pairing credentials cleared."
    }
}
