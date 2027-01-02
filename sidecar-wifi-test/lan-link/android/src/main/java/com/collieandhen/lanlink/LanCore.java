package com.collieandhen.lanlink;

import java.io.BufferedInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.Inet4Address;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.NetworkInterface;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.LinkedBlockingQueue;
import java.util.concurrent.atomic.AtomicInteger;

/** Passes lines of text over TCP. Plain Java with nothing from Android, so it is also tested on a computer (see test/). */
public final class LanCore {

    public static final int PORT = 47653;
    static final int MAX_LINE = 16384, MAX_PEERS = 3;

    public interface Events {
        void open(int peer);
        void close(int peer);
        void line(int peer, String text);
        void failed(String why);
    }

    private static final class Peer {
        final int id;
        final Socket socket;
        final LinkedBlockingQueue<byte[]> out = new LinkedBlockingQueue<>();
        Peer(int id, Socket socket) { this.id = id; this.socket = socket; }
    }

    private final Events events;
    private final Map<Integer, Peer> peers = new ConcurrentHashMap<>();
    private final AtomicInteger nextId = new AtomicInteger(1), round = new AtomicInteger();
    private volatile ServerSocket server;

    public LanCore(Events events) { this.events = events; }

    /** Opens the door for others and returns its port number. */
    public int host() throws IOException {
        stop();
        ServerSocket s = new ServerSocket();
        s.setReuseAddress(true);
        try {
            s.bind(new InetSocketAddress(PORT));
        } catch (IOException taken) {
            s.close();
            s = new ServerSocket(0);
        }
        server = s;
        final ServerSocket mine = s;
        final int now = round.get();
        run("lan-accept", () -> {
            while (server == mine) {
                try {
                    Socket c = mine.accept();
                    if (peers.size() >= MAX_PEERS) c.close(); else take(c, now);
                } catch (IOException e) {
                    if (server == mine) events.failed(String.valueOf(e.getMessage()));
                    return;
                }
            }
        });
        return s.getLocalPort();
    }

    /** Tries each address in turn until one answers. */
    public void join(List<InetAddress> where, int port) {
        final int now = round.get();
        run("lan-join", () -> {
            String why = "No answer";
            for (InetAddress a : where) {
                Socket c = new Socket();
                try {
                    c.connect(new InetSocketAddress(a, port), 4000);
                    take(c, now);
                    return;
                } catch (IOException e) {
                    why = String.valueOf(e.getMessage());
                    try { c.close(); } catch (IOException ignored) {}
                }
            }
            if (round.get() == now) events.failed(why);
        });
    }

    private void take(Socket c, int now) throws IOException {
        c.setTcpNoDelay(true); // send small messages straight away
        Peer p = new Peer(nextId.getAndIncrement(), c);
        synchronized (this) {
            if (round.get() != now) { c.close(); return; }
            peers.put(p.id, p);
        }
        events.open(p.id);
        run("lan-write", () -> {
            try {
                OutputStream o = c.getOutputStream();
                while (peers.get(p.id) == p) o.write(p.out.take());
            } catch (IOException | InterruptedException e) { drop(p); }
        });
        run("lan-read", () -> {
            try {
                InputStream in = new BufferedInputStream(c.getInputStream());
                ByteArrayOutputStream line = new ByteArrayOutputStream();
                for (int b; (b = in.read()) >= 0; ) {
                    if (b != '\n') {
                        line.write(b);
                        if (line.size() > MAX_LINE) break;
                    } else {
                        String s = new String(line.toByteArray(), StandardCharsets.UTF_8);
                        line.reset();
                        if (peers.get(p.id) != p) return;
                        events.line(p.id, s);
                    }
                }
            } catch (IOException ignored) {}
            drop(p);
        });
    }

    /** to = null sends to everybody. A lossy line (a position) is skipped when older ones are still waiting to leave. */
    public void send(String text, Integer to, boolean lossy) {
        byte[] data = (text + "\n").getBytes(StandardCharsets.UTF_8);
        for (Peer p : peers.values()) {
            if (to != null && to != p.id || lossy && p.out.size() > 3) continue;
            p.out.add(data);
        }
    }

    public void kick(int id) { Peer p = peers.get(id); if (p != null) drop(p); }

    private void drop(Peer p) {
        if (!peers.remove(p.id, p)) return;
        try { p.socket.close(); } catch (IOException ignored) {}
        p.out.add(new byte[0]); // lets the writing thread notice and finish
        events.close(p.id);
    }

    public void stop() {
        ServerSocket s = server;
        server = null;
        if (s != null) try { s.close(); } catch (IOException ignored) {}
        List<Peer> gone;
        synchronized (this) { round.incrementAndGet(); gone = new ArrayList<>(peers.values()); }
        for (Peer p : gone) drop(p);
    }

    private static void run(String name, Runnable r) {
        Thread t = new Thread(r, name);
        t.setDaemon(true);
        t.start();
    }

    /** This phone's own Wi-Fi addresses, to read out when the others can't see the game */
    public static List<String> addresses() {
        List<String> out = new ArrayList<>();
        try {
            for (NetworkInterface n : Collections.list(NetworkInterface.getNetworkInterfaces())) {
                if (!n.isUp() || n.isLoopback() || n.isPointToPoint()) continue;
                for (InetAddress a : Collections.list(n.getInetAddresses()))
                    if (a instanceof Inet4Address && a.isSiteLocalAddress()) out.add(a.getHostAddress());
            }
        } catch (IOException ignored) {}
        return out;
    }
}
