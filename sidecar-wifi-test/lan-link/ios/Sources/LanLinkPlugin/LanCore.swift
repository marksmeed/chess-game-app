import Foundation
import Network

/// Finds phones with Bonjour and passes lines of text over TCP. Knows nothing about the game or Capacitor,
/// so the same file is also tested on a Mac (see test/). Everything runs on `queue`.
public final class LanCore {
    public static let service = "_sidecar-race._tcp"
    public static let port: NWEndpoint.Port = 47653
    static let maxLine = 16_384, maxPeers = 3

    public enum Event {
        case ready(port: Int), found(String), lost(String), open(Int), close(Int), line(Int, String), blocked, failed(String)
    }

    final class Peer {
        let id: Int, conn: NWConnection
        var buffer = Data(), waiting = 0, opened = false
        init(_ id: Int, _ conn: NWConnection) { self.id = id; self.conn = conn }
    }

    public let queue = DispatchQueue(label: "lanlink")
    private let emit: (Event) -> Void
    private var listener: NWListener?, browser: NWBrowser?, peers: [Int: Peer] = [:], nextId = 1
    private var found: [String: NWEndpoint] = [:]

    public init(_ emit: @escaping (Event) -> Void) { self.emit = emit }

    static func tcp() -> NWParameters {
        let o = NWProtocolTCP.Options()
        o.noDelay = true            // send small messages straight away
        o.connectionTimeout = 6
        return NWParameters(tls: nil, tcp: o)
    }

    // MARK: hosting

    public func host(name: String) { queue.async { self.stopAll(); self.listen(name, on: Self.port) } }

    private func listen(_ name: String, on port: NWEndpoint.Port) {
        do {
            let p = Self.tcp()
            p.allowLocalEndpointReuse = true
            let l = try NWListener(using: p, on: port)
            l.service = NWListener.Service(name: name, type: Self.service)
            l.stateUpdateHandler = { [weak self, weak l] s in
                guard let self, let l, self.listener === l else { return }
                switch s {
                case .ready: self.emit(.ready(port: Int(l.port?.rawValue ?? 0)))
                case .waiting(let e): if Self.denied(e) { self.emit(.blocked) }
                case .failed(let e):
                    l.cancel(); self.listener = nil
                    if Self.denied(e) { self.emit(.blocked) }
                    else if port != .any { self.listen(name, on: .any) }   // the usual port was taken
                    else { self.emit(.failed("\(e)")) }
                default: break
                }
            }
            l.newConnectionHandler = { [weak self] c in
                guard let self, self.peers.count < Self.maxPeers else { c.cancel(); return }
                self.take(c)
            }
            listener = l
            l.start(queue: queue)
        } catch { emit(.failed("\(error)")) }
    }

    // MARK: finding and joining

    public func browse() {
        queue.async {
            self.browser?.cancel(); self.found = [:]
            let b = NWBrowser(for: .bonjour(type: Self.service, domain: nil), using: NWParameters())
            b.stateUpdateHandler = { [weak self, weak b] s in
                guard let self, let b, self.browser === b else { return }
                switch s {
                case .waiting(let e): if Self.denied(e) { self.emit(.blocked) }
                case .failed(let e): self.emit(Self.denied(e) ? .blocked : .failed("\(e)"))
                default: break
                }
            }
            b.browseResultsChangedHandler = { [weak self, weak b] results, _ in
                guard let self, let b, self.browser === b else { return }
                var now: [String: NWEndpoint] = [:]
                for r in results { if case .service(let n, _, _, _) = r.endpoint { now[n] = r.endpoint } }
                let was = self.found
                self.found = now
                for n in was.keys where now[n] == nil { self.emit(.lost(n)) }
                for n in now.keys where was[n] == nil { self.emit(.found(n)) }
            }
            self.browser = b
            b.start(queue: self.queue)
        }
    }

    public func join(name: String) {
        queue.async {
            guard let e = self.found[name] else { self.emit(.failed("That game has gone")); return }
            self.take(NWConnection(to: e, using: Self.tcp()))
        }
    }

