import React, { useState, useEffect, useMemo } from "react";
import {
  Palette,
  Sparkles,
  Search,
  Eye,
  Maximize2,
  CalendarPlus,
  BookOpen,
  Check,
  ShieldCheck,
  ChevronRight,
  Sun,
  Layers,
} from "lucide-react";
import AxiosConfig from "../../util/AxiosConfig";
import ScrollReveal from "../common/ScrollReveal";
import PaintColorCatalogModal from "../common/PaintColorCatalogModal";
import ColorDetailZoomModal from "../common/ColorDetailZoomModal";

// Bộ sưu tập màu sắc xu hướng 2026 được kiến trúc sư chọn lọc
const FEATURED_COLORS = [
  {
    id: "c1",
    brandName: "Dulux",
    productName: "Dulux Ambiance 5in1 Siêu Cao Cấp",
    colorCode: "30YY 72/018",
    colorName: "Trắng Sứ Tinh Khôi",
    hexCode: "#F4F5F2",
    category: "interior",
    style: "Hiện đại & Tinh tế",
    room: "Phòng khách, Phòng ngủ",
    tag: "Bán chạy nhất",
  },
  {
    id: "c2",
    brandName: "Jotun",
    productName: "Jotun Majestic Đẹp Hoàn Hảo",
    colorCode: "7628 Treasure",
    colorName: "Xanh Sage Bắc Âu Thư Thái",
    hexCode: "#97A898",
    category: "interior",
    style: "Bắc Âu (Scandinavian)",
    room: "Phòng khách, Phòng làm việc",
    tag: "Xu hướng 2026",
  },
  {
    id: "c3",
    brandName: "Dulux",
    productName: "Dulux EasyClean Chống Bám Bẩn",
    colorCode: "20YY 83/100",
    colorName: "Kem Vani Ấm Áp",
    hexCode: "#FAF5E8",
    category: "interior",
    style: "Ấm cúng & Nhẹ nhàng",
    room: "Phòng ngủ, Bếp ăn",
    tag: "Dễ lau chùi",
  },
  {
    id: "c4",
    brandName: "Jotun",
    productName: "Jotun Jotashield Ngoại Thất",
    colorCode: "1032 Iron Grey",
    colorName: "Xám Slate Sang Trọng",
    hexCode: "#767E86",
    category: "exterior",
    style: "Tân cổ điển & Biệt thự",
    room: "Mặt tiền, Ban công",
    tag: "Chống bám bụi",
  },
  {
    id: "c5",
    brandName: "Kova",
    productName: "Kova Nano Kháng Khuẩn",
    colorCode: "K-108 Royal",
    colorName: "Vàng Kem Hoàng Gia",
    hexCode: "#F5E4B7",
    category: "interior",
    style: "Cổ điển Á Đông",
    room: "Phòng khách, Sảnh chính",
    tag: "Kháng khuẩn 99%",
  },
  {
    id: "c6",
    brandName: "Nippon Paint",
    productName: "Nippon Odour-less Không Mùi",
    colorCode: "NP BGG 1566",
    colorName: "Xanh Khói Yên Bình",
    hexCode: "#9EA8AB",
    category: "interior",
    style: "Tối giản (Minimalism)",
    room: "Phòng ngủ, Căn hộ studio",
    tag: "Không mùi sơn",
  },
  {
    id: "c7",
    brandName: "Dulux",
    productName: "Dulux Weathershield Powerflex",
    colorCode: "00YY 83/034",
    colorName: "Trắng Tuyết Pha Lê",
    hexCode: "#FAFAFA",
    category: "exterior",
    style: "Ngoại thất biệt thự",
    room: "Tường ngoài trời",
    tag: "Chống nứt 3 lần",
  },
  {
    id: "c8",
    brandName: "Jotun",
    productName: "Jotun Majestic Sang Trọng",
    colorCode: "12076 Modern Beige",
    colorName: "Nâu Be Trầm Ấm",
    hexCode: "#C8BCAE",
    category: "interior",
    style: "Sang trọng Đẳng cấp",
    room: "Phòng master, Phòng khách",
    tag: "Mịn màng như lụa",
  },
];

