import com.collieandhen.lanlink.LanCore;
import java.net.InetAddress;
import java.util.List;
import java.util.Scanner;

/** Runs the Android half on a computer. Commands come in and events go out as lines split by tabs. */
public class Bridge {
    static synchronized void say(Object... a) {
        StringBuilder b = new StringBuilder();
        for (Object o : a) b.append(b.length() > 0 ? "\t" : "").append(o);
        System.out.println(b);
    }
    public static void main(String[] x) throws Exception {
        LanCore core = new LanCore(new LanCore.Events() {
            public void open(int p) { say("open", p); }
            public void close(int p) { say("close", p); }
            public void line(int p, String t) { say("line", p, t); }
            public void failed(String w) { say("failed", w); }
        });
        Scanner in = new Scanner(System.in, "UTF-8");
        while (in.hasNextLine()) {
            String[] a = in.nextLine().split("\t", 4);
            switch (a[0]) {
                case "host": say("ready", core.host()); break;
                case "join": core.join(List.of(InetAddress.getByName(a[1])), Integer.parseInt(a[2])); break;
                case "write": core.send(a[3], Integer.valueOf(a[1]), a[2].equals("1")); break;
                case "kick": core.kick(Integer.parseInt(a[1])); break;
                case "stop": core.stop(); break;
            }
        }
    }
}
