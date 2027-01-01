import Capacitor
import StoreKit

/// Buying things with the App Store. The same shape as ShopPlugin.java: load, buy and a "changed" event, plus restore, which Apple requires.
/// Everything sold is a non-consumable: bought once and kept.
@objc(ShopPlugin)
public class ShopPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "ShopPlugin"
    public let jsName = "Shop"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "load", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "buy", returnType: CAPPluginReturnPromise),
        CAPPluginMethod(name: "restore", returnType: CAPPluginReturnPromise)
    ]
    private var updates: Task<Void, Never>?
    @MainActor private var waiting: Set<String> = [] // a child's "ask to buy", until a grown-up says yes

    override public func load() {
        // Approvals, refunds and things bought on another phone arrive here
        updates = Task { [weak self] in
            for await update in Transaction.updates {
                if case .verified(let t) = update { await t.finish() }
                guard let self else { return }
                self.notifyListeners("changed", data: await self.owned())
            }
        }
    }

    deinit { updates?.cancel() }

    @objc func load(_ call: CAPPluginCall) {
        let ids = call.getArray("ids", String.self) ?? []
        Task {
            var r = await owned()
            let found = (try? await Product.products(for: ids)) ?? []
            r["products"] = found.map { ["id": $0.id, "price": $0.displayPrice] }
            call.resolve(r)
        }
    }

    @objc func buy(_ call: CAPPluginCall) {
        let id = call.getString("id") ?? ""
        Task { @MainActor in
            var result = "failed"
            do {
                if let product = try await Product.products(for: [id]).first {
                    switch try await product.purchase() {
                    case .success(.verified(let t)):
                        await t.finish()
                        result = "bought"
                    case .success(.unverified): break // not signed by Apple, so it doesn't count
                    case .pending:
                        waiting.insert(id)
                        result = "pending"
                    case .userCancelled: result = "cancelled"
                    @unknown default: break
                    }
                }
            } catch { CAPLog.print("Shop: \(error)") }
            var r = await owned()
            r["result"] = result
            call.resolve(r)
        }
    }

    /// Asks Apple again, which may ask the person to sign in. Only for the "get it back" button.
    @objc func restore(_ call: CAPPluginCall) {
        Task {
            do { try await AppStore.sync() } catch { call.reject("Could not reach the App Store"); return }
            call.resolve(await owned())
        }
    }

    /// What this Apple account owns. Refunded things are not in Apple's list. It is kept on the phone, so it works offline.
    @MainActor private func owned() async -> [String: Any] {
        var ids: [String] = []
        for await e in Transaction.currentEntitlements {
            if case .verified(let t) = e, t.revocationDate == nil { ids.append(t.productID) }
        }
        waiting.subtract(ids)
        return ["owned": ids, "waiting": Array(waiting)]
    }
}

/// The app's own plugins have to be added by hand. Those from npm add themselves.
class GameViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(ShopPlugin())
    }
}