export default function ColorShowcaseSection({ onBookingCTA }) {
  const [colors, setColors] = useState(FEATURED_COLORS);
  const [selectedBrand, setSelectedBrand] = useState("ALL");
  const [selectedCategory, setSelectedCategory] = useState("ALL");
  const [activePreviewColor, setActivePreviewColor] = useState(FEATURED_COLORS[1]); // Mặc định xanh Sage
  const [catalogModalOpen, setCatalogModalOpen] = useState(false);
  const [zoomColor, setZoomColor] = useState(null);

  // Tải thêm danh mục màu từ API nếu có
  useEffect(() => {
    AxiosConfig.get("/paint-catalogs")
      .then((res) => {
        if (Array.isArray(res.data) && res.data.length > 0) {
          // Lấy 8-12 màu đại diện đẹp nhất kết hợp với bộ FEATURED
          const apiList = res.data.map((item, idx) => ({
            id: `api-${item.id || idx}`,
            brandName: item.brandName || "Dulux",
            productName: item.productName || "Sơn nội thất cao cấp",
            colorCode: item.colorCode || `Mã ${idx + 1}`,
            colorName: item.colorName || "Màu sắc chính hãng",
            hexCode: item.hexCode || "#F1F5F9",
            category: (item.productName || "").toLowerCase().includes("ngoại") ? "exterior" : "interior",
            style: "Chính hãng",
            room: "Nội & Ngoại thất",
            tag: item.unitPrice ? `${Number(item.unitPrice).toLocaleString("vi-VN")}đ` : "Cao cấp",
          }));
          // Kết hợp danh sách
          setColors([...FEATURED_COLORS, ...apiList.slice(0, 8)]);
        }
      })
      .catch(() => {
        // Fallback dùng FEATURED_COLORS mặc định
      });
  }, []);

  // Lọc màu theo thương hiệu và danh mục
  const filteredColors = useMemo(() => {
    return colors.filter((c) => {
      const matchBrand =
        selectedBrand === "ALL" ||
        c.brandName?.toLowerCase() === selectedBrand.toLowerCase();
      const matchCat =
        selectedCategory === "ALL" || c.category === selectedCategory;
      return matchBrand && matchCat;
    });
  }, [colors, selectedBrand, selectedCategory]);

  return (
    <section id="paint-colors" className="py-16 sm:py-24 bg-white border-b border-slate-200 relative overflow-hidden">
      {/* Background Accent Gradients */}
      <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-100/40 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-96 h-96 bg-amber-100/40 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="text-center max-w-3xl mx-auto space-y-3.5 mb-12 sm:mb-16">
          <ScrollReveal animation="fade-up">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full text-xs font-bold text-[#1E3A8A] bg-blue-50 border border-blue-200 shadow-2xs">
              <Palette className="w-3.5 h-3.5 text-[#1E3A8A]" />
              <span>BẢNG MÀU CHÍNH HÃNG XU HƯỚNG 2026</span>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={100}>
            <h2 className="text-2xl sm:text-4xl lg:text-5xl font-black text-slate-900 tracking-tight leading-tight">
              Khám Phá Sắc Màu Tôn Vinh <br className="hidden sm:inline" />
              <span className="text-[#1E3A8A]">Không Gian Sống Của Bạn</span>
            </h2>
          </ScrollReveal>

          <ScrollReveal animation="fade-up" delay={200}>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-2xl mx-auto">
              Trải nghiệm bảng màu thực tế từ các thương hiệu dẫn đầu (Dulux, Jotun, Kova, Nippon Paint). Giám sát viên sẽ mang cây quạt màu vật lý đến tận công trình để bạn cảm nhận chuẩn xác dưới ánh sáng thực tế.
            </p>
          </ScrollReveal>
        </div>

        {/* Khung Tương Tác: Bộ Mô Phỏng Đổi Màu Tường + Danh Mục Màu Sắc */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-12">
          
          {/* CỘT TRÁI (5 Cột): Interactive Room Wall Preview */}
          <div className="lg:col-span-5 bg-slate-950 rounded-3xl p-5 sm:p-6 text-white shadow-xl border border-slate-800 space-y-4 lg:sticky lg:top-24">
            <div className="flex items-center justify-between pb-3 border-b border-slate-800">
              <div className="flex items-center gap-2">
                <Sun className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Mô Phỏng Trực Quan Trên Mảng Tường
                </span>
              </div>
              <span className="text-[10.5px] font-mono text-emerald-400 bg-emerald-950/80 px-2 py-0.5 rounded border border-emerald-500/30">
                Live Preview
              </span>
            </div>

            {/* Khung căn phòng 3D với bức tường đổi màu động */}
            <div className="relative aspect-[4/3] rounded-2xl overflow-hidden shadow-inner border border-white/10 flex flex-col justify-end p-5">
              {/* Lớp màu tường đổi theo activePreviewColor */}
              <div
                className="absolute inset-0 transition-colors duration-700 ease-out"
                style={{ backgroundColor: activePreviewColor.hexCode || "#97A898" }}
              />

              {/* Lớp đổ bóng & ánh sáng đèn trần tạo chiều sâu 3D */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-black/10 to-transparent pointer-events-none" />
              <div className="absolute top-0 left-1/2 -translate-x-1/2 w-48 h-32 bg-white/20 rounded-full blur-2xl pointer-events-none" />

              {/* Chi tiết nội thất tượng trưng tối giản (Sofa, đèn sàn) */}
              <div className="relative z-10 flex items-end justify-between">
                <div className="bg-slate-900/85 backdrop-blur-md p-3.5 rounded-xl border border-white/15 max-w-[260px] shadow-lg space-y-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-3.5 h-3.5 rounded-full border border-white/40 shadow-xs shrink-0"
                      style={{ backgroundColor: activePreviewColor.hexCode }}
                    />
                    <span className="font-bold text-xs text-white truncate">
                      {activePreviewColor.colorName}
                    </span>
                  </div>
                  <div className="text-[11px] font-mono text-amber-300">
                    Mã màu: {activePreviewColor.colorCode}
                  </div>
                  <p className="text-[10px] text-slate-300 line-clamp-1">
                    Hãng: {activePreviewColor.brandName} • {activePreviewColor.productName}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => setZoomColor(activePreviewColor)}
                  className="p-2.5 bg-white/20 hover:bg-white/30 text-white rounded-xl backdrop-blur-md border border-white/20 transition cursor-pointer shadow-md"
                  title="Phóng to mã màu này"
                >
                  <Maximize2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            <p className="text-[11.5px] text-slate-400 leading-relaxed italic">
              * Bấm vào bất kỳ thẻ màu nào ở danh sách bên phải để thử ngay màu sắc đó lên bức tường mẫu.
            </p>

            <div className="pt-2 flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={() => setCatalogModalOpen(true)}
                className="w-full py-2.5 px-4 bg-[#1E3A8A] hover:bg-blue-900 text-white font-bold rounded-xl text-xs transition flex items-center justify-center gap-1.5 shadow-md cursor-pointer"
              >
                <BookOpen className="w-4 h-4" />
                <span>Xem Toàn Bộ Bảng Màu Chính Hãng</span>
              </button>
            </div>
          </div>

          {/* CỘT PHẢI (7 Cột): Bộ lọc thương hiệu & Lưới màu sắc */}
          <div className="lg:col-span-7 space-y-6">
            
            {/* Bộ lọc Brand & Category */}
            <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-200">
              {/* Brand Selector */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
                <span className="text-xs font-bold text-slate-600 mr-1 whitespace-nowrap">Hãng sơn:</span>
                {["ALL", "Dulux", "Jotun", "Kova", "Nippon Paint"].map((b) => (
                  <button
                    key={b}
                    type="button"
                    onClick={() => setSelectedBrand(b)}
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                      selectedBrand === b
                        ? "bg-[#1E3A8A] text-white shadow-xs"
                        : "bg-white hover:bg-slate-200 text-slate-700 border border-slate-200"
                    }`}
                  >
                    {b === "ALL" ? "Tất Cả Hãng" : b}
                  </button>
                ))}
              </div>

              {/* Category Selector */}
              <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none pt-1 border-t border-slate-200/80">
                <span className="text-xs font-bold text-slate-600 mr-1 whitespace-nowrap">Hạng mục:</span>
                {[
                  { id: "ALL", label: "Tất cả" },
                  { id: "interior", label: "Sơn Nội Thất" },
                  { id: "exterior", label: "Sơn Ngoại Thất" },
                ].map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setSelectedCategory(cat.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition whitespace-nowrap cursor-pointer ${
                      selectedCategory === cat.id
                        ? "bg-amber-100 text-amber-900 font-bold border border-amber-300"
                        : "bg-white hover:bg-slate-100 text-slate-600 border border-slate-200"
                    }`}
                  >
                    {cat.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Thanh tiêu đề & số lượng màu */}
            <div className="flex items-center justify-between text-xs text-slate-500 px-1">
              <span>Đang hiển thị <strong>{filteredColors.length}</strong> mã màu thịnh hành</span>
              <span className="text-[11px] text-[#1E3A8A] font-semibold flex items-center gap-1">
                <span className="w-1.5 h-1.5 rounded-full bg-[#1E3A8A] animate-pulse" />
                Cuộn để xem thêm
              </span>
            </div>

            {/* Khung cuộn gọn gàng cho danh sách thẻ màu (Không bị dài trang) */}
            <div className="max-h-[340px] sm:max-h-[370px] overflow-y-auto pr-1.5 overscroll-contain border border-slate-100 rounded-2xl p-1 bg-slate-50/50">
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-3 lg:grid-cols-3 gap-2.5 sm:gap-3">
                {filteredColors.map((item, idx) => {
                  const isActive = activePreviewColor.colorCode === item.colorCode;
                  return (
                    <div
                      key={item.id || idx}
                      onClick={() => setActivePreviewColor(item)}
                      className={`bg-white rounded-2xl border p-2.5 transition-all duration-200 cursor-pointer group flex flex-col justify-between hover:shadow-md relative overflow-hidden ${
                        isActive
                          ? "border-[#1E3A8A] ring-2 ring-[#1E3A8A]/30 shadow-sm"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      {/* Phần ô màu nổi bật */}
                      <div
                        className="w-full aspect-[4/3] rounded-xl border border-black/10 shadow-xs relative overflow-hidden transition-transform group-hover:scale-[1.02] duration-200 flex items-center justify-center"
                        style={{ backgroundColor: item.hexCode }}
                      >
                        {isActive && (
                          <div className="bg-black/50 text-white px-2 py-0.5 rounded-full text-[10px] font-bold backdrop-blur-xs flex items-center gap-1 shadow-xs">
                            <Check className="w-3 h-3 text-emerald-400" />
                            <span>Đang thử</span>
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setZoomColor(item);
                          }}
                          className="absolute top-1.5 right-1.5 w-6 h-6 rounded-lg bg-black/40 hover:bg-black/70 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition shadow-xs cursor-pointer"
                          title="Phóng to xem mã màu"
                        >
                          <Maximize2 className="w-3 h-3" />
                        </button>
                      </div>

                      {/* Thông tin màu */}
                      <div className="pt-2 space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-[10px] font-black uppercase text-[#1E3A8A] bg-blue-50 px-1.5 py-0.2 rounded border border-blue-200 truncate">
                            {item.brandName}
                          </span>
                          {item.tag && (
                            <span className="text-[9.5px] font-medium text-amber-700 bg-amber-50 px-1.5 py-0.2 rounded border border-amber-200/80 truncate">
                              {item.tag}
                            </span>
                          )}
                        </div>

                        <h4 className="font-bold text-slate-900 text-xs truncate leading-snug">
                          {item.colorName}
                        </h4>

                        <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
                          <span className="font-semibold text-slate-800">{item.colorCode}</span>
                          <span className="text-[10px] text-slate-400">{item.hexCode}</span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Banner Cam kết khảo sát & Bảng màu tận nhà */}
            <div className="p-4 bg-gradient-to-r from-blue-50 via-indigo-50 to-amber-50 rounded-2xl border border-blue-200/80 flex items-center gap-3 shadow-2xs">
              <div className="w-8 h-8 rounded-xl bg-[#1E3A8A] text-white flex items-center justify-center shrink-0 shadow-xs">
                <ShieldCheck className="w-4 h-4 text-amber-300" />
              </div>
              <div>
                <h4 className="text-xs sm:text-sm font-black text-slate-900">
                  Tư vấn phối màu &amp; Quạt màu tận nơi 0đ
                </h4>
                <p className="text-[11px] sm:text-xs text-slate-600 mt-0.5">
                  Chuyên viên sẽ mang cây quạt màu chính hãng đến tận công trình, đo độ ẩm tường và tư vấn giải pháp màu sắc miễn phí.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Modal Bảng màu sơn toàn bộ Catalog */}
      {catalogModalOpen && (
        <PaintColorCatalogModal
          isOpen={catalogModalOpen}
          onClose={() => setCatalogModalOpen(false)}
        />
      )}

      {/* Modal Phóng To Chi Tiết Mã Màu */}
      {zoomColor && (
        <ColorDetailZoomModal
          isOpen={Boolean(zoomColor)}
          onClose={() => setZoomColor(null)}
          color={zoomColor}
        />
      )}
    </section>
  );
}
