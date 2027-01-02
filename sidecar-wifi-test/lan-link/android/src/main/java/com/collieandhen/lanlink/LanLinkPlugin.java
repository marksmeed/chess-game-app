package com.collieandhen.lanlink;

import android.content.Context;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdServiceInfo;
import android.os.Build;
import android.view.WindowManager;
import com.getcapacitor.JSArray;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import java.io.IOException;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@CapacitorPlugin(name = "LanLink", permissions = @Permission(alias = "lan", strings = { "android.permission.ACCESS_LOCAL_NETWORK" }))
public class LanLinkPlugin extends Plugin {

    private static final String SERVICE = "_sidecar-race._tcp";
    private final Map<String, NsdServiceInfo> found = new ConcurrentHashMap<>();
    private NsdManager.RegistrationListener sign;
    private NsdManager.DiscoveryListener search;

    private final LanCore core = new LanCore(new LanCore.Events() {
        public void open(int p) { tell("open", new JSObject().put("peer", p)); }
        public void close(int p) { tell("close", new JSObject().put("peer", p)); }
        public void line(int p, String s) { tell("line", new JSObject().put("peer", p).put("text", s)); }
        public void failed(String why) { tell("failed", new JSObject().put("why", why)); }
    });

    private void tell(String what, JSObject data) { notifyListeners(what, data); }
    private NsdManager nsd() { return (NsdManager) getContext().getSystemService(Context.NSD_SERVICE); }

    /** Android 17 asks the player first. Older versions don't have the question. */
    private boolean mayUse(PluginCall call) {
        if (Build.VERSION.SDK_INT < 37 || getPermissionState("lan") == PermissionState.GRANTED) return true;
        requestPermissionForAlias("lan", call, "answered");
        return false;
    }

    @PermissionCallback
    private void answered(PluginCall call) {
        if (getPermissionState("lan") != PermissionState.GRANTED) {
            tell("blocked", new JSObject());
            call.reject("Not allowed to use the Wi-Fi");
            return;
        }
        switch (call.getMethodName()) {
            case "host": host(call); break;
            case "browse": browse(call); break;
            default: join(call);
        }
    }

    private void awake(boolean on) {
        getActivity().runOnUiThread(() -> {
            if (on) getActivity().getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            else getActivity().getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        });
    }

    @PluginMethod
    public void host(PluginCall call) {
        if (!mayUse(call)) return;
        endAll();
        try {
            int port = core.host();
            NsdServiceInfo i = new NsdServiceInfo();
            i.setServiceName(call.getString("name", "Game"));
            i.setServiceType(SERVICE);
            i.setPort(port);
            sign = new NsdManager.RegistrationListener() {
                public void onServiceRegistered(NsdServiceInfo s) {}
                public void onRegistrationFailed(NsdServiceInfo s, int e) { tell("failed", new JSObject().put("why", "Could not put the sign up: " + e)); }
                public void onServiceUnregistered(NsdServiceInfo s) {}
                public void onUnregistrationFailed(NsdServiceInfo s, int e) {}
            };
            nsd().registerService(i, NsdManager.PROTOCOL_DNS_SD, sign);
            awake(true);
            JSArray a = new JSArray();
            for (String s : LanCore.addresses()) a.put(s);
            tell("ready", new JSObject().put("port", port).put("addresses", a));
            call.resolve();
        } catch (IOException e) {
            call.reject(String.valueOf(e.getMessage()));
        }
    }

    @PluginMethod
    public void browse(PluginCall call) {
        if (!mayUse(call)) return;
        endSearch();
        search = new NsdManager.DiscoveryListener() {
            public void onDiscoveryStarted(String t) {}
            public void onDiscoveryStopped(String t) {}
            public void onStartDiscoveryFailed(String t, int e) { tell("failed", new JSObject().put("why", "Could not look for games: " + e)); }
            public void onStopDiscoveryFailed(String t, int e) {}
            public void onServiceFound(NsdServiceInfo s) {
                if (search != this) return;
                if (found.put(s.getServiceName(), s) == null) tell("found", new JSObject().put("name", s.getServiceName()));
            }
            public void onServiceLost(NsdServiceInfo s) {
                if (search != this) return;
                if (found.remove(s.getServiceName()) != null) tell("lost", new JSObject().put("name", s.getServiceName()));
            }
        };
        nsd().discoverServices(SERVICE, NsdManager.PROTOCOL_DNS_SD, search);
        call.resolve();
    }

    @PluginMethod
    public void join(PluginCall call) {
        if (!mayUse(call)) return;
        awake(true);
        String name = call.getString("name"), address = call.getString("address");
        if (name == null) {
            int port = call.getInt("port", LanCore.PORT);
            new Thread(() -> {
                try {
                    List<InetAddress> a = new ArrayList<>();
                    a.add(InetAddress.getByName(address));
                    core.join(a, port);
                } catch (IOException e) { tell("failed", new JSObject().put("why", "That address isn't right")); }
            }).start();
            call.resolve();
            return;
        }
        NsdServiceInfo s = found.get(name);
        if (s == null) { tell("failed", new JSObject().put("why", "That game has gone")); call.resolve(); return; }
        nsd().resolveService(s, new NsdManager.ResolveListener() {
            public void onResolveFailed(NsdServiceInfo i, int e) { tell("failed", new JSObject().put("why", "Could not find that phone: " + e)); }
            public void onServiceResolved(NsdServiceInfo i) {
                List<InetAddress> all = new ArrayList<>(), v4 = new ArrayList<>();
                if (Build.VERSION.SDK_INT >= 34) all.addAll(i.getHostAddresses()); else if (i.getHost() != null) all.add(i.getHost());
                for (InetAddress a : all) if (a instanceof Inet4Address) v4.add(a);
                all.removeAll(v4);
                v4.addAll(all); // the plain kind of address first
                core.join(v4, i.getPort());
            }
        });
        call.resolve();
    }

    @PluginMethod
    public void write(PluginCall call) {
        core.send(call.getString("text", ""), call.getInt("peer"), Boolean.TRUE.equals(call.getBoolean("lossy", false)));
        call.resolve();
    }

    @PluginMethod
    public void kick(PluginCall call) { core.kick(call.getInt("peer", -1)); call.resolve(); }

    @PluginMethod
    public void stopBrowsing(PluginCall call) { endSearch(); call.resolve(); }

    @PluginMethod
    public void stop(PluginCall call) { awake(false); endAll(); call.resolve(); }

    private void endSearch() {
        NsdManager.DiscoveryListener s = search;
        search = null;
        found.clear();
        if (s != null) try { nsd().stopServiceDiscovery(s); } catch (IllegalArgumentException ignored) {}
    }

    private void endAll() {
        endSearch();
        if (sign != null) try { nsd().unregisterService(sign); } catch (IllegalArgumentException ignored) {}
        sign = null;
        core.stop();
    }

    @Override
    protected void handleOnDestroy() { endAll(); }
}
