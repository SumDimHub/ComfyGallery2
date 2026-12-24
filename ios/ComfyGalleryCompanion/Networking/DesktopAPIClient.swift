import Foundation

enum DesktopAPIError: LocalizedError {
    case invalidServerAddress
    case insecureTransport
    case serverUnavailable
    case unauthorized
    case unexpectedResponse

    var errorDescription: String? {
        switch self {
        case .invalidServerAddress: "Enter a valid desktop address."
        case .insecureTransport: "Secure HTTPS is required for pairing and media access."
        case .serverUnavailable: "The desktop service could not be reached."
        case .unauthorized: "This device is not paired or its access has expired."
        case .unexpectedResponse: "The desktop returned an unexpected response."
        }
    }
}

/// Small transport boundary shared by the native app and the documented desktop API contract.
/// Pairing and library endpoints are intentionally not called until the Windows service is implemented.
struct DesktopAPIClient {
    let baseURL: URL
    private let session: URLSession

    init(baseURL: URL, session: URLSession = .shared) throws {
        guard baseURL.scheme?.lowercased() == "https",
              baseURL.host != nil else {
            throw DesktopAPIError.insecureTransport
        }
        self.baseURL = baseURL
        self.session = session
    }

    func request(path: String, bearerToken: String? = nil) async throws -> (Data, HTTPURLResponse) {
        guard let url = URL(string: path, relativeTo: baseURL) else {
            throw DesktopAPIError.invalidServerAddress
        }
        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        request.timeoutInterval = 12
        request.setValue("application/json", forHTTPHeaderField: "Accept")
        if let bearerToken {
            request.setValue("Bearer \(bearerToken)", forHTTPHeaderField: "Authorization")
        }

        do {
            let (data, response) = try await session.data(for: request)
            guard let http = response as? HTTPURLResponse else {
                throw DesktopAPIError.unexpectedResponse
            }
            if http.statusCode == 401 || http.statusCode == 403 {
                throw DesktopAPIError.unauthorized
            }
            return (data, http)
        } catch let error as DesktopAPIError {
            throw error
        } catch {
            throw DesktopAPIError.serverUnavailable
        }
    }
}
