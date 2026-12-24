import XCTest
@testable import ComfyGalleryCompanion

final class DesktopAPIClientTests: XCTestCase {
    func testAcceptsHTTPSDesktopAddress() throws {
        let client = try DesktopAPIClient(baseURL: URL(string: "https://gallery.home:9443")!)
        XCTAssertEqual(client.baseURL.host, "gallery.home")
    }

    func testRejectsPlainHTTP() {
        XCTAssertThrowsError(
            try DesktopAPIClient(baseURL: URL(string: "http://gallery.home:9443")!)
        )
    }

    func testRejectsURLCredentialsAndQuery() {
        XCTAssertThrowsError(
            try DesktopAPIClient(baseURL: URL(string: "https://user:secret@gallery.home")!)
        )
        XCTAssertThrowsError(
            try DesktopAPIClient(baseURL: URL(string: "https://gallery.home/?token=secret")!)
        )
    }

    func testBuildsSameOriginVersionedRoute() throws {
        let client = try DesktopAPIClient(baseURL: URL(string: "https://gallery.home:9443")!)
        let url = try client.validatedURL(for: "/api/v1/media?kind=image")
        XCTAssertEqual(url.absoluteString, "https://gallery.home:9443/api/v1/media?kind=image")
    }

    func testRejectsAbsoluteAndProtocolRelativeURLs() throws {
        let client = try DesktopAPIClient(baseURL: URL(string: "https://gallery.home:9443")!)
        XCTAssertThrowsError(try client.validatedURL(for: "https://attacker.example/api/v1/media"))
        XCTAssertThrowsError(try client.validatedURL(for: "//attacker.example/api/v1/media"))
    }

    func testRejectsTraversalAndUnsupportedVersions() throws {
        let client = try DesktopAPIClient(baseURL: URL(string: "https://gallery.home:9443")!)
        XCTAssertThrowsError(try client.validatedURL(for: "/api/v1/%2e%2e/secrets"))
        XCTAssertThrowsError(try client.validatedURL(for: "/api/v2/media"))
    }
}
