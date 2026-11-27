import { useState } from "react";
import { useNavigate, useLocation, Link } from "react-router-dom";
import {
  Paintbrush,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Sparkles,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import AxiosConfig from "../util/AxiosConfig";
import { API_ENDPOINTS } from "../util/ApiEndpoints";
import { getRedirectPath } from "../util/roleUtils";
import AuthNavbar from "../components/layout/AuthNavbar";

export default function Login({ onLogin, showToast }) {
  const [loginInput, setLoginInput] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [showDemoAccounts, setShowDemoAccounts] = useState(false);

  const navigate = useNavigate();
  const location = useLocation();

  const handleLogin = async (e) => {
    e.preventDefault();
    if (!loginInput.trim() || !password.trim()) {
      showToast?.("Vui lòng điền đầy đủ email và mật khẩu!", "warning");
      return;
    }

    if (!loginInput.includes("@")) {
      showToast?.("Vui lòng nhập đúng định dạng Email (ví dụ: admin@gmail.com)!", "warning");
      return;
    }

    try {
      setLoading(true);
      const response = await AxiosConfig.post(API_ENDPOINTS.login, {
        email: loginInput.trim(),
        password: password.trim(),
      });

      const resData = response.data?.data || response.data;
      const token = resData.token || resData.accessToken;
      if (token) localStorage.setItem("token", token);

      onLogin(resData);
      showToast?.(
        `Đăng nhập thành công! Chào mừng ${resData.fullName || resData.username || resData.email}`,
        "success"
      );

      const targetPath = location.state?.redirectTo || getRedirectPath(resData);
      navigate(targetPath, {
        state: {
          serviceId: location.state?.serviceId,
          serviceName: location.state?.serviceName,
        },
        replace: true,
      });
    } catch (error) {
      console.error("Lỗi đăng nhập:", error);
      const data = error.response?.data;
      const msg =
        data?.message ||
        (Array.isArray(data?.messages) ? data.messages.join(", ") : null) ||
        data?.error ||
        (typeof data === "string" ? data : null) ||
        "Đăng nhập thất bại! Vui lòng kiểm tra lại email hoặc mật khẩu.";
      showToast?.(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  const handleQuickFill = (email, pass) => {
    setLoginInput(email);
    setPassword(pass);
    showToast?.(`Đã điền tài khoản: ${email}`, "info");
  };

  const demoAccounts = [
    { role: "Quản trị viên (Admin)", email: "admin@gmail.com", pass: "123456", badge: "bg-purple-100 text-purple-700 border-purple-200" },
    { role: "Giám sát viên (Surveyor)", email: "suvey@gmail.com", pass: "123456", badge: "bg-blue-100 text-blue-700 border-blue-200" },
    { role: "Đội thợ Kỹ thuật (Technician)", email: "staff@gmail.com", pass: "123456", badge: "bg-amber-100 text-amber-800 border-amber-200" },
    { role: "Khách hàng (Customer)", email: "testcancel@example.com", pass: "123456", badge: "bg-emerald-100 text-emerald-700 border-emerald-200" },
  ];

  return (
    <div className="min-h-screen bg-[#F7F9FB] flex flex-col justify-between selection:bg-[#1E3A8A] selection:text-white">
      {/* 1. Header chuẩn như trang Home */}
      <AuthNavbar current="login" />

      {/* 2. Thân chính: Ô nhập ở chính giữa màn hình */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12 relative overflow-hidden">
        {/* Điểm nhấn nền Ambient Glow với 2 màu chủ đạo */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[34rem] h-[34rem] bg-[#1E3A8A]/5 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute bottom-10 right-1/4 w-[22rem] h-[22rem] bg-amber-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

        {/* Card Đăng nhập ở giữa */}
        <div className="w-full max-w-md bg-white rounded-3xl shadow-xl shadow-slate-200/70 border border-slate-200/80 overflow-hidden relative transition-all duration-300">
          {/* Thanh viền gradient 2 màu chủ đạo: Xanh Navy (#1E3A8A) & Vàng Cam (#F59E0B) */}
          <div className="h-1.5 w-full bg-gradient-to-r from-[#1E3A8A] via-blue-700 to-[#F59E0B]" />

          <div className="p-6 sm:p-8 space-y-6">
            {/* Header của Form */}
            <div className="text-center space-y-2">
              <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-blue-50 border border-blue-100/80 shadow-2xs text-[#1E3A8A] mb-1">
                <Paintbrush className="w-6 h-6 text-amber-500" />
              </div>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Đăng nhập tài khoản
              </h2>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Nhập email và mật khẩu để truy cập hệ thống <span className="font-semibold text-[#1E3A8A]">PAINTING247</span>
              </p>
            </div>

            {/* Form đăng nhập */}
            <form onSubmit={handleLogin} className="space-y-4">
              {/* Email Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Email đăng nhập
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4 text-[#1E3A8A]" />
                  </div>
                  <input
                    type="email"
                    value={loginInput}
                    onChange={(e) => setLoginInput(e.target.value)}
                    placeholder="name@example.com"
                    disabled={loading}
                    autoComplete="email"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A] transition-all disabled:bg-slate-50 font-medium"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                    Mật khẩu
                  </label>
                </div>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4 text-[#1E3A8A]" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    disabled={loading}
                    autoComplete="current-password"
                    className="w-full pl-10 pr-11 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A] transition-all disabled:bg-slate-50 font-medium"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 pr-3.5 flex items-center text-slate-400 hover:text-slate-700 transition cursor-pointer"
                    title={showPassword ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {/* Nút Đăng nhập */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 px-4 rounded-xl text-xs font-bold text-white bg-[#1E3A8A] hover:bg-[#1e40af] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-[#1E3A8A]/25 hover:shadow-lg hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Đang đăng nhập...</span>
                  </>
                ) : (
                  <>
                    <span>Đăng nhập hệ thống</span>
                    <ArrowRight className="w-4 h-4 text-amber-400" />
                  </>
                )}
              </button>
            </form>

            {/* Chuyển sang Đăng ký */}
            <div className="text-center pt-2">
              <p className="text-xs text-slate-500">
                Chưa có tài khoản?{" "}
                <Link
                  to="/register"
                  className="font-bold text-[#1E3A8A] hover:text-[#1e40af] hover:underline transition"
                >
                  Đăng ký tài khoản mới
                </Link>
              </p>
            </div>

            {/* Mục tài khoản mẫu (Demo) phục vụ báo cáo / kiểm thử */}
            <div className="pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setShowDemoAccounts(!showDemoAccounts)}
                className="w-full flex items-center justify-between text-[11px] font-bold text-slate-600 hover:text-[#1E3A8A] py-1 transition cursor-pointer group"
              >
                <span className="flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5 text-amber-500 group-hover:scale-110 transition-transform" />
                  Tài khoản mẫu trải nghiệm (Demo)
                </span>
                <span className="text-[10px] text-slate-400 font-semibold">
                  {showDemoAccounts ? "Thu gọn ▲" : "Xem nhanh ▼"}
                </span>
              </button>

              {showDemoAccounts && (
                <div className="mt-3 grid grid-cols-1 sm:grid-cols-2 gap-2 animate-in fade-in duration-200">
                  {demoAccounts.map((acc, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleQuickFill(acc.email, acc.pass)}
                      className="p-2.5 text-left rounded-xl border border-slate-200/90 hover:border-[#1E3A8A] bg-slate-50/70 hover:bg-white transition-all cursor-pointer group shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-1 mb-1">
                        <span className={`text-[9.5px] font-bold px-1.5 py-0.5 rounded-md border ${acc.badge}`}>
                          {acc.role.split("(")[0].trim()}
                        </span>
                        <span className="text-[9px] text-amber-700 font-mono font-bold group-hover:text-amber-800">
                          Điền ⚡
                        </span>
                      </div>
                      <p className="text-[11px] font-mono text-slate-700 truncate font-semibold">
                        {acc.email}
                      </p>
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Cam kết thương hiệu nhỏ gọn */}
            <div className="pt-2 flex items-center justify-center gap-4 text-[11px] text-slate-400">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Bảo mật dữ liệu
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                Đúng quy trình 24h
              </span>
            </div>
          </div>
        </div>
      </main>

      {/* 3. Footer đơn giản, tinh gọn */}
      <footer className="py-4 text-center text-xs text-slate-400 border-t border-slate-200/60 bg-white/60 backdrop-blur-xs">
        <div className="max-w-7xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <p>© 2026 PAINTING247. Dịch vụ sơn nhà chuyên nghiệp.</p>
          <div className="flex items-center gap-4 text-[11px] text-slate-500">
            <Link to="/home" className="hover:text-[#1E3A8A] transition">Trang chủ</Link>
            <a href="/home#commitments" className="hover:text-[#1E3A8A] transition">Cam kết chất lượng</a>
            <a href="/home#testimonials" className="hover:text-[#1E3A8A] transition">Đánh giá</a>
          </div>
        </div>
      </footer>
    </div>
  );
}
