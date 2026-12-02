import { useState, useEffect, useMemo } from "react";
import { useNavigate } from "@tanstack/react-router";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  Clock,
  Droplets,
  Leaf,
  Search,
  ShieldAlert,
  Sparkles,
  Sprout,
  Sun,
  X,
} from "lucide-react";

type GuideCategory = "Semua" | "Pemula" | "Penyiraman" | "Nutrisi" | "Hama" | "Panen";

interface GardeningGuide {
  id: string;
  title: string;
  category: Exclude<GuideCategory, "Semua">;
  readTime: string;
  summary: string;
  icon: typeof BookOpen;
  steps: string[];
  tips: string;
  action?: {
    label: string;
    to: "/beranda" | "/jadwal" | "/scan" | "/toko";
  };
}

const GARDENING_GUIDES: GardeningGuide[] = [
  {
    id: "media-tanam-pot",
    title: "Memilih Media Tanam & Pot yang Tepat",
    category: "Pemula",
    readTime: "3 mnt",
    summary: "Kombinasi tanah, sekam bakar, dan kompos agar akar bernapas dan tidak busuk.",
    icon: Sprout,
    steps: [
      "Pastikan pot memiliki lubang drainase di bagian bawah agar air berlebih tidak menggenang.",
      "Gunakan campuran media tanam dengan rasio 1:1:1 antara tanah gembur, sekam bakar, dan kompos matang.",
      "Untuk sayuran daun (kangkung, bayam, selada), pot berdiameter 15–20 cm sudah cukup.",
      "Untuk tanaman buah (cabai, tomat, terong), gunakan pot minimal 25–30 cm agar akar leluasa berkembang.",
    ],
    tips: "Tambahkan selapis kerikil atau pecahan genteng di dasar pot untuk mencegah tanah menyumbat lubang drainase.",
    action: { label: "Lihat Kebutuhan di Toko", to: "/toko" },
  },
  {
    id: "teknik-penyiraman",
    title: "Teknik Penyiraman Sesuai Cuaca",
    category: "Penyiraman",
    readTime: "2 mnt",
    summary: "Kapan waktu terbaik menyiram dan cara mengecek kelembapan tanah.",
    icon: Droplets,
    steps: [
      "Siram tanaman pada pagi hari (06.00–08.00) atau sore hari (16.30–18.00) saat penguapan rendah.",
      "Colokkan jari sedalam 2–3 cm ke dalam tanah sebelum menyiram; jika masih lembap, tunda penyiraman.",
      "Arahkan air ke pangkal batang/tanah, hindari membasahi daun di malam hari untuk mencegah jamur.",
      "Saat musim hujan atau kelembapan tinggi, kurangi frekuensi siram agar akar tidak busuk.",
    ],
    tips: "Gunakan fitur Jadwal Rawat di Kebunin yang otomatis menyesuaikan pengingat dengan kondisi cuaca lokasimu.",
    action: { label: "Buka Jadwal Rawat", to: "/jadwal" },
  },
  {
    id: "pemupukan-organik",
    title: "Pemupukan Organik & Nutrisi Seimbang",
    category: "Nutrisi",
    readTime: "3 mnt",
    summary: "Jadwal pemberian pupuk kompos, POC, dan nutrisi fase tumbuh vs berbuah.",
    icon: Leaf,
    steps: [
      "Pada fase vegetatif (pertumbuhan daun), berikan pupuk tinggi Nitrogen seperti kompos atau POC daun setiap 1–2 minggu.",
      "Saat tanaman mulai berbunga dan berbuah, tambahkan pupuk kaya Fosfor & Kalium (seperti pupuk organik buah atau abu sekam).",
      "Taburkan pupuk padat di sekeliling tepi pot (jangan menempel langsung pada batang), lalu siram secukupnya.",
      "Jangan memberi pupuk berlebihan sekaligus karena dapat menyebabkan daun terbakar (over-fertilizing).",
    ],
    tips: "Ampas kopi yang sudah dikeringkan atau air cucian beras fermentasi dapat menjadi pupuk tambahan yang ramah lingkungan.",
    action: { label: "Cek Jadwal Pupuk", to: "/jadwal" },
  },
  {
    id: "atasi-hama-alami",
    title: "Mengatasi Hama & Penyakit Daun Alami",
    category: "Hama",
    readTime: "4 mnt",
    summary: "Deteksi dini kutu daun, ulat, bercak daun, serta cara membuat semprotan nabati.",
    icon: ShieldAlert,
    steps: [
      "Periksa bagian bawah daun secara rutin minimal 2 kali seminggu untuk mendeteksi kutu putih atau telur ulat.",
      "Pisahkan sementara tanaman yang terinfeksi agar hama atau spora jamur tidak menular ke pot lain.",
      "Pangkas daun yang sudah menguning parah atau berbercak cokelat/hitam dan buang jauh dari area kebun.",
      "Semprotkan larutan air + sedikit sabun cuci piring lembut atau ekstrak bawang putih pada sore hari.",
    ],
    tips: "Jika daun tampak berbercak atau layu dan kamu ragu penyebabnya, gunakan fitur Scan Daun AI untuk diagnosis cepat.",
    action: { label: "Scan Daun Sekarang", to: "/scan" },
  },
  {
    id: "kebutuhan-cahaya",
    title: "Mengatur Kebutuhan Sinar Matahari",
    category: "Pemula",
    readTime: "2 mnt",
    summary: "Menempatkan tanaman di balkon atau teras sesuai intensitas cahaya.",
    icon: Sun,
    steps: [
      "Tanaman buah seperti cabai, tomat, dan terong membutuhkan sinar matahari langsung 6–8 jam per hari.",
      "Sayuran daun (bayam, kangkung, pakcoy) dan herbal (mint, seledri) dapat tumbuh baik di cahaya parsial 4–5 jam.",
      "Putar posisi pot 90° setiap beberapa hari agar batang tumbuh tegak dan tidak miring mencari cahaya.",
      "Gunakan paranet jika teras terlalu terik di siang bolong (suhu > 34°C) agar daun muda tidak layu.",
    ],
    tips: "Batang tanaman yang memanjang kurus dan pucat (etiolasi) adalah tanda tanaman kekurangan sinar matahari.",
  },
  {
    id: "pemangkasan-panen",
    title: "Pemangkasan & Teknik Panen Produktif",
    category: "Panen",
    readTime: "3 mnt",
    summary: "Cara memangkas pucuk dan memanen agar tanaman terus menghasilkan tunas baru.",
    icon: Sparkles,
    steps: [
      "Gunakan gunting tanaman yang bersih (lap dengan alkohol sebelum dipakai) untuk menghindari infeksi luka potong.",
      "Pangkas tunas air pada batang bawah tomat/cabai agar nutrisi fokus ke cabang utama dan buah.",
      "Untuk daun mint, kemangi, atau bayam, petik pucuk di atas ruas daun agar tumbuh dua cabang baru yang lebih rimbun.",
      "Panen di pagi hari saat tanaman masih segar dan kadar air daun optimal.",
    ],
    tips: "Catat hari tanam di Beranda Kebunin untuk memantau usia tanaman dan estimasi waktu panennya.",
    action: { label: "Lihat Kebun Saya", to: "/beranda" },
  },
];

