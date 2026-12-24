import SwiftUI

struct ConnectionSettingsView: View {
    @EnvironmentObject private var model: CompanionModel

    var body: some View {
        Form {
            Section {
                TextField("https://desktop-address:port", text: $model.addressInput)
                    .textInputAutocapitalization(.never)
                    .keyboardType(.URL)
                    .autocorrectionDisabled()
                Picker("Connection", selection: $model.profile.route) {
                    ForEach(ConnectionRoute.allCases) { route in
                        Text(route.rawValue).tag(route)
                    }
                }
                Button {
                    Task { await model.checkAddress() }
                } label: {
                    HStack {
                        Text("Check address format")
                        Spacer()
                        if model.isCheckingConnection { ProgressView() }
                    }
                }
                .disabled(model.isCheckingConnection)
            } header: {
                Text("Windows desktop")
            } footer: {
                Text("Use the private HTTPS address shown by ComfyGallery. Plain HTTP and public relay addresses are not accepted.")
            }

            Section("Status") {
                Text(model.connectionMessage)
                    .foregroundStyle(.secondary)
            }

            Section {
                Button("Clear pairing credentials", role: .destructive) {
                    model.clearPairing()
                }
            } footer: {
                Text("Pairing and access tokens will be stored in the iOS Keychain once the desktop pairing service is implemented.")
            }
        }
    }
}
