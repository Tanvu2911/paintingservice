import { useState, useEffect } from "react";
import { CalendarPlus, ArrowRight, Sparkles, ShieldCheck, ChevronLeft, ChevronRight, CheckCircle2, Building2 } from "lucide-react";
import ScrollReveal from "../common/ScrollReveal";

const SHOWCASE_ITEMS = [
  {
    id: 1,
    image: "/hero-living.jpg",
    title: "Phòng Khách Sang Trọng",
    palette: "Kem Ấm & Xanh Sage",
    colorDots: ["#E7DFD5", "#98A898", "#2C3E50"],
    feature: "Bề mặt mịn lì • Chống bám bẩn 100%",
  },
  {
    id: 2,
    image: "/hero-luxury.jpg",
    title: "Nội Thất Tân Cổ Điển",
    palette: "Trắng Sứ & Phào Chỉ Vàng",
    colorDots: ["#F9F9F7", "#D4AF37", "#3B4252"],
    feature: "Đường nét sắc cạnh • Độ hoàn thiện 5 sao",
  },
  {
    id: 3,
    image: "/hero-villa.jpg",
    title: "Biệt Thự Hiện Đại",
    palette: "Trắng Tuyết & Xám Slate",
    colorDots: ["#FFFFFF", "#64748B", "#1E293B"],
    feature: "Sơn ngoại thất cao cấp • Chống thấm 10 năm",
  },
];

export default function HeroSection({ onBookingCTA }) {
  const [activeIdx, setActiveIdx] = useState(0);

  // Tự động chuyển ảnh nền sau mỗi 4.5 giây
  useEffect(() => {
    const timer = setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % SHOWCASE_ITEMS.length);
    }, 4500);
    return () => clearInterval(timer);
  }, []);

  const currentItem = SHOWCASE_ITEMS[activeIdx];

  const handlePrev = () => {
    setActiveIdx((prev) => (prev === 0 ? SHOWCASE_ITEMS.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setActiveIdx((prev) => (prev + 1) % SHOWCASE_ITEMS.length);
  };

  return (
    <section className="relative overflow-hidden bg-slate-950 text-white min-h-[calc(100vh-4rem)] lg:h-[calc(100vh-4rem)] flex items-end pb-12 sm:pb-16 lg:pb-16 border-b border-slate-800/80">
      {/* ẢNH CÔNG TRÌNH FULL BANNER 100% (Full Background Slider - Fade êm ái) */}
      <div className="absolute inset-0 w-full h-full overflow-hidden">
        {SHOWCASE_ITEMS.map((item, idx) => (
          <div
            key={item.id}
            className={`absolute inset-0 w-full h-full transition-opacity duration-700 ease-in-out ${
              idx === activeIdx ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          >
            <img
              src={item.image}
              alt={item.title}
              className="w-full h-full object-cover object-center"
            />
          </div>
        ))}

        {/* Lớp phủ đa tầng: Tập trung tối góc trái phía dưới để chữ đọc cực kỳ rõ nét */}
        <div className="absolute inset-0 bg-gradient-to-r from-slate-950/95 via-slate-950/65 to-transparent pointer-events-none" />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/95 via-slate-950/40 to-transparent pointer-events-none" />
      </div>

      {/* Nút lùi/tiến đổi ảnh banner tinh tế, bán trong suốt */}
      <button
        type="button"
        onClick={handlePrev}
        aria-label="Ảnh trước"
        className="hidden md:flex absolute left-4 lg:left-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/30 hover:bg-black/60 border border-white/15 text-white/80 hover:text-white items-center justify-center backdrop-blur-md transition-all z-20 cursor-pointer shadow-lg hover:scale-105"
      >
        <ChevronLeft className="w-5 h-5" />
      </button>
      <button
        type="button"
        onClick={handleNext}
        aria-label="Ảnh kế tiếp"
        className="hidden md:flex absolute right-4 lg:right-6 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-black/30 hover:bg-black/60 border border-white/15 text-white/80 hover:text-white items-center justify-center backdrop-blur-md transition-all z-20 cursor-pointer shadow-lg hover:scale-105"
      >
        <ChevronRight className="w-5 h-5" />
      </button>

      {/* NỘI DUNG CHÍNH (Góc trái phía dưới, tinh tế, sang trọng) */}
      <div className="relative w-full px-6 sm:px-10 lg:px-12 z-10">
        <div className="max-w-2xl flex flex-col items-start space-y-3.5 text-left">
          
          <ScrollReveal animation="fade-up">
            {/* Tiêu đề ngắn gọn, quyền lực */}
            <h1 className="text-3xl sm:text-5xl lg:text-6xl font-black tracking-tight text-white leading-[1.12]">
              Nâng Tầm Không Gian Sống <br />
              <span className="bg-gradient-to-r from-amber-300 via-amber-400 to-yellow-300 bg-clip-text text-transparent">
                Đẳng Cấp &amp; Bền Màu
              </span>
            </h1>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={100}>
            {/* Mô tả súc tích */}
            <p className="text-sm sm:text-base lg:text-lg text-slate-200/90 leading-relaxed font-normal max-w-lg drop-shadow-sm">
              Khảo sát &amp; tư vấn phối màu 0đ tận nơi. Thi công sắc nét, bảo hành điện tử chính hãng 5 năm.
            </p>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={200}>
            {/* Nút hành động duy nhất, tinh tế */}
            <div className="pt-2">
              <button
                type="button"
                onClick={onBookingCTA}
                className="px-6 py-3.5 bg-amber-500 hover:bg-amber-600 active:bg-amber-700 text-white font-bold text-sm sm:text-base rounded-xl shadow-lg transition-all flex items-center gap-2 cursor-pointer hover:scale-[1.02]"
              >
                <CalendarPlus className="w-4 h-4 sm:w-5 sm:h-5" />
                <span>Đặt Lịch Khảo Sát 0đ</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </ScrollReveal>
        </div>
      </div>

      {/* THANH ĐIỀU KHIỂN SLIDER TINH GỌN (Góc dưới bên phải, thoáng đãng, hiện đại) */}
      <div className="absolute bottom-5 sm:bottom-8 right-6 sm:right-12 z-20 flex items-center gap-2 sm:gap-3 bg-black/40 backdrop-blur-md px-3.5 py-2 rounded-full border border-white/15">
        <span className="text-[11px] font-semibold text-white/90 hidden sm:inline">
          {currentItem.title}
        </span>
        <div className="flex items-center gap-1.5">
          {SHOWCASE_ITEMS.map((item, idx) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setActiveIdx(idx)}
              aria-label={`Chuyển tới ${item.title}`}
              className={`h-1.5 rounded-full transition-all duration-300 cursor-pointer ${
                idx === activeIdx
                  ? "w-6 bg-amber-400 shadow-xs"
                  : "w-2 bg-white/40 hover:bg-white/80"
              }`}
            />
          ))}
        </div>
        <span className="text-[11px] font-mono text-amber-300 font-bold ml-1">
          0{activeIdx + 1}/0{SHOWCASE_ITEMS.length}
        </span>
      </div>
    </section>
  );
}


