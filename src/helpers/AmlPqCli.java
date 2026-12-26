import java.lang.reflect.Method;

public class AmlPqCli {
    private static Object getManager() throws Exception {
        Class<?> cls = Class.forName("com.droidlogic.app.SystemControlManager");
        Method getInstance = cls.getMethod("getInstance");
        return getInstance.invoke(null);
    }

    private static int invokeInt(Object mgr, String name) {
        try {
            Method m = mgr.getClass().getMethod(name);
            Object res = m.invoke(mgr);
            if (res instanceof Integer) return ((Integer) res).intValue();
        } catch (Throwable t) {
            System.err.println("ERR " + name + ": " + t);
        }
        return -1;
    }

    private static int setInt1(Object mgr, String name, int val) {
        try {
            Method m = mgr.getClass().getMethod(name, int.class);
            Object res = m.invoke(mgr, Integer.valueOf(val));
            if (res instanceof Integer) return ((Integer) res).intValue();
        } catch (Throwable t) {
            System.err.println("ERR " + name + ": " + t);
        }
        return -1;
    }

    private static int setInt2(Object mgr, String name, int val, int a2) {
        try {
            Method m = mgr.getClass().getMethod(name, int.class, int.class);
            Object res = m.invoke(mgr, Integer.valueOf(val), Integer.valueOf(a2));
            if (res instanceof Integer) return ((Integer) res).intValue();
        } catch (Throwable t) {
            System.err.println("ERR " + name + ": " + t);
        }
        return -1;
    }

    private static int setInt3(Object mgr, String name, int val, int a2, int a3) {
        try {
            Method m = mgr.getClass().getMethod(name, int.class, int.class, int.class);
            Object res = m.invoke(mgr, Integer.valueOf(val), Integer.valueOf(a2), Integer.valueOf(a3));
            if (res instanceof Integer) return ((Integer) res).intValue();
        } catch (Throwable t) {
            System.err.println("ERR " + name + ": " + t);
        }
        return -1;
    }

    private static void printAll(Object mgr) {
        System.out.println("pq_backend=amlogic_systemcontrol");
        System.out.println("brightness=" + invokeInt(mgr, "GetBrightness"));
        System.out.println("backlight=" + invokeInt(mgr, "GetBacklight"));
        System.out.println("sharpness=" + invokeInt(mgr, "GetSharpness"));
        System.out.println("contrast=" + invokeInt(mgr, "GetContrast"));
        System.out.println("saturation=" + invokeInt(mgr, "GetSaturation"));
        System.out.println("pq_mode=" + invokeInt(mgr, "GetPQMode"));
    }

    private static void applyOne(Object mgr, String key, int val) {
        if ("brightness".equals(key)) {
            int r = setInt2(mgr, "SetBrightness", val, 1);
            System.out.println("set_brightness_rc=" + r);
        } else if ("backlight".equals(key)) {
            int r = setInt2(mgr, "SetBacklight", val, 1);
            System.out.println("set_backlight_rc=" + r);
        } else if ("sharpness".equals(key)) {
            int r = setInt3(mgr, "SetSharpness", val, 1, 1);
            System.out.println("set_sharpness_rc=" + r);
        } else if ("contrast".equals(key)) {
            int r = setInt2(mgr, "SetContrast", val, 1);
            System.out.println("set_contrast_rc=" + r);
        } else if ("saturation".equals(key)) {
            int r = setInt2(mgr, "SetSaturation", val, 1);
            System.out.println("set_saturation_rc=" + r);
        } else if ("mode".equals(key)) {
            int r = setInt3(mgr, "SetPQMode", val, 1, 0);
            System.out.println("set_mode_rc=" + r);
        } else {
            System.err.println("Unknown key: " + key);
            System.exit(2);
        }
    }

    public static void main(String[] args) {
        if (args.length < 1) {
            System.err.println("Usage: AmlPqCli get | set <key> <val> | batch <key=val>...");
            System.exit(1);
        }
        try {
            Object mgr = getManager();
            if (mgr == null) {
                System.err.println("SystemControlManager.getInstance() returned null");
                System.exit(3);
            }
            String cmd = args[0];
            if ("get".equals(cmd)) {
                printAll(mgr);
            } else if ("set".equals(cmd) && args.length >= 3) {
                String key = args[1];
                int val = Integer.parseInt(args[2]);
                applyOne(mgr, key, val);
                if ("brightness".equals(key)) {
                    System.out.println("brightness=" + invokeInt(mgr, "GetBrightness"));
                } else if ("backlight".equals(key)) {
                    System.out.println("backlight=" + invokeInt(mgr, "GetBacklight"));
                } else if ("sharpness".equals(key)) {
                    System.out.println("sharpness=" + invokeInt(mgr, "GetSharpness"));
                } else if ("contrast".equals(key)) {
                    System.out.println("contrast=" + invokeInt(mgr, "GetContrast"));
                } else if ("saturation".equals(key)) {
                    System.out.println("saturation=" + invokeInt(mgr, "GetSaturation"));
                } else if ("mode".equals(key)) {
                    System.out.println("pq_mode=" + invokeInt(mgr, "GetPQMode"));
                }
            } else if ("batch".equals(cmd)) {
                for (int i = 1; i < args.length; i++) {
                    String pair = args[i];
                    int eq = pair.indexOf('=');
                    if (eq > 0) {
                        String key = pair.substring(0, eq).trim();
                        int val = Integer.parseInt(pair.substring(eq + 1).trim());
                        applyOne(mgr, key, val);
                    }
                }
                printAll(mgr);
            } else {
                System.err.println("Invalid arguments");
                System.exit(1);
            }
        } catch (Throwable t) {
            t.printStackTrace(System.err);
            System.exit(4);
        }
    }
}
