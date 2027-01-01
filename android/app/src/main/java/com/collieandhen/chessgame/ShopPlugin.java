package com.collieandhen.chessgame;

import android.util.Base64;
import com.android.billingclient.api.*;
import com.getcapacitor.*;
import com.getcapacitor.annotation.CapacitorPlugin;
import java.nio.charset.StandardCharsets;
import java.security.KeyFactory;
import java.security.Signature;
import java.security.spec.X509EncodedKeySpec;
import java.util.ArrayList;
import java.util.List;
import org.json.JSONException;

/**
 * Buying things with Google Play. Everything sold is bought once and kept.
 * load: prices, and what this Google account owns. buy: opens Google's own payment sheet.
 * "owned" is left out of an answer when Google could not be asked, so the game keeps what it already knew.
 */
@CapacitorPlugin(name = "Shop")
public class ShopPlugin extends Plugin implements PurchasesUpdatedListener {

    private interface Ready { void go(boolean ok); }

    private BillingClient client;
    private boolean connecting;
    private final List<Ready> queue = new ArrayList<>();
    private PluginCall buying; // only touched on the main thread

    @Override
    public void load() {
        client = BillingClient.newBuilder(getContext())
            .setListener(this)
            .enablePendingPurchases(PendingPurchasesParams.newBuilder().enableOneTimeProducts().build())
            .enableAutoServiceReconnection()
            .build();
    }

    @Override
    protected void handleOnResume() {
        super.handleOnResume();
        // Catches slow payments that finished, refunds, and things bought outside the game
        if (buying == null) owned(r -> { if (r.has("owned")) notifyListeners("changed", r); });
    }

    @Override
    protected void handleOnDestroy() {
        if (client != null) client.endConnection();
    }

    @PluginMethod
    public void load(PluginCall call) {
        JSArray ids = call.getArray("ids", new JSArray());
        owned(r -> products(ids, (list) -> {
            JSArray out = new JSArray();
            for (ProductDetails d : list) {
                ProductDetails.OneTimePurchaseOfferDetails o = offer(d);
                if (o != null) out.put(new JSObject().put("id", d.getProductId()).put("price", o.getFormattedPrice()));
            }
            call.resolve(r.put("products", out));
        }));
    }

    @PluginMethod
    public void buy(PluginCall call) {
        String id = call.getString("id", "");
        products(new JSArray(List.of(id)), list -> main(() -> {
            if (list.isEmpty() || buying != null || getActivity() == null) { call.resolve(result("failed")); return; }
            buying = call;
            ProductDetails d = list.get(0);
            BillingFlowParams.ProductDetailsParams.Builder item = BillingFlowParams.ProductDetailsParams.newBuilder().setProductDetails(d);
            ProductDetails.OneTimePurchaseOfferDetails o = offer(d);
            if (o != null && o.getOfferToken() != null && !o.getOfferToken().isEmpty()) item.setOfferToken(o.getOfferToken()); // without this a sale price is not charged
            BillingFlowParams p = BillingFlowParams.newBuilder().setProductDetailsParamsList(List.of(item.build())).build();
            int code = client.launchBillingFlow(getActivity(), p).getResponseCode();
            if (code != BillingClient.BillingResponseCode.OK) finish(code);
        }));
    }

    @Override
    public void onPurchasesUpdated(BillingResult r, List<Purchase> purchases) {
        main(() -> finish(r.getResponseCode()));
    }

    /** Ends a purchase by asking Google what is owned now, rather than trusting the message that it worked. */
    private void finish(int code) {
        PluginCall call = buying;
        String id = call == null ? "" : call.getString("id", "");
        owned(r -> main(() -> {
            buying = null;
            if (call == null) { if (r.has("owned")) notifyListeners("changed", r); return; }
            boolean has = has(r, "owned", id), waits = has(r, "waiting", id);
            call.resolve(r.put("result", has ? "bought" : waits ? "pending" : code == BillingClient.BillingResponseCode.USER_CANCELED ? "cancelled" : "failed"));
        }));
    }

    private interface Told { void with(JSObject r); }

