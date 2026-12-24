import Foundation

enum DesktopAPIError: LocalizedError {
    case invalidServerAddress
    case insecureTransport
    case invalidAPIPath
    case invalidCredential
    case serverUnavailable
    case unauthorized
    case httpStatus(Int)
    case unexpectedResponse

    var errorDescription: String? {
        switch self {
        case .invalidServerAddress: "Enter a valid desktop address."
        case .insecureTransport: "Secure HTTPS is required for pairing and media access."
        case .invalidAPIPath: "The requested API path is not allowed."
        case .invalidCredential: "The device credential is invalid."
        case .serverUnavailable: "The desktop service could not be reached."
        case .unauthorized: "This device is not paired or its access has expired."
        case .httpStatus(let status): "The desktop returned HTTP status \(status)."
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
              baseURL.host != nil,
              baseURL.user == nil,
              baseURL.password == nil,
              baseURL.query == nil,
              baseURL.fragment == nil,
              baseURL.path.isEmpty || baseURL.path == "/" else {
            throw DesktopAPIError.insecureTransport
        }
        self.baseURL = baseURL
        self.session = session
    }

    /// Resolves only same-origin, versioned API routes. Absolute URLs and traversal segments are rejected.
    func validatedURL(for path: String) throws -> URL {
        guard path.hasPrefix("/api/v1/"),
              !path.hasPrefix("//"),
              !path.contains("\\"),
              let requested = URLComponents(string: path),
              requested.scheme == nil,
              requested.host == nil,
              requested.user == nil,
              requested.password == nil,
              requested.fragment == nil else {
            throw DesktopAPIError.invalidAPIPath
        }

        for segment in requested.percentEncodedPath.split(separator: "/") {
            let decoded = String(segment).removingPercentEncoding ?? String(segment)
            guard decoded != ".", decoded != "..",
                  !decoded.contains("/"), !decoded.contains("\\") else {
                throw DesktopAPIError.invalidAPIPath
            }
        }

        guard let url = URL(string: path, relativeTo: baseURL)?.absoluteURL,
              let base = URLComponents(url: baseURL, resolvingAgainstBaseURL: false),
              let target = URLComponents(url: url, resolvingAgainstBaseURL: false),
              target.scheme?.lowercased() == "https",
              target.host?.caseInsensitiveCompare(base.host ?? "") == .orderedSame,
              target.port == base.port else {
            throw DesktopAPIError.invalidAPIPath
        }
        return url
    }

    func request(path: String, bearerToken: String? = nil) async throws -> (Data, HTTPURLResponse) {
        let url = try validatedURL(for: path)
        if let bearerToken,
           bearerToken.isEmpty || bearerToken.contains("\r") || bearerToken.contains("\n") {
            throw DesktopAPIError.invalidCredential
        }

        var request = URLRequest(url: url)
        request.httpMethod = "GET"
        request.timeoutInterval = 12
        request.cachePolicy = .reloadIgnoringLocalCacheData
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
            guard (200..<300).contains(http.statusCode) else {
                throw DesktopAPIError.httpStatus(http.statusCode)
            }
            return (data, http)
        } catch let error as DesktopAPIError {
            throw error
        } catch {
            throw DesktopAPIError.serverUnavailable
        }
    }
}
