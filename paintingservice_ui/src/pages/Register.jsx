import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Paintbrush,
  User,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  ShieldCheck,
  CheckCircle2,
} from "lucide-react";
import AxiosConfig from "../util/AxiosConfig";
import { API_ENDPOINTS } from "../util/ApiEndpoints";
import AuthNavbar from "../components/layout/AuthNavbar";

export default function Register({ showToast }) {
  const navigate = useNavigate();
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleRegister = async (e) => {
    e.preventDefault();

    if (!username.trim() || !email.trim() || !password.trim()) {
      showToast?.("Vui lòng điền đầy đủ họ và tên, email và mật khẩu!", "warning");
      return;
    }

    if (password.length < 6) {
      showToast?.("Mật khẩu phải có độ dài tối thiểu từ 6 ký tự!", "warning");
      return;
    }

    if (password !== confirmPassword) {
      showToast?.("Mật khẩu xác nhận không khớp!", "warning");
      return;
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      showToast?.("Địa chỉ email không đúng định dạng!", "warning");
      return;
    }

    try {
      setLoading(true);
      await AxiosConfig.post(API_ENDPOINTS.register, {
        username: username.trim(),
        email: email.trim(),
        password: password.trim(),
      });

      showToast?.(
        "Đăng ký tài khoản thành công! Vui lòng đăng nhập để tiếp tục.",
        "success"
      );
      navigate("/login");
    } catch (error) {
      console.error("Lỗi đăng ký:", error);
      const msg =
        error.response?.data?.message ||
        error.response?.data ||
        "Đăng ký thất bại! Email có thể đã được sử dụng.";
      showToast?.(msg, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F7F9FB] flex flex-col justify-between selection:bg-[#1E3A8A] selection:text-white">
      {/* 1. Header chuẩn như trang Home */}
      <AuthNavbar current="register" />

      {/* 2. Thân chính: Ô nhập ở chính giữa màn hình */}
      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:py-12 relative overflow-hidden">
        {/* Điểm nhấn nền Ambient Glow với 2 màu chủ đạo */}
        <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[34rem] h-[34rem] bg-[#1E3A8A]/5 rounded-full blur-3xl pointer-events-none -z-10" />
        <div className="absolute bottom-10 right-1/4 w-[22rem] h-[22rem] bg-amber-500/10 rounded-full blur-3xl pointer-events-none -z-10" />

        {/* Card Đăng ký ở giữa */}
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
                Đăng ký tài khoản
              </h2>
              <p className="text-xs text-slate-500 max-w-xs mx-auto">
                Tạo tài khoản khách hàng để đặt lịch khảo sát và theo dõi công trình tại <span className="font-semibold text-[#1E3A8A]">PAINTING247</span>
              </p>
            </div>

            {/* Form đăng ký */}
            <form onSubmit={handleRegister} className="space-y-4">
              {/* Họ và tên / Tên người dùng */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Họ và tên
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <User className="w-4 h-4 text-[#1E3A8A]" />
                  </div>
                  <input
                    type="text"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Nguyễn Văn A"
                    disabled={loading}
                    autoComplete="name"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A] transition-all disabled:bg-slate-50 font-medium"
                  />
                </div>
              </div>

              {/* Email Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Email
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Mail className="w-4 h-4 text-[#1E3A8A]" />
                  </div>
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="name@example.com"
                    disabled={loading}
                    autoComplete="email"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A] transition-all disabled:bg-slate-50 font-medium"
                  />
                </div>
              </div>

              {/* Password Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Mật khẩu
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4 text-[#1E3A8A]" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Tối thiểu 6 ký tự"
                    disabled={loading}
                    autoComplete="new-password"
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

              {/* Confirm Password Input */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Xác nhận mật khẩu
                </label>
                <div className="relative">
                  <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                    <Lock className="w-4 h-4 text-[#1E3A8A]" />
                  </div>
                  <input
                    type={showPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Nhập lại mật khẩu phía trên"
                    disabled={loading}
                    autoComplete="new-password"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl border border-slate-200 text-xs text-slate-900 placeholder:text-slate-400 outline-none focus:ring-2 focus:ring-[#1E3A8A]/20 focus:border-[#1E3A8A] transition-all disabled:bg-slate-50 font-medium"
                  />
                </div>
              </div>

              {/* Nút Đăng ký */}
              <button
                type="submit"
                disabled={loading}
                className="w-full mt-2 py-3 px-4 rounded-xl text-xs font-bold text-white bg-[#1E3A8A] hover:bg-[#1e40af] transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-[#1E3A8A]/25 hover:shadow-lg hover:scale-[1.01] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Đang tạo tài khoản...</span>
                  </>
                ) : (
                  <>
                    <span>Đăng ký tài khoản</span>
                    <ArrowRight className="w-4 h-4 text-amber-400" />
                  </>
                )}
              </button>
            </form>

            {/* Chuyển sang Đăng nhập */}
            <div className="text-center pt-2">
              <p className="text-xs text-slate-500">
                Đã có tài khoản?{" "}
                <Link
                  to="/login"
                  className="font-bold text-[#1E3A8A] hover:text-[#1e40af] hover:underline transition"
                >
                  Đăng nhập ngay
                </Link>
              </p>
            </div>

            {/* Cam kết thương hiệu nhỏ gọn */}
            <div className="pt-2 flex items-center justify-center gap-4 text-[11px] text-slate-400 border-t border-slate-100">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Miễn phí khảo sát
              </span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                Bảo hành 5 năm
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
