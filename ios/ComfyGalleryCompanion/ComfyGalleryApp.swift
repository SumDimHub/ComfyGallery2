import SwiftUI

@main
struct ComfyGalleryApp: App {
    @StateObject private var model = CompanionModel()

    var body: some Scene {
        WindowGroup {
            CompanionRootView()
                .environmentObject(model)
                .preferredColorScheme(.dark)
        }
    }
}
