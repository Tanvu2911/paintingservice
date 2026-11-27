import { useState, useEffect, useMemo } from "react";
import Modal from "./Modal";
import AxiosConfig from "../../util/AxiosConfig";
import { formatMoney } from "../../util/formatters";
import { Paintbrush, Search, Info, Check, RefreshCw, Maximize2 } from "lucide-react";
import ColorDetailZoomModal from "./ColorDetailZoomModal";

export default function PaintColorCatalogModal({
  isOpen,
  onClose,
  onSelectColor = null, // Nếu truyền callback này thì cho phép chọn màu
  selectedColorId = null,
}) {
  const [catalogs, setCatalogs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedBrand, setSelectedBrand] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [zoomColor, setZoomColor] = useState(null);
  const [reseeding, setReseeding] = useState(false);

  const handleReseed = async () => {
    try {
      setReseeding(true);
      await AxiosConfig.post("/paint-catalogs/reseed?force=true");
      await fetchCatalogs();
    } catch (err) {
      console.error("Lỗi khôi phục danh mục sơn:", err);
    } finally {
      setReseeding(false);
    }
  };

  const fetchCatalogs = async () => {
    try {
      setLoading(true);
      const res = await AxiosConfig.get("/paint-catalogs");
      const list = Array.isArray(res.data) ? res.data : [];
      setCatalogs(list);
    } catch (err) {
      console.error("Lỗi tải danh mục sơn:", err);
      setCatalogs([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchCatalogs();
    }
  }, [isOpen]);

  const brands = useMemo(() => {
    const set = new Set();
    catalogs.forEach((c) => {
      if (c.brandName) set.add(c.brandName);
    });
    return ["ALL", ...Array.from(set)];
  }, [catalogs]);

  const filteredCatalogs = useMemo(() => {
    return catalogs.filter((c) => {
      const matchBrand = selectedBrand === "ALL" || c.brandName?.toLowerCase() === selectedBrand.toLowerCase();
      const query = searchQuery.trim().toLowerCase();
      const matchQuery =
        !query ||
        c.productName?.toLowerCase().includes(query) ||
        c.colorName?.toLowerCase().includes(query) ||
        c.colorCode?.toLowerCase().includes(query) ||
        c.brandName?.toLowerCase().includes(query);
      return matchBrand && matchQuery;
    });
  }, [catalogs, selectedBrand, searchQuery]);

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      title="Bảng Màu & Đơn Giá Sơn Tham Khảo"
      size="xl"
    >
      <div className="space-y-4">
        {/* Banner Lưu ý hướng dẫn khách hàng */}
        <div className="p-3.5 bg-blue-50 border border-blue-200 rounded-2xl flex items-start gap-2.5 text-xs text-slate-700 leading-relaxed">
          <Info className="w-4 h-4 text-[#1E3A8A] shrink-0 mt-0.5" />
          <div>
            <strong className="text-[#1E3A8A] font-bold block mb-0.5">
              Ghi chú tư vấn màu sơn chính hãng:
            </strong>
            <span>
              Bảng màu và đơn giá dưới đây được cập nhật từ catalog chính hãng.{" "}
              <strong className="text-slate-900 font-semibold">
                Nhân viên Giám sát sẽ tư vấn trực tiếp và chốt mã màu cùng quý khách khi khảo sát thực tế tại công trình.
              </strong>
            </span>
          </div>
        </div>

        {/* Thanh tìm kiếm & Bộ lọc hãng sơn */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          {/* Brand Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {brands.map((b) => {
              const isSelected = selectedBrand === b;
              return (
                <button
                  key={b}
                  type="button"
                  onClick={() => setSelectedBrand(b)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold transition whitespace-nowrap cursor-pointer ${
                    isSelected
                      ? "bg-[#1E3A8A] text-white shadow-xs"
                      : "bg-slate-100 hover:bg-slate-200 text-slate-700"
                  }`}
                >
                  {b === "ALL" ? "Tất cả các hãng" : b}
                </button>
              );
            })}
          </div>

          {/* Ô tìm kiếm */}
          <div className="relative sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm mã màu, tên màu, sản phẩm..."
              className="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:bg-white focus:border-[#1E3A8A] focus:outline-none transition"
            />
          </div>
        </div>

        {/* Danh sách thẻ sơn */}
        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400 space-y-2">
            <RefreshCw className="w-6 h-6 animate-spin text-[#1E3A8A] mx-auto" />
            <p>Đang tải danh mục sơn và bảng màu tham khảo...</p>
          </div>
        ) : filteredCatalogs.length === 0 ? (
          <div className="p-10 text-center bg-slate-50 rounded-2xl border border-slate-200 text-xs text-slate-500 space-y-3">
            <Paintbrush className="w-8 h-8 text-slate-300 mx-auto" />
            <div>
              <p className="font-semibold text-slate-700">Không tìm thấy mã màu sơn phù hợp</p>
              <p className="text-slate-400 mt-1">
                {catalogs.length === 0
                  ? "Hiện tại danh mục sơn đang trống hoặc đã bị xóa."
                  : "Vui lòng thử tìm kiếm với từ khóa hoặc hãng sơn khác."}
              </p>
            </div>
            {catalogs.length === 0 && (
              <button
                type="button"
                onClick={handleReseed}
                disabled={reseeding}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#1E3A8A] text-white text-xs font-semibold rounded-xl hover:bg-blue-900 transition disabled:opacity-50 cursor-pointer shadow-xs"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${reseeding ? "animate-spin" : ""}`} />
                {reseeding ? "Đang khôi phục..." : "Khôi phục dữ liệu mẫu (12 sản phẩm)"}
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 max-h-[55vh] overflow-y-auto pr-1">
            {filteredCatalogs.map((item) => {
              const isSelected = selectedColorId === item.id;
              return (
                <div
                  key={item.id}
                  onClick={() => onSelectColor?.(item)}
                  className={`bg-white rounded-2xl border p-3.5 flex flex-col justify-between space-y-3 transition group relative ${
                    onSelectColor ? "cursor-pointer hover:border-[#1E3A8A] hover:shadow-sm" : ""
                  } ${
                    isSelected
                      ? "border-[#1E3A8A] ring-2 ring-[#1E3A8A]/20 bg-blue-50/20"
                      : "border-slate-200/90"
                  }`}
                >
                  <div className="space-y-2.5">
                    {/* Hãng & Badge đơn vị */}
                    <div className="flex items-center justify-between gap-1.5 pb-2 border-b border-slate-100">
                      <span className="text-[11px] font-black uppercase tracking-wider text-[#1E3A8A] bg-blue-50 px-2 py-0.5 rounded-md border border-blue-200">
                        {item.brandName}
                      </span>
                      <span className="text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                        {item.unit}
                      </span>
                    </div>

                    {/* Tên sản phẩm */}
                    <h5 className="font-bold text-slate-900 text-xs line-clamp-2 leading-snug">
                      {item.productName}
                    </h5>

                    {/* Ô màu & Tên mã màu (Bấm để phóng to) */}
                    <div
                      onClick={(e) => {
                        e.stopPropagation();
                        setZoomColor(item);
                      }}
                      className="flex items-center gap-2.5 p-2 rounded-xl bg-slate-50 hover:bg-blue-50/70 border border-slate-100 hover:border-blue-200 transition cursor-pointer group/color relative"
                      title="Bấm để phóng to mã màu"
                    >
                      <div
                        className="w-9 h-9 rounded-lg border border-slate-300 shadow-2xs shrink-0 flex items-center justify-center relative overflow-hidden"
                        style={{ backgroundColor: item.hexCode }}
                      >
                        {isSelected && <Check className="w-4 h-4 text-slate-800 drop-shadow-sm" />}
                        <div className="absolute inset-0 bg-black/25 opacity-0 group-hover/color:opacity-100 flex items-center justify-center transition">
                          <Maximize2 className="w-3.5 h-3.5 text-white drop-shadow-xs" />
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono font-bold text-slate-900 text-xs block truncate group-hover/color:text-blue-700">
                            {item.colorCode}
                          </span>
                          <span className="text-[10px] text-blue-600 font-semibold opacity-0 group-hover/color:opacity-100 transition flex items-center gap-0.5 shrink-0">
                            <Maximize2 className="w-2.5 h-2.5" />
                            <span>Phóng to</span>
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-600 block truncate">
                          {item.colorName}
                        </span>
                      </div>
                    </div>

                    {/* Định mức phủ */}
                    {item.coveragePerUnit && (
                      <p className="text-[10.5px] text-slate-500">
                        Định mức: ~<strong className="text-slate-700">{item.coveragePerUnit} m²</strong>/{item.unit}
                      </p>
                    )}
                  </div>

                  {/* Giá & Nút chọn (nếu có) */}
                  <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                    <div>
                      <span className="text-[10px] text-slate-400 block">Đơn giá tham khảo</span>
                      <span className="text-xs font-black font-mono text-[#D97706] block">
                        {formatMoney(item.unitPrice)}
                      </span>
                    </div>
                    {onSelectColor && (
                      <button
                        type="button"
                        className={`px-3 py-1 text-xs font-bold rounded-lg transition ${
                          isSelected
                            ? "bg-[#1E3A8A] text-white"
                            : "bg-slate-100 group-hover:bg-[#1E3A8A] group-hover:text-white text-slate-700"
                        }`}
                      >
                        {isSelected ? "Đã chọn" : "Chọn màu"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Footer */}
        <div className="pt-3 border-t border-slate-200 flex items-center justify-between">
          <span className="text-xs text-slate-500 font-medium">
            Hiển thị {filteredCatalogs.length} / {catalogs.length} sản phẩm sơn (Bấm vào mã màu để phóng to)
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>

      {/* Modal phóng to mã màu */}
      <ColorDetailZoomModal
        isOpen={Boolean(zoomColor)}
        color={zoomColor}
        onClose={() => setZoomColor(null)}
        onSelect={onSelectColor}
      />
    </Modal>
  );
}