const CATEGORIES: GuideCategory[] = ["Semua", "Pemula", "Penyiraman", "Nutrisi", "Hama", "Panen"];

interface PanduanBerkebunModalProps {
  open: boolean;
  onClose: () => void;
  userId?: string;
}

export function PanduanBerkebunModal({ open, onClose, userId }: PanduanBerkebunModalProps) {
  const navigate = useNavigate();
  const storageKey = `kebunin_read_guides_${userId || "guest"}`;

  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<GuideCategory>("Semua");
  const [selectedGuide, setSelectedGuide] = useState<GardeningGuide | null>(null);
  const [readGuideIds, setReadGuideIds] = useState<string[]>([]);

  useEffect(() => {
    if (!open || typeof window === "undefined") return;
    try {
      const saved = localStorage.getItem(storageKey);
      setReadGuideIds(saved ? JSON.parse(saved) : []);
    } catch {
      setReadGuideIds([]);
    }
  }, [open, storageKey]);

  const toggleGuideRead = (guideId: string) => {
    setReadGuideIds((prev) => {
      const next = prev.includes(guideId)
        ? prev.filter((id) => id !== guideId)
        : [...prev, guideId];
      if (typeof window !== "undefined") {
        localStorage.setItem(storageKey, JSON.stringify(next));
      }
      return next;
    });
  };

  const filteredGuides = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return GARDENING_GUIDES.filter((guide) => {
      const matchesCategory =
        selectedCategory === "Semua" || guide.category === selectedCategory;
      const matchesSearch =
        !q ||
        guide.title.toLowerCase().includes(q) ||
        guide.summary.toLowerCase().includes(q) ||
        guide.category.toLowerCase().includes(q);
      return matchesCategory && matchesSearch;
    });
  }, [searchQuery, selectedCategory]);

  if (!open) return null;

  const handleClose = () => {
    setSelectedGuide(null);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm p-5 animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-2xl w-full max-w-sm p-6 shadow-xl relative animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[90vh]">
        {selectedGuide ? (
          <>
            {/* Detail Header */}
            <div className="flex items-start gap-2 mb-3">
              <button
                type="button"
                onClick={() => setSelectedGuide(null)}
                className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground transition-colors cursor-pointer shrink-0 mt-0.5"
                aria-label="Kembali ke daftar panduan"
              >
                <ArrowLeft className="size-4" />
              </button>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 mb-1">
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-primary/10 text-primary">
                    {selectedGuide.category}
                  </span>
                  <span className="text-[10px] text-muted-foreground flex items-center gap-1">
                    <Clock className="size-3" />
                    {selectedGuide.readTime} baca
                  </span>
                </div>
                <h2 className="text-base font-bold text-foreground leading-snug">
                  {selectedGuide.title}
                </h2>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground transition-colors cursor-pointer shrink-0"
                aria-label="Tutup"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Detail Body */}
            <div className="flex-1 overflow-y-auto pr-1 space-y-4">
              <p className="text-xs text-muted-foreground leading-relaxed bg-muted/40 border border-border rounded-xl p-3">
                {selectedGuide.summary}
              </p>

              <div>
                <h3 className="text-xs font-bold text-foreground mb-2.5 uppercase tracking-wide">
                  Langkah Praktis
                </h3>
                <ol className="space-y-2.5">
                  {selectedGuide.steps.map((step, idx) => (
                    <li
                      key={idx}
                      className="flex items-start gap-2.5 text-xs text-foreground leading-relaxed"
                    >
                      <span className="size-5 rounded-full bg-primary/10 text-primary font-bold text-[11px] flex items-center justify-center shrink-0 mt-0.5">
                        {idx + 1}
                      </span>
                      <span className="flex-1">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>

              <div className="bg-accent-soft border border-accent/30 rounded-xl p-3">
                <p className="text-[11px] font-bold text-primary-dark mb-1 flex items-center gap-1.5">
                  <Sparkles className="size-3.5 text-primary" />
                  Tips Kebunin
                </p>
                <p className="text-xs text-foreground/90 leading-relaxed">{selectedGuide.tips}</p>
              </div>
            </div>

            {/* Detail Footer */}
            <div className="mt-4 pt-3 border-t border-border flex flex-col gap-2">
              {selectedGuide.action && (
                <button
                  type="button"
                  onClick={() => {
                    const target = selectedGuide.action!.to;
                    handleClose();
                    navigate({ to: target });
                  }}
                  className="w-full bg-primary text-primary-foreground py-2.5 rounded-xl font-semibold text-xs hover:bg-primary/95 transition-colors cursor-pointer flex items-center justify-center gap-1.5"
                >
                  {selectedGuide.action.label}
                  <ChevronRight className="size-4" />
                </button>
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => toggleGuideRead(selectedGuide.id)}
                  className={`flex-1 py-2.5 rounded-xl font-semibold text-xs transition-colors cursor-pointer flex items-center justify-center gap-1.5 border ${
                    readGuideIds.includes(selectedGuide.id)
                      ? "bg-success/15 border-success/40 text-primary-dark"
                      : "bg-muted/60 border-border text-foreground hover:bg-muted"
                  }`}
                >
                  <CheckCircle2 className="size-4" />
                  {readGuideIds.includes(selectedGuide.id) ? "Sudah Dibaca" : "Tandai Dibaca"}
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedGuide(null)}
                  className="px-4 bg-muted text-muted-foreground py-2.5 rounded-xl font-semibold text-xs hover:bg-muted/80 transition-colors cursor-pointer"
                >
                  Daftar
                </button>
              </div>
            </div>
          </>
        ) : (
          <>
            {/* List Header */}
            <div className="flex items-start justify-between gap-2 mb-1">
              <div>
                <h2 className="text-lg font-bold text-foreground">Panduan Berkebun</h2>
                <p className="text-xs text-muted-foreground">
                  {readGuideIds.length}/{GARDENING_GUIDES.length} panduan selesai dibaca
                </p>
              </div>
              <button
                type="button"
                onClick={handleClose}
                className="p-1.5 hover:bg-muted rounded-lg text-muted-foreground transition-colors cursor-pointer"
                aria-label="Tutup"
              >
                <X className="size-4" />
              </button>
            </div>

            {/* Search */}
            <div className="relative mt-3 mb-2.5">
              <Search className="size-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Cari panduan atau topik..."
                className="w-full pl-9 pr-3 py-2 border border-border rounded-xl bg-background text-xs outline-none focus:ring-2 focus:ring-primary/20"
              />
            </div>

            {/* Category Filter Pills */}
            <div className="flex gap-1.5 overflow-x-auto pb-2 mb-2 no-scrollbar">
              {CATEGORIES.map((category) => {
                const active = selectedCategory === category;
                return (
                  <button
                    key={category}
                    type="button"
                    onClick={() => setSelectedCategory(category)}
                    className={`px-2.5 py-1 rounded-full text-[11px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "bg-muted text-muted-foreground hover:bg-muted/80"
                    }`}
                  >
                    {category}
                  </button>
                );
              })}
            </div>

            {/* Guide List */}
            <div className="space-y-2.5 flex-1 overflow-y-auto pr-1">
              {filteredGuides.length === 0 ? (
                <div className="text-center py-8 px-4 bg-muted/30 rounded-xl border border-dashed border-border">
                  <BookOpen className="size-7 text-muted-foreground mx-auto mb-2 opacity-60" />
                  <p className="text-xs font-medium text-foreground">Panduan tidak ditemukan</p>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Coba kata kunci atau kategori lain.
                  </p>
                </div>
              ) : (
                filteredGuides.map((guide) => {
                  const Icon = guide.icon;
                  const isRead = readGuideIds.includes(guide.id);
                  return (
                    <button
                      key={guide.id}
                      type="button"
                      onClick={() => setSelectedGuide(guide)}
                      className="w-full flex items-center gap-3 p-3 bg-muted/40 border border-border hover:border-primary/30 hover:bg-muted/70 rounded-xl text-left transition-all cursor-pointer group"
                    >
                      <div className="size-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center shrink-0 group-hover:bg-primary group-hover:text-primary-foreground transition-all">
                        <Icon className="size-4" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5">
                          <p className="text-xs font-semibold text-foreground truncate">
                            {guide.title}
                          </p>
                          {isRead && (
                            <CheckCircle2 className="size-3.5 text-primary shrink-0" />
                          )}
                        </div>
                        <p className="text-[10px] text-muted-foreground line-clamp-1 mt-0.5">
                          {guide.summary}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-[10px] font-medium text-primary">
                            {guide.category}
                          </span>
                          <span className="text-[10px] text-muted-foreground">
                            • {guide.readTime}
                          </span>
                        </div>
                      </div>
                      <ChevronRight className="size-4 text-muted-foreground shrink-0" />
                    </button>
                  );
                })
              )}
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={handleClose}
                className="w-full bg-muted text-muted-foreground py-2.5 rounded-xl font-semibold text-sm hover:bg-muted/80 transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
