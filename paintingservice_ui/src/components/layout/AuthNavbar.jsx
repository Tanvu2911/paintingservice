import { useNavigate, Link } from "react-router-dom";
import { Paintbrush, UserPlus, LogIn, Home } from "lucide-react";

export default function AuthNavbar({ current = "login" }) {
  const navigate = useNavigate();

  return (
    <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-50 px-4 sm:px-6 lg:px-8 py-3.5 shadow-xs">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        {/* Logo chuẩn nhận diện thương hiệu */}
        <div
          onClick={() => navigate("/home")}
          className="flex items-center gap-3 cursor-pointer group hover:scale-102 transition-transform"
        >
          <div className="w-10 h-10 bg-[#1E3A8A] text-white rounded-xl flex items-center justify-center shadow-xs group-hover:bg-[#1e40af] transition-colors">
            <Paintbrush className="w-5 h-5 text-amber-400" />
          </div>
          <div>
            <h1 className="text-lg font-black tracking-tight text-slate-900 leading-none">
              PAINTING<span className="text-[#1E3A8A]">247</span>
            </h1>
            <p className="text-[10px] text-slate-400 font-semibold uppercase tracking-wider mt-0.5">
              Dịch vụ sơn nhà chuyên nghiệp
            </p>
          </div>
        </div>

        {/* Menu điều hướng giữa (Desktop) */}
        <nav className="hidden md:flex items-center gap-7 text-xs font-bold text-slate-600 uppercase tracking-wider">
          <Link to="/home" className="hover:text-[#1E3A8A] transition flex items-center gap-1.5">
            <Home className="w-3.5 h-3.5 text-slate-400" />
            <span>Trang chủ</span>
          </Link>
          <a href="/home#services" className="hover:text-[#1E3A8A] transition">
            Dịch vụ
          </a>
          <a href="/home#paint-colors" className="hover:text-[#1E3A8A] transition text-[#1E3A8A]">
            Bảng màu
          </a>
          <a href="/home#workflow" className="hover:text-[#1E3A8A] transition">
            Quy trình 24h
          </a>
          <a href="/home#commitments" className="hover:text-[#1E3A8A] transition">
            Cam kết
          </a>
        </nav>

        {/* Action Button chuyển đổi Đăng nhập / Đăng ký */}
        <div className="flex items-center gap-3">
          {current === "login" ? (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-xs text-slate-500 font-medium">Chưa có tài khoản?</span>
              <Link
                to="/register"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-[#1E3A8A] bg-blue-50/80 hover:bg-[#1E3A8A] hover:text-white border border-blue-200/80 rounded-xl transition-all duration-200 cursor-pointer shadow-2xs hover:shadow-sm"
              >
                <UserPlus className="w-3.5 h-3.5 text-amber-500" />
                <span>Đăng ký ngay</span>
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <span className="hidden sm:inline text-xs text-slate-500 font-medium">Đã có tài khoản?</span>
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#1E3A8A] hover:bg-[#1e40af] rounded-xl transition-all duration-200 cursor-pointer shadow-sm hover:shadow-md"
              >
                <LogIn className="w-3.5 h-3.5 text-amber-400" />
                <span>Đăng nhập</span>
              </Link>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

