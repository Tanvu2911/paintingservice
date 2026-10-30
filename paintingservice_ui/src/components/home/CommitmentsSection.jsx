import { ShieldCheck, Sparkles, Award, Phone, CheckCircle2 } from "lucide-react";
import ScrollReveal from "../common/ScrollReveal";

export default function CommitmentsSection() {
  return (
    <section id="commitments" className="relative overflow-hidden bg-gradient-to-br from-[#0B132B] via-[#0f172a] to-[#0A1024] text-white py-24 px-4 sm:px-6 lg:px-8 border-y border-slate-800">
      {/* Ambient background glows */}
      <div className="absolute top-1/4 -right-20 w-[30rem] h-[30rem] bg-blue-500/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-10 -left-20 w-[30rem] h-[30rem] bg-amber-500/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:28px_28px] opacity-30 pointer-events-none" />

      <div className="relative max-w-6xl mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-12 items-center">
          <ScrollReveal animation="fade-right" className="space-y-5">
            <span className="text-xs font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-3.5 py-1 rounded-full border border-amber-500/30">
              Cam Kết
            </span>
            <h3 className="text-2xl sm:text-3xl font-black text-white tracking-tight leading-snug">
              Cam Kết Vàng Cho Mọi Tổ Ấm
            </h3>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed font-normal">
              Giám sát chặt chẽ, vật tư chính hãng loại 1 và đội thợ chuyên nghiệp bảo đảm công trình hoàn mỹ.
            </p>

            <div className="space-y-3">
              <ScrollReveal animation="fade-up">
                <div className="group flex items-start gap-3.5 bg-[#1E3A8A]/20 p-4 rounded-xl border border-blue-900/40 hover:border-blue-500/50 transition-colors duration-200 cursor-default">
                  <div className="w-9 h-9 rounded-lg bg-blue-500/20 text-blue-400 border border-blue-500/30 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-xs sm:text-sm">
                      100% Sơn chính hãng niêm phong
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed font-normal">
                      Mở thùng trực tiếp trước mặt gia chủ, nguyên tem chống hàng giả điện tử.
                    </p>
                  </div>
                </div>
              </ScrollReveal>

              <ScrollReveal animation="fade-up">
                <div className="group flex items-start gap-3.5 bg-[#1E3A8A]/20 p-4 rounded-xl border border-blue-900/40 hover:border-sky-500/50 transition-colors duration-200 cursor-default">
                  <div className="w-9 h-9 rounded-lg bg-sky-500/20 text-sky-400 border border-sky-500/30 flex items-center justify-center shrink-0">
                    <Sparkles className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-xs sm:text-sm">
                      Che chắn đồ đạc &amp; Vệ sinh sạch sẽ
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed font-normal">
                      Bọc phủ nilon sàn gỗ, đồ nội thất và vệ sinh sạch sẽ trước khi bàn giao.
                    </p>
                  </div>
                </div>
              </ScrollReveal>

              <ScrollReveal animation="fade-up">
                <div className="group flex items-start gap-3.5 bg-[#1E3A8A]/20 p-4 rounded-xl border border-blue-900/40 hover:border-amber-500/50 transition-colors duration-200 cursor-default">
                  <div className="w-9 h-9 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
                    <Award className="w-4 h-4" />
                  </div>
                  <div>
                    <h4 className="font-bold text-white text-xs sm:text-sm">
                      Bảo hành điện tử dài hạn 5 năm
                    </h4>
                    <p className="text-xs text-slate-400 mt-0.5 leading-relaxed font-normal">
                      Bảo hành bong tróc theo hợp đồng số, kỹ thuật viên hỗ trợ nhanh chóng.
                    </p>
                  </div>
                </div>
              </ScrollReveal>
            </div>
          </ScrollReveal>

          <ScrollReveal animation="fade-left">
            <div className="bg-slate-900 rounded-2xl p-6 sm:p-7 text-white border border-slate-800 relative shadow-xl space-y-4">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-amber-400 bg-amber-500/10 px-3 py-1 rounded-full border border-amber-500/30">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Hỗ trợ kỹ thuật 24/7</span>
              </div>
              <h4 className="text-xl sm:text-2xl font-black leading-snug text-white">
                Cần Khảo Sát &amp; Lập Dự Toán Công Trình?
              </h4>
              <p className="text-xs text-slate-400 leading-relaxed font-normal">
                Kỹ thuật viên tư vấn trực tiếp và đo đạc thực tế miễn phí tại Hà Nội trong 60 phút.
              </p>

              <div className="bg-slate-950/70 p-4 rounded-xl border border-slate-800 space-y-2.5">
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800 font-medium">
                  <span className="text-slate-400">Khảo sát &amp; Đo đạc:</span>
                  <span className="font-bold text-emerald-400">Miễn phí 100%</span>
                </div>
                <div className="flex items-center justify-between text-xs pb-2 border-b border-slate-800 font-medium">
                  <span className="text-slate-400">Hợp đồng điện tử:</span>
                  <span className="font-bold text-sky-400">Minh bạch từng m²</span>
                </div>
                <div className="flex items-center justify-between text-xs font-medium">
                  <span className="text-slate-400">Thời gian có mặt:</span>
                  <span className="font-bold text-amber-400">Sau 30 - 60 phút</span>
                </div>
              </div>

              <a
                href="tel:19008888"
                className="w-full py-3 bg-white/10 hover:bg-white/15 text-white font-bold text-xs rounded-xl border border-white/20 transition-colors flex items-center justify-center gap-2 cursor-pointer"
              >
                <Phone className="w-4 h-4 text-amber-400" />
                <span>Hotline Tư Vấn: 1900 8888</span>
              </a>
            </div>
          </ScrollReveal>
        </div>
      </div>
    </section>
  );
}
