import Foundation

enum ConnectionRoute: String, CaseIterable, Identifiable {
    case homeWiFi = "Home Wi-Fi"
    case tailscale = "Tailscale"
    case directHotspot = "Direct hotspot"

    var id: String { rawValue }
}

struct ConnectionProfile: Equatable {
    var serverURL: URL?
    var route: ConnectionRoute = .homeWiFi
    var displayName: String = "My ComfyGallery PC"
}

struct DesktopStatus: Decodable {
    let name: String?
    let apiVersion: String?
    let sharingEnabled: Bool?
}
