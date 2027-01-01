import XCTest
import StoreKit
import StoreKitTest
import Capacitor
import UIKit

/// Runs the real ShopPlugin.swift against Apple's practice store, which needs no account and takes no money.
final class ShopTests: XCTestCase {
    static var warm = false
    var store: SKTestSession!
    let shop = ShopPlugin()
    let ids = ["full_game", "army_road_gang", "army_scrap_orcs", "army_knights", "army_ghosts", "army_pumpkins"]

    override func setUp() async throws {
        continueAfterFailure = false
        store = try SKTestSession(configurationFileNamed: "Shop")
        store.resetToDefaultState()
        store.disableDialogs = true
        store.clearTransactions()
        // A simulated iPhone that has only just started answers its first question very slowly
        let began = Date()
        _ = try await Product.products(for: ids)
        // Apple shows its buying sheet over the app, so the app has to be on the screen first
        for _ in 0..<60 { if await MainActor.run(body: { UIApplication.shared.applicationState == .active }) { break }; try await Task.sleep(nanoseconds: 500_000_000) }
        print("SHOP app state", await MainActor.run { UIApplication.shared.applicationState.rawValue })
        if !Self.warm {
            // The very first purchase on a simulated iPhone that has just started can get no answer. Later ones answer at once.
            Self.warm = true
            let first = expectation(description: "first purchase"), from = Date()
            Task { _ = try? await Product.products(for: ["army_knights"]).first?.purchase(); print("SHOP first purchase answered after", Date().timeIntervalSince(from)); first.fulfill() }
            let r = await XCTWaiter().fulfillment(of: [first], timeout: 60)
            print("SHOP first purchase", r == .completed ? "answered" : "got no answer in a minute")
            store.clearTransactions()
        }
        print("SHOP ready after", Date().timeIntervalSince(began))
    }
    override func tearDown() { store?.clearTransactions() }

    func ask(_ run: @escaping (CAPPluginCall) -> Void, _ options: [String: Any]) async throws -> [String: Any] {
        let done = expectation(description: "the shop answers")
        var answer: [String: Any] = [:]
        run(CAPPluginCall(callbackId: "t", methodName: "t", options: options, success: { r, _ in answer = r?.data ?? [:]; done.fulfill() }, error: { e in XCTFail(e?.message ?? "refused"); done.fulfill() }))
        await fulfillment(of: [done], timeout: 75)
        return answer
    }
    func load() async throws -> [String: Any] { try await ask({ self.shop.load($0) }, ["ids": ids]) }
    func owned() async throws -> [String] { try await load()["owned"] as? [String] ?? ["no answer"] }
    /// Apple's list can lag a moment behind a change
    func wait(for want: [String]) async throws {
        for _ in 0..<20 { if try await owned() == want { return }; try await Task.sleep(nanoseconds: 500_000_000) }
        let got = try await owned(); XCTAssertEqual(got, want)
    }

    /// What Apple's own record says, to compare a request that was approved with one that was refused
    func show(_ what: String) async {
        print("SHOP", what, "states", store.allTransactions().map { $0.state.rawValue })
        for await e in Transaction.currentEntitlements { if case .verified(let t) = e { print("SHOP", what, "owned", String(decoding: t.jsonRepresentation, as: UTF8.self)) } }
    }

    func testPrices() async throws {
        let r = try await load(), list = r["products"] as? [[String: Any]] ?? []
        print("SHOP prices", list)
        XCTAssertEqual(list.count, 6)
        XCTAssertEqual(list.first { $0["id"] as? String == "full_game" }?["price"] as? String, "£2.50")
        XCTAssertEqual(r["owned"] as? [String], [])
    }
    func testBuy() async throws {
        let r = try await ask({ self.shop.buy($0) }, ["id": "full_game"])
        XCTAssertEqual(r["result"] as? String, "bought")
        XCTAssertEqual(r["owned"] as? [String], ["full_game"])
    }
    func testUnknownThing() async throws {
        let r = try await ask({ self.shop.buy($0) }, ["id": "nothing"])
        XCTAssertEqual(r["result"] as? String, "failed")
    }
    func testBoughtElsewhereThenRefunded() async throws {
        let t = try await store.buyProduct(identifier: "army_ghosts", options: [])
        try await wait(for: ["army_ghosts"])
        try store.refundTransaction(identifier: numericCast(t.id))
        try await wait(for: [])
    }
    func testYAskAGrownUp() async throws {
        store.askToBuyEnabled = true
        let r = try await ask({ self.shop.buy($0) }, ["id": "full_game"])
        XCTAssertEqual(r["result"] as? String, "pending")
        XCTAssertEqual(r["waiting"] as? [String], ["full_game"])
        XCTAssertEqual(r["owned"] as? [String], [])
        let t = try XCTUnwrap(store.allTransactions().first)
        try store.approveAskToBuyTransaction(identifier: numericCast(t.identifier))
        try await wait(for: ["full_game"])
        await show("approved")
    }
    func testZGrownUpSaysNo() async throws {
        store.askToBuyEnabled = true
        let r = try await ask({ self.shop.buy($0) }, ["id": "full_game"])
        XCTAssertEqual(r["result"] as? String, "pending")
        let t = try XCTUnwrap(store.allTransactions().first)
        try store.declineAskToBuyTransaction(identifier: numericCast(t.identifier))
        try await Task.sleep(nanoseconds: 5_000_000_000)
        await show("refused")
        let got = try await owned(); XCTAssertEqual(got, [])
    }
}
