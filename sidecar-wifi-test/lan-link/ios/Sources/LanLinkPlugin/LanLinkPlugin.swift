import Foundation
import UIKit
import Capacitor

@objc(LanLinkPlugin)
public class LanLinkPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "LanLinkPlugin"
    public let jsName = "LanLink"
    public let pluginMethods: [CAPPluginMethod] = ["host", "browse", "stopBrowsing", "join", "write", "kick", "stop"]
        .map { CAPPluginMethod(name: $0, returnType: CAPPluginReturnPromise) }

    private lazy var core = LanCore { [weak self] e in self?.tell(e) }

    private func tell(_ e: LanCore.Event) {
        switch e {
        case .ready(let port): notifyListeners("ready", data: ["port": port, "addresses": LanCore.addresses()])
        case .found(let n): notifyListeners("found", data: ["name": n])
        case .lost(let n): notifyListeners("lost", data: ["name": n])
        case .open(let p): notifyListeners("open", data: ["peer": p])
        case .close(let p): notifyListeners("close", data: ["peer": p])
        case .line(let p, let s): notifyListeners("line", data: ["peer": p, "text": s])
        case .blocked: notifyListeners("blocked", data: [:])
        case .failed(let w): notifyListeners("failed", data: ["why": w])
        }
    }

    private func awake(_ on: Bool) { DispatchQueue.main.async { UIApplication.shared.isIdleTimerDisabled = on } }

    @objc func host(_ call: CAPPluginCall) { awake(true); core.host(name: call.getString("name") ?? "Game"); call.resolve() }
    @objc func browse(_ call: CAPPluginCall) { core.browse(); call.resolve() }
    @objc func stopBrowsing(_ call: CAPPluginCall) { core.stopBrowsing(); call.resolve() }
    @objc func join(_ call: CAPPluginCall) {
        awake(true)
        if let n = call.getString("name") { core.join(name: n) }
        else if let a = call.getString("address") { core.join(address: a, port: call.getInt("port")) }
        else { call.reject("Nothing to join"); return }
        call.resolve()
    }
    @objc func write(_ call: CAPPluginCall) {
        core.send(call.getString("text") ?? "", to: call.getInt("peer"), lossy: call.getBool("lossy") ?? false)
        call.resolve()
    }
    @objc func kick(_ call: CAPPluginCall) { core.kick(call.getInt("peer") ?? -1); call.resolve() }
    @objc func stop(_ call: CAPPluginCall) { awake(false); core.stop(); call.resolve() }
}
