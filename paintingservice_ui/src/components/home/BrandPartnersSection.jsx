import { ShieldCheck } from "lucide-react";
import ScrollReveal from "../common/ScrollReveal";

const BRAND_PARTNERS = [
  { name: "Dulux", desc: "Sơn nội & ngoại thất cao cấp", color: "from-blue-600 to-blue-400" },
  { name: "Jotun", desc: "Bảo vệ tối ưu chống bám bẩn", color: "from-[#1E3A8A] to-blue-500" },
  { name: "Kova", desc: "Chuyên gia chống thấm nhiệt đới", color: "from-amber-500 to-amber-300" },
  { name: "Nippon Paint", desc: "Thân thiện môi trường", color: "from-blue-500 to-sky-300" },
  { name: "Mykolor", desc: "Màu sắc rực rỡ nghệ thuật", color: "from-[#F59E0B] to-amber-400" },
];

export default function BrandPartnersSection() {
  return (
    <section id="partners" className="relative overflow-hidden bg-slate-950 text-white py-20 px-4 sm:px-6 lg:px-8 border-t border-slate-800 text-center">
      <div className="max-w-6xl mx-auto">
        <ScrollReveal animation="fade-up">
          <div className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full text-xs font-bold text-blue-200 bg-[#1E3A8A]/50 border border-blue-400/40 shadow-xs mb-3">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Đối Tác Phân Phối Sơn Chính Hãng 100%</span>
          </div>
          <h4 className="text-xl sm:text-2xl font-black text-white tracking-tight">
            Hợp Tác Chiến Lược Với Các Thương Hiệu Sơn Hàng Đầu
          </h4>
        </ScrollReveal>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-5 mt-10 items-center">
          {BRAND_PARTNERS.map((brand, idx) => (
            <ScrollReveal
              key={idx}
              animation="zoom-in"
              delay={idx * 100}
              className="h-full"
            >
              <div
                className="h-full p-6 rounded-3xl bg-[#1E3A8A]/15 backdrop-blur-xs border border-blue-900/40 hover:border-blue-400/50 hover:bg-[#1E3A8A]/30 hover:shadow-2xl transition-all duration-300 text-center group hover:-translate-y-1.5 hover:scale-105 cursor-pointer"
              >
                <div className="h-10 flex items-center justify-center mb-2">
                  <span className={`text-xl font-black tracking-tight bg-gradient-to-r ${brand.color} bg-clip-text text-transparent group-hover:scale-110 transition-transform duration-300`}>
                    {brand.name}
                  </span>
                </div>
                <span className="text-[11px] text-slate-400 font-medium block leading-tight">
                  {brand.desc}
                </span>
              </div>
            </ScrollReveal>
          ))}
        </div>
      </div>
    </section>
  );
}
