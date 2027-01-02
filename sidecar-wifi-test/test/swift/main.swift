import Foundation

// Runs the iPhone half on a Mac. Commands come in and events go out as lines split by tabs.
let out = FileHandle.standardOutput
func say(_ a: Any...) { out.write((a.map { "\($0)" }.joined(separator: "\t") + "\n").data(using: .utf8)!) }
let core = LanCore { e in
    switch e {
    case .ready(let p): say("ready", p)
    case .found(let n): say("found", n)
    case .lost(let n): say("lost", n)
    case .open(let p): say("open", p)
    case .close(let p): say("close", p)
    case .line(let p, let t): say("line", p, t)
    case .blocked: say("blocked")
    case .failed(let w): say("failed", w)
    }
}
Thread.detachNewThread {
    while let l = readLine() {
        let a = l.split(separator: "\t", maxSplits: 3, omittingEmptySubsequences: false).map(String.init)
        switch a[0] {
        case "host": core.host(name: a[1])
        case "browse": core.browse()
        case "joinname": core.join(name: a[1])
        case "join": core.join(address: a[1], port: Int(a[2]))
        case "write": core.send(a[3], to: Int(a[1]), lossy: a[2] == "1")
        case "kick": core.kick(Int(a[1])!)
        case "stop": core.stop()
        default: break
        }
    }
    exit(0)
}
dispatchMain()
