import SwiftUI

struct CompanionRootView: View {
    @EnvironmentObject private var model: CompanionModel

    var body: some View {
        TabView {
            NavigationStack {
                LibraryPlaceholderView()
                    .navigationTitle("Library")
            }
            .tabItem { Label("Library", systemImage: "square.grid.2x2") }

            NavigationStack {
                TransfersPlaceholderView()
                    .navigationTitle("Transfers")
            }
            .tabItem { Label("Transfers", systemImage: "arrow.left.arrow.right") }

            NavigationStack {
                ConnectionSettingsView()
                    .navigationTitle("Connection")
            }
            .tabItem { Label("Connection", systemImage: "point.3.connected.trianglepath.dotted") }
        }
        .tint(Color(red: 0.78, green: 0.53, blue: 1.0))
    }
}

private struct LibraryPlaceholderView: View {
    var body: some View {
        ContentUnavailableView {
            Label("Your ComfyUI library", systemImage: "photo.on.rectangle.angled")
        } description: {
            Text("Pair with your Windows desktop to browse generated images, videos, and workflow metadata.")
        } actions: {
            Text("Your original files stay on your PC.")
                .font(.footnote)
                .foregroundStyle(.secondary)
        }
    }
}

private struct TransfersPlaceholderView: View {
    var body: some View {
        ContentUnavailableView(
            "No transfers yet",
            systemImage: "arrow.down.to.line",
            description: Text("Downloads and uploads will appear here after secure pairing and transfer permissions are implemented.")
        )
    }
}