    private void owned(Told then) {
        connect(ok -> {
            if (!ok) { then.with(new JSObject()); return; }
            client.queryPurchasesAsync(QueryPurchasesParams.newBuilder().setProductType(BillingClient.ProductType.INAPP).build(), (br, list) -> {
                JSObject r = new JSObject();
                if (br.getResponseCode() == BillingClient.BillingResponseCode.OK) {
                    JSArray own = new JSArray(), wait = new JSArray();
                    for (Purchase p : list) {
                        if (!genuine(p)) { Logger.warn("Shop", "A purchase was not signed by Google, so it was ignored"); continue; }
                        boolean paid = p.getPurchaseState() == Purchase.PurchaseState.PURCHASED;
                        if (!paid && p.getPurchaseState() != Purchase.PurchaseState.PENDING) continue;
                        for (Purchase.Product x : p.getProductsList()) (paid ? own : wait).put(x.getProductId());
                        // Google refunds anything not acknowledged in three days. If this fails it is tried again next time.
                        if (paid && !p.isAcknowledged())
                            client.acknowledgePurchase(AcknowledgePurchaseParams.newBuilder().setPurchaseToken(p.getPurchaseToken()).build(), a -> {
                                if (a.getResponseCode() != BillingClient.BillingResponseCode.OK) Logger.warn("Shop", "Could not acknowledge yet: " + a.getDebugMessage());
                            });
                    }
                    r.put("owned", own).put("waiting", wait);
                }
                then.with(r);
            });
        });
    }

    /** The cheapest way to buy it today. Google lists a sale as a separate offer, and the older single-price call leaves it out. */
    private static ProductDetails.OneTimePurchaseOfferDetails offer(ProductDetails d) {
        ProductDetails.OneTimePurchaseOfferDetails best = d.getOneTimePurchaseOfferDetails();
        List<ProductDetails.OneTimePurchaseOfferDetails> all = d.getOneTimePurchaseOfferDetailsList();
        if (all != null) for (ProductDetails.OneTimePurchaseOfferDetails o : all)
            if (o.getRentalDetails() == null && o.getPreorderDetails() == null && (best == null || o.getPriceAmountMicros() < best.getPriceAmountMicros())) best = o;
        return best;
    }

    private interface Found { void with(List<ProductDetails> list); }

    private void products(JSArray ids, Found then) {
        connect(ok -> {
            List<QueryProductDetailsParams.Product> ask = new ArrayList<>();
            try {
                for (int i = 0; i < ids.length(); i++) ask.add(QueryProductDetailsParams.Product.newBuilder().setProductId(ids.getString(i)).setProductType(BillingClient.ProductType.INAPP).build());
            } catch (JSONException e) { ask.clear(); }
            if (!ok || ask.isEmpty()) { then.with(List.of()); return; }
            client.queryProductDetailsAsync(QueryProductDetailsParams.newBuilder().setProductList(ask).build(), (br, res) ->
                then.with(br.getResponseCode() == BillingClient.BillingResponseCode.OK ? res.getProductDetailsList() : List.of()));
        });
    }

    private void connect(Ready then) {
        main(() -> {
            if (client.isReady()) { then.go(true); return; }
            queue.add(then);
            if (connecting) return;
            connecting = true;
            client.startConnection(new BillingClientStateListener() {
                @Override
                public void onBillingSetupFinished(BillingResult r) {
                    main(() -> {
                        if (!connecting) return;
                        connecting = false;
                        List<Ready> go = new ArrayList<>(queue);
                        queue.clear();
                        boolean ok = r.getResponseCode() == BillingClient.BillingResponseCode.OK;
                        for (Ready x : go) x.go(ok);
                    });
                }

                @Override
                public void onBillingServiceDisconnected() {} // the library reconnects by itself
            });
        });
    }

    /** Checks Google's signature with the app's licence key. Until the key is filled in there is nothing to check against. */
    private boolean genuine(Purchase p) {
        String key = getContext().getString(R.string.play_licence_key);
        if (key.isEmpty()) return true;
        try {
            Signature s = Signature.getInstance("SHA1withRSA");
            s.initVerify(KeyFactory.getInstance("RSA").generatePublic(new X509EncodedKeySpec(Base64.decode(key, Base64.DEFAULT))));
            s.update(p.getOriginalJson().getBytes(StandardCharsets.UTF_8));
            return s.verify(Base64.decode(p.getSignature(), Base64.DEFAULT));
        } catch (Exception e) {
            return false;
        }
    }

    private static boolean has(JSObject r, String list, String id) {
        org.json.JSONArray a = r.optJSONArray(list);
        for (int i = 0; a != null && i < a.length(); i++) if (id.equals(a.optString(i))) return true;
        return false;
    }

    private static JSObject result(String s) { return new JSObject().put("result", s); }

    private void main(Runnable r) { getBridge().executeOnMainThread(r); }
}
