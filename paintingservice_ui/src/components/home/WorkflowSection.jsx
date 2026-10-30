import { Search, FileText, Hammer, Award, Clock, ArrowRight } from "lucide-react";
import ScrollReveal from "../common/ScrollReveal";

const WORKFLOW_STEPS = [
  {
    step: "01",
    title: "Khảo Sát & Báo Giá 0đ",
    desc: "Đo đạc diện tích thực tế, tư vấn giải pháp màu sơn và dự toán chi phí tối ưu.",
    Icon: Search,
    highlight: "Miễn phí 100%",
    iconBg: "bg-sky-500/20 text-sky-400 border border-sky-500/30",
    stepNumColor: "text-slate-800 group-hover:text-slate-700 transition-colors",
    badgeBg: "bg-sky-500/15 text-sky-300 border-sky-500/30",
    borderHover: "hover:border-sky-400/60 hover:shadow-2xl hover:shadow-sky-500/20",
  },
  {
    step: "02",
    title: "Hợp Đồng & Đặt Cọc",
    desc: "Ký hợp đồng số rõ ràng từng mét vuông, đặt cọc 30% trực tuyến an toàn.",
    Icon: FileText,
    highlight: "Trực tuyến 100%",
    iconBg: "bg-amber-500/20 text-amber-400 border border-amber-500/30",
    stepNumColor: "text-slate-800 group-hover:text-slate-700 transition-colors",
    badgeBg: "bg-amber-500/15 text-amber-300 border-amber-500/30",
    borderHover: "hover:border-amber-400/60 hover:shadow-2xl hover:shadow-amber-500/20",
  },
  {
    step: "03",
    title: "Thi Công Chuẩn",
    desc: "Che chắn nội thất cẩn thận, sơn phủ 2 lớp và báo cáo tiến độ mỗi ngày.",
    Icon: Hammer,
    highlight: "Che chắn 100%",
    iconBg: "bg-emerald-500/20 text-emerald-400 border border-emerald-500/30",
    stepNumColor: "text-slate-800 group-hover:text-slate-700 transition-colors",
    badgeBg: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    borderHover: "hover:border-emerald-400/60 hover:shadow-2xl hover:shadow-emerald-500/20",
  },
  {
    step: "04",
    title: "Nghiệm Thu & Bảo Hành",
    desc: "Hài lòng chất lượng mới tất toán, kích hoạt bảo hành điện tử chính hãng 5 năm.",
    Icon: Award,
    highlight: "Bảo hành 5 năm",
    iconBg: "bg-indigo-500/20 text-indigo-400 border border-indigo-500/30",
    stepNumColor: "text-slate-800 group-hover:text-slate-700 transition-colors",
    badgeBg: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    borderHover: "hover:border-indigo-400/60 hover:shadow-2xl hover:shadow-indigo-500/20",
  },
];

export default function WorkflowSection({ onBookingCTA }) {
  return (
    <section id="workflow" className="relative overflow-hidden bg-slate-950 text-white py-20 px-4 sm:px-6 lg:px-8 border-y border-slate-800/80">
      {/* Ambient background decoration */}
      <div className="absolute top-10 left-1/2 -translate-x-1/2 w-full max-w-6xl h-96 bg-gradient-to-r from-blue-600/15 via-indigo-600/15 to-emerald-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute inset-0 bg-[radial-gradient(#334155_1px,transparent_1px)] [background-size:28px_28px] opacity-35 pointer-events-none" />

      <div className="relative max-w-6xl mx-auto">
        <ScrollReveal animation="fade-up" className="text-center max-w-2xl mx-auto mb-14">
          <span className="text-xs font-bold uppercase tracking-wider text-blue-400 bg-blue-500/10 px-3.5 py-1 rounded-full border border-blue-500/30">
            Quy Trình
          </span>
          <h3 className="text-2xl sm:text-3xl font-black tracking-tight mt-3 text-white">
            4 Bước Thi Công Chuẩn
          </h3>
          <p className="text-xs sm:text-sm text-slate-400 mt-2">
            Minh bạch, rõ ràng và an tâm tuyệt đối từ khảo sát đến bàn giao bảo hành.
          </p>
        </ScrollReveal>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {WORKFLOW_STEPS.map((step, index) => {
            const StepIcon = step.Icon;
            return (
              <ScrollReveal
                key={step.step}
                animation="fade-up"
                className="h-full"
              >
                <div
                  className="h-full bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 relative transition-colors duration-200 group hover:border-slate-700 cursor-default"
                >
                  <div className={`w-11 h-11 rounded-xl flex items-center justify-center mb-4 shadow-2xs ${step.iconBg}`}>
                    <StepIcon className="w-5 h-5" />
                  </div>
                  <span className={`absolute top-5 right-5 text-3xl sm:text-4xl font-black select-none pointer-events-none ${step.stepNumColor}`}>
                    {step.step}
                  </span>
                  <span className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold border mb-2 ${step.badgeBg}`}>
                    {step.highlight}
                  </span>
                  <h4 className="font-bold text-white text-sm sm:text-base mb-1.5">{step.title}</h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-normal">{step.desc}</p>
                </div>
              </ScrollReveal>
            );
          })}
        </div>

        {/* Banner lưu ý */}
        <ScrollReveal animation="fade-up">
          <div className="mt-10 bg-slate-900 border border-slate-800 rounded-2xl p-5 sm:p-6 flex items-center gap-3.5 shadow-md">
            <div className="w-10 h-10 rounded-xl bg-blue-500/20 border border-blue-500/30 text-blue-400 flex items-center justify-center shrink-0">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h5 className="font-bold text-white text-sm">
                Thanh toán an toàn qua cổng VNPay:
              </h5>
              <p className="text-xs text-slate-400 mt-0.5 font-normal">
                Đặt cọc 30% và tất toán 70% trực tuyến minh bạch, kích hoạt bảo hành điện tử tức thì.
              </p>
            </div>
          </div>
        </ScrollReveal>
      </div>
    </section>
  );
}