    public func join(address: String, port: Int?) {
        queue.async {
            let p = port.flatMap { UInt16(exactly: $0) }.flatMap { NWEndpoint.Port(rawValue: $0) } ?? Self.port
            self.take(NWConnection(host: NWEndpoint.Host(address), port: p, using: Self.tcp()))
        }
    }

    private func take(_ c: NWConnection) {
        let p = Peer(nextId, c); nextId += 1
        peers[p.id] = p
        c.stateUpdateHandler = { [weak self, weak p] s in
            guard let self, let p, self.peers[p.id] === p else { return }
            switch s {
            case .ready:
                guard !p.opened else { return }
                p.opened = true; self.emit(.open(p.id)); self.read(p)
            case .waiting(let e):
                // Before the first connection, iOS may be showing its permission question: leave it waiting, and the page gives up in the end
                if Self.denied(e) || c.currentPath?.unsatisfiedReason == .localNetworkDenied { self.emit(.blocked) }
                else if p.opened { self.drop(p) }
            case .failed, .cancelled: self.drop(p)
            default: break
            }
        }
        c.start(queue: queue)
    }

    private func read(_ p: Peer) {
        p.conn.receive(minimumIncompleteLength: 1, maximumLength: 65_536) { [weak self, weak p] data, _, done, err in
            guard let self, let p, self.peers[p.id] === p else { return }
            if let data { p.buffer.append(data) }
            while let i = p.buffer.firstIndex(of: 10) {
                let line = p.buffer[p.buffer.startIndex..<i]
                if line.count <= Self.maxLine, let s = String(data: line, encoding: .utf8) { self.emit(.line(p.id, s)) }
                p.buffer.removeSubrange(p.buffer.startIndex...i)
                if self.peers[p.id] !== p { return }
            }
            if done || err != nil || p.buffer.count > Self.maxLine { self.drop(p) } else { self.read(p) }
        }
    }

    // MARK: sending

    /// to = nil sends to everybody. A lossy line (a position) is skipped when older ones are still waiting to leave.
    public func send(_ text: String, to: Int?, lossy: Bool) {
        queue.async {
            let data = Data((text + "\n").utf8)
            for p in self.peers.values where p.opened && (to == nil || to == p.id) {
                if lossy && p.waiting > 3 { continue }
                p.waiting += 1
                p.conn.send(content: data, completion: .contentProcessed { [weak p] _ in p?.waiting -= 1 })
            }
        }
    }

    public func kick(_ id: Int) { queue.async { if let p = self.peers[id] { self.drop(p) } } }

    private func drop(_ p: Peer) {
        guard peers.removeValue(forKey: p.id) != nil else { return }
        p.conn.cancel()
        emit(.close(p.id))
    }

    public func stopBrowsing() { queue.async { self.browser?.cancel(); self.browser = nil; self.found = [:] } }

    public func stop() { queue.async { self.stopAll() } }

    private func stopAll() {
        listener?.cancel(); listener = nil
        browser?.cancel(); browser = nil; found = [:]
        for p in Array(peers.values) { drop(p) }
    }

    static func denied(_ e: NWError) -> Bool { if case .dns(let c) = e { return Int(c) == -65570 }; return false }

    /// This phone's own Wi-Fi addresses, to read out when the others can't see the game
    public static func addresses() -> [String] {
        var out: [String] = [], list: UnsafeMutablePointer<ifaddrs>?
        guard getifaddrs(&list) == 0 else { return [] }
        defer { freeifaddrs(list) }
        var i = list
        while let a = i {
            defer { i = a.pointee.ifa_next }
            let f = Int32(a.pointee.ifa_flags)
            guard let sa = a.pointee.ifa_addr, sa.pointee.sa_family == UInt8(AF_INET),
                  f & IFF_UP != 0, f & IFF_BROADCAST != 0, f & IFF_LOOPBACK == 0 else { continue }
            var b = [CChar](repeating: 0, count: Int(NI_MAXHOST))
            if getnameinfo(sa, socklen_t(sa.pointee.sa_len), &b, socklen_t(b.count), nil, 0, NI_NUMERICHOST) == 0 {
                let s = String(cString: b)
                if !s.hasPrefix("169.254.") { out.append(s) }
            }
        }
        return out
    }
}
