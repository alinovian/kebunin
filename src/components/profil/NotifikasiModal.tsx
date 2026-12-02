import { useState, useEffect, useMemo, useCallback } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  Bell,
  BellRing,
  CalendarDays,
  Check,
  CheckCheck,
  CloudSun,
  Droplets,
  Flame,
  Loader2,
  ScanLine,
  Settings2,
  ShieldAlert,
  Sparkles,
  X,
} from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { getUserPlants, getUserTasks } from "@/lib/api/db.functions";
import { useWeather } from "@/hooks/use-weather";

export interface NotificationPrefs {
  wateringReminder: boolean;
  wateringTime: string;
  careReminder: boolean;
  weatherAlert: boolean;
  streakReminder: boolean;
}

const DEFAULT_PREFS: NotificationPrefs = {
  wateringReminder: true,
  wateringTime: "07:00",
  careReminder: true,
  weatherAlert: true,
  streakReminder: true,
};

export interface AppNotificationItem {
  id: string;
  title: string;
  message: string;
  category: "Jadwal" | "Kesehatan" | "Cuaca" | "Streak";
  timeLabel: string;
  urgent?: boolean;
  action?: {
    label: string;
    to: "/beranda" | "/jadwal" | "/scan" | "/toko";
  };
}

export function getNotificationPrefs(userId?: string): NotificationPrefs {
  if (typeof window === "undefined") return DEFAULT_PREFS;
  try {
    const raw = localStorage.getItem(`kebunin_notification_prefs_${userId || "guest"}`);
    if (!raw) return DEFAULT_PREFS;
    return { ...DEFAULT_PREFS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function getReadNotificationIds(userId?: string): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = localStorage.getItem(`kebunin_read_notifications_${userId || "guest"}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

interface NotifikasiModalProps {
  open: boolean;
  onClose: () => void;
  userId?: string;
  streak?: number;
  onUnreadCountChange?: (count: number) => void;
}

export function NotifikasiModal({
  open,
  onClose,
  userId,
  streak = 0,
  onUnreadCountChange,
}: NotifikasiModalProps) {
  const navigate = useNavigate();
  const { temperature, humidity, settings: weatherSettings } = useWeather();

  const [activeTab, setActiveTab] = useState<"inbox" | "preferences">("inbox");
  const [loading, setLoading] = useState(false);
  const [tasks, setTasks] = useState<any[]>([]);
  const [plants, setPlants] = useState<any[]>([]);
  const [readIds, setReadIds] = useState<string[]>(() => getReadNotificationIds(userId));
  const [prefs, setPrefs] = useState<NotificationPrefs>(() => getNotificationPrefs(userId));
  const [browserPermission, setBrowserPermission] = useState<NotificationPermission | "unsupported">(
    () => {
      if (typeof window === "undefined" || typeof Notification === "undefined") {
        return "unsupported";
      }
      return Notification.permission;
    },
  );

  const loadData = useCallback(async () => {
    if (!userId) return;
    setLoading(true);
    try {
      const [tasksRes, plantsRes] = await Promise.all([
        getUserTasks({ data: { userId } }),
        getUserPlants({ data: { userId } }),
      ]);
      setTasks(Array.isArray(tasksRes) ? tasksRes : []);
      setPlants(Array.isArray(plantsRes) ? plantsRes : []);
    } catch (err) {
      console.error("Gagal memuat notifikasi:", err);
    } finally {
      setLoading(false);
    }
  }, [userId]);

  useEffect(() => {
    if (open) {
      setReadIds(getReadNotificationIds(userId));
      setPrefs(getNotificationPrefs(userId));
      if (typeof window !== "undefined" && typeof Notification !== "undefined") {
        setBrowserPermission(Notification.permission);
      }
      loadData();
    }
  }, [open, userId, loadData]);

  const notifications = useMemo<AppNotificationItem[]>(() => {
    const items: AppNotificationItem[] = [];

    // 1. Sick plants alert
    const sickPlants = plants.filter((p) => p.status && p.status !== "Sehat");
    for (const plant of sickPlants) {
      items.push({
        id: `plant-sick-${plant.id}`,
        title: `${plant.name} Perlu Perhatian`,
        message: `Status tanaman saat ini "${plant.status}". Pantau kondisi daun atau jalankan perawatan kuratif.`,
        category: "Kesehatan",
        timeLabel: "Hari ini",
        urgent: true,
        action: { label: "Scan Ulang", to: "/scan" },
      });
    }

    // 2. Pending curative tasks
    const pendingTasks = tasks.filter((t) => !t.is_done);
    const curativeTasks = pendingTasks.filter((t) => Boolean(t.curative));
    for (const task of curativeTasks.slice(0, 3)) {
      items.push({
        id: `task-curative-${task.id}`,
        title: "Tugas Pemulihan Tanaman",
        message: `${task.title}${task.time ? ` • Jadwal ${task.time}` : ""}`,
        category: "Kesehatan",
        timeLabel: task.time || "Hari ini",
        urgent: true,
        action: { label: "Lihat Jadwal", to: "/jadwal" },
      });
    }

    // 3. Routine pending tasks
    const routineTasks = pendingTasks.filter((t) => !t.curative);
    if (prefs.wateringReminder || prefs.careReminder) {
      for (const task of routineTasks.slice(0, 4)) {
        const isWatering =
          String(task.type).toLowerCase() === "air" ||
          String(task.title).toLowerCase().includes("siram");
        if (isWatering && !prefs.wateringReminder) continue;
        if (!isWatering && !prefs.careReminder) continue;

        items.push({
          id: `task-routine-${task.id}`,
          title: isWatering ? "Waktunya Menyiram" : "Pengingat Perawatan",
          message: `${task.title}${task.time ? ` • Pukul ${task.time}` : ""}`,
          category: "Jadwal",
          timeLabel: task.time || "Hari ini",
          action: { label: "Buka Jadwal", to: "/jadwal" },
        });
      }
    }

    // 4. Weather advisory
    if (prefs.weatherAlert && temperature !== null) {
      const area = weatherSettings.desa || weatherSettings.kabupaten || "lokasimu";
      if (temperature >= 32) {
        items.push({
          id: `weather-hot-${temperature}`,
          title: `Cuaca Panas (${temperature}°C)`,
          message: `Suhu di ${area} cukup terik. Cek kelembapan tanah pot dan hindari penyiraman di tengah siang.`,
          category: "Cuaca",
          timeLabel: "Sekarang",
          action: { label: "Cek Kebun", to: "/beranda" },
        });
      } else if (humidity !== null && humidity >= 80) {
        items.push({
          id: `weather-humid-${humidity}`,
          title: `Kelembapan Tinggi (${humidity}%)`,
          message: `Udara di ${area} lembap. Kurangi penyiraman berlebih dan perhatikan bercak jamur pada daun.`,
          category: "Cuaca",
          timeLabel: "Sekarang",
          action: { label: "Scan Daun", to: "/scan" },
        });
      }
    }

    // 5. Streak reminder
    if (prefs.streakReminder) {
      items.push({
        id: `streak-daily-${streak}`,
        title: streak > 0 ? `Pertahankan Streak ${streak} Hari!` : "Mulai Streak Berkebunmu",
        message:
          pendingTasks.length > 0
            ? `Selesaikan ${pendingTasks.length} tugas tersisa hari ini untuk menjaga konsistensi kebunmu.`
            : "Semua tugas hari ini beres! Terus pantau tanamanmu setiap hari.",
        category: "Streak",
        timeLabel: "Harian",
        action: pendingTasks.length > 0 ? { label: "Lihat Jadwal", to: "/jadwal" } : undefined,
      });
    }

    return items;
  }, [plants, tasks, prefs, temperature, humidity, weatherSettings, streak]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !readIds.includes(n.id)).length,
    [notifications, readIds],
  );

  useEffect(() => {
    onUnreadCountChange?.(unreadCount);
  }, [unreadCount, onUnreadCountChange]);

  const markAsRead = (id: string) => {
    setReadIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      if (typeof window !== "undefined") {
        localStorage.setItem(`kebunin_read_notifications_${userId || "guest"}`, JSON.stringify(next));
      }
      return next;
    });
  };

  const markAllAsRead = () => {
    const allIds = notifications.map((n) => n.id);
    setReadIds(allIds);
    if (typeof window !== "undefined") {
      localStorage.setItem(`kebunin_read_notifications_${userId || "guest"}`, JSON.stringify(allIds));
    }
    toast.success("Semua notifikasi ditandai sudah dibaca");
  };

  const updatePref = <K extends keyof NotificationPrefs>(key: K, value: NotificationPrefs[K]) => {
    setPrefs((prev) => {
      const next = { ...prev, [key]: value };
      if (typeof window !== "undefined") {
        localStorage.setItem(`kebunin_notification_prefs_${userId || "guest"}`, JSON.stringify(next));
      }
      return next;
    });
  };

  const handleRequestPushPermission = async () => {
    if (typeof window === "undefined" || typeof Notification === "undefined") {
      toast.info("Browser ini tidak mendukung notifikasi push. Pengingat tetap tampil di aplikasi.");
      return;
    }
    try {
      const result = await Notification.requestPermission();
      setBrowserPermission(result);
      if (result === "granted") {
        toast.success("Notifikasi browser berhasil diaktifkan!");
      } else if (result === "denied") {
        toast.error("Izin notifikasi ditolak. Kamu bisa mengizinkannya lewat pengaturan browser.");
      }
    } catch {
      toast.error("Gagal meminta izin notifikasi browser.");
    }
  };

  const handleTestNotification = () => {
    if (
      typeof window !== "undefined" &&
      typeof Notification !== "undefined" &&
      Notification.permission === "granted"
    ) {
      new Notification("Kebunin — Pengingat Siram 🌱", {
        body: "Saatnya cek kelembapan tanah dan rawat tanamanmu hari ini!",
      });
      toast.success("Notifikasi tes dikirim!");
    } else {
      toast.info("Pengingat Kebunin: Saatnya cek tanamanmu hari ini! 🌱");
    }
  };

  if (!open) return null;

  const getCategoryIcon = (category: AppNotificationItem["category"]) => {
    switch (category) {
      case "Kesehatan":
        return ShieldAlert;
      case "Cuaca":
        return CloudSun;
      case "Streak":
        return Flame;
      case "Jadwal":
      default:
        return Droplets;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-5 animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-2xl w-full max-w-sm p-6 shadow-xl relative animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {/* Header */}
        <div className="flex items-start justify-between gap-2 mb-3">
          <div>
            <h2 className="text-lg font-bold text-foreground">Notifikasi</h2>
            <p className="text-xs text-muted-foreground">
              {unreadCount > 0
                ? `${unreadCount} pengingat belum dibaca`
                : "Semua pengingat sudah terbaca"}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="size-4" />
          </button>
        </div>

        {/* Segmented Tabs */}
        <div className="grid grid-cols-2 gap-1.5 p-1 bg-muted rounded-xl mb-4">
          <button
            type="button"
            onClick={() => setActiveTab("inbox")}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "inbox"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Bell className="size-3.5" />
            Kotak Masuk
            {unreadCount > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] font-bold rounded-full bg-primary text-primary-foreground leading-none">
                {unreadCount}
              </span>
            )}
          </button>
          <button
            type="button"
            onClick={() => setActiveTab("preferences")}
            className={`py-2 px-3 rounded-lg text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
              activeTab === "preferences"
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            <Settings2 className="size-3.5" />
            Pengingat
          </button>
        </div>

        {activeTab === "inbox" ? (
          <>
            {unreadCount > 0 && (
              <div className="flex justify-end mb-2">
                <button
                  type="button"
                  onClick={markAllAsRead}
                  className="text-[11px] font-semibold text-primary hover:text-primary-dark flex items-center gap-1 cursor-pointer"
                >
                  <CheckCheck className="size-3.5" />
                  Tandai semua dibaca
                </button>
              </div>
            )}

            <div className="space-y-2.5 flex-1 overflow-y-auto pr-1">
              {loading ? (
                <div className="py-10 flex flex-col items-center justify-center text-muted-foreground">
                  <Loader2 className="size-6 animate-spin text-primary mb-2" />
                  <p className="text-xs">Memuat pengingat kebun...</p>
                </div>
              ) : notifications.length === 0 ? (
                <div className="text-center py-8 px-4 bg-muted/30 rounded-xl border border-dashed border-border">
                  <Sparkles className="size-7 text-primary mx-auto mb-2 opacity-70" />
                  <p className="text-xs font-semibold text-foreground">Belum ada notifikasi baru</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Kebunmu dalam kondisi terpantau baik.
                  </p>
                </div>
              ) : (
                notifications.map((item) => {
                  const Icon = getCategoryIcon(item.category);
                  const isRead = readIds.includes(item.id);
                  return (
                    <div
                      key={item.id}
                      onClick={() => markAsRead(item.id)}
                      className={`p-3 rounded-xl border transition-all cursor-pointer ${
                        isRead
                          ? "bg-muted/20 border-border/70 opacity-80"
                          : item.urgent
                            ? "bg-warning/10 border-warning/40"
                            : "bg-muted/40 border-border hover:border-primary/30"
                      }`}
                    >
                      <div className="flex items-start gap-3">
                        <div
                          className={`size-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                            item.urgent
                              ? "bg-warning/20 text-primary-dark"
                              : "bg-primary/10 text-primary"
                          }`}
                        >
                          <Icon className="size-4" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-xs font-semibold text-foreground truncate">
                              {item.title}
                            </p>
                            {!isRead && (
                              <span
                                className="size-2 rounded-full bg-primary shrink-0"
                                title="Belum dibaca"
                              />
                            )}
                          </div>
                          <p className="text-[11px] text-muted-foreground leading-relaxed mt-0.5">
                            {item.message}
                          </p>
                          <div className="flex items-center justify-between gap-2 mt-2">
                            <span className="text-[10px] font-medium text-muted-foreground">
                              {item.category} • {item.timeLabel}
                            </span>
                            {item.action && (
                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  markAsRead(item.id);
                                  onClose();
                                  navigate({ to: item.action!.to });
                                }}
                                className="text-[11px] font-semibold text-primary hover:underline cursor-pointer flex items-center gap-1"
                              >
                                {item.action.to === "/jadwal" ? (
                                  <CalendarDays className="size-3" />
                                ) : item.action.to === "/scan" ? (
                                  <ScanLine className="size-3" />
                                ) : null}
                                {item.action.label}
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </>
        ) : (
          <div className="space-y-3 flex-1 overflow-y-auto pr-1">
            {/* Browser Push Permission Card */}
            <div className="p-3 bg-accent-soft border border-accent/30 rounded-xl space-y-2.5">
              <div className="flex items-start gap-2.5">
                <div className="size-8 rounded-lg bg-primary/15 text-primary flex items-center justify-center shrink-0">
                  <BellRing className="size-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-foreground">Notifikasi Perangkat</p>
                  <p className="text-[11px] text-muted-foreground leading-snug mt-0.5">
                    {browserPermission === "granted"
                      ? "Izin notifikasi aktif di browser ini."
                      : browserPermission === "denied"
                        ? "Izin notifikasi diblokir browser. Aktifkan di pengaturan situs."
                        : browserPermission === "unsupported"
                          ? "Perangkat ini memakai pengingat langsung di dalam aplikasi."
                          : "Aktifkan agar pengingat siram muncul walau tab tidak dibuka."}
                  </p>
                </div>
              </div>
              <div className="flex gap-2">
                {browserPermission === "default" && (
                  <button
                    type="button"
                    onClick={handleRequestPushPermission}
                    className="flex-1 bg-primary text-primary-foreground py-2 px-3 rounded-lg text-xs font-semibold hover:bg-primary/95 transition-colors cursor-pointer"
                  >
                    Aktifkan Izin
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleTestNotification}
                  className="flex-1 bg-card border border-border text-foreground py-2 px-3 rounded-lg text-xs font-semibold hover:bg-muted transition-colors cursor-pointer"
                >
                  Tes Notifikasi
                </button>
              </div>
            </div>

            {/* Toggle Preferences */}
            <div className="bg-muted/40 border border-border rounded-xl divide-y divide-border">
              <div className="p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">Pengingat Jadwal Siram</p>
                  <p className="text-[10px] text-muted-foreground">
                    Notifikasi rutin untuk menyiram tanaman
                  </p>
                </div>
                <Switch
                  checked={prefs.wateringReminder}
                  onCheckedChange={(val) => {
                    updatePref("wateringReminder", val);
                    toast.success(
                      val ? "Pengingat siram diaktifkan" : "Pengingat siram dinonaktifkan",
                    );
                  }}
                />
              </div>

              {prefs.wateringReminder && (
                <div className="p-3 flex items-center justify-between gap-3 bg-background/50">
                  <span className="text-xs font-medium text-muted-foreground">
                    Jam pengingat favorit
                  </span>
                  <select
                    value={prefs.wateringTime}
                    onChange={(e) => {
                      updatePref("wateringTime", e.target.value);
                      toast.success(`Jam pengingat diubah ke ${e.target.value}`);
                    }}
                    className="px-2.5 py-1.5 border border-border rounded-lg bg-card text-xs font-semibold text-foreground outline-none focus:ring-2 focus:ring-primary/20 cursor-pointer"
                  >
                    <option value="06:00">06:00 WIB</option>
                    <option value="07:00">07:00 WIB</option>
                    <option value="16:30">16:30 WIB</option>
                    <option value="17:30">17:30 WIB</option>
                  </select>
                </div>
              )}

              <div className="p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">
                    Pengingat Pupuk & Pangkas
                  </p>
                  <p className="text-[10px] text-muted-foreground">
                    Jadwal pemupukan dan pemangkasan berkala
                  </p>
                </div>
                <Switch
                  checked={prefs.careReminder}
                  onCheckedChange={(val) => {
                    updatePref("careReminder", val);
                    toast.success(
                      val ? "Pengingat perawatan diaktifkan" : "Pengingat perawatan dinonaktifkan",
                    );
                  }}
                />
              </div>

              <div className="p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">Peringatan Cuaca Ekstrem</p>
                  <p className="text-[10px] text-muted-foreground">
                    Saran saat suhu panas atau kelembapan tinggi
                  </p>
                </div>
                <Switch
                  checked={prefs.weatherAlert}
                  onCheckedChange={(val) => {
                    updatePref("weatherAlert", val);
                    toast.success(
                      val ? "Peringatan cuaca diaktifkan" : "Peringatan cuaca dinonaktifkan",
                    );
                  }}
                />
              </div>

              <div className="p-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-xs font-semibold text-foreground">Pengingat Streak Harian</p>
                  <p className="text-[10px] text-muted-foreground">
                    Jaga konsistensi merawat tanaman setiap hari
                  </p>
                </div>
                <Switch
                  checked={prefs.streakReminder}
                  onCheckedChange={(val) => {
                    updatePref("streakReminder", val);
                    toast.success(
                      val ? "Pengingat streak diaktifkan" : "Pengingat streak dinonaktifkan",
                    );
                  }}
                />
              </div>
            </div>

            <div className="flex items-center gap-2 text-[11px] text-muted-foreground px-1">
              <Check className="size-3.5 text-primary shrink-0" />
              <span>Preferensi pengingat tersimpan otomatis.</span>
            </div>
          </div>
        )}

        <div className="mt-4">
          <button
            type="button"
            onClick={onClose}
            className="w-full bg-muted text-muted-foreground py-2.5 rounded-xl font-semibold text-sm hover:bg-muted/80 transition-colors cursor-pointer"
          >
            Tutup
          </button>
        </div>
      </div>
    </div>
  );
}
