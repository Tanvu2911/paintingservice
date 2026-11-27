import React, { useEffect } from "react";
import { X, ExternalLink } from "lucide-react";

export default function ImageLightboxModal({
  imageUrl,
  image,
  imageSrc,
  src,
  isOpen = true,
  onClose,
}) {
  const currentImage = imageUrl || image || imageSrc || src;

  // Hỗ trợ bấm phím Escape để đóng modal
  useEffect(() => {
    if (!currentImage || !isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === "Escape") {
        onClose?.();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [currentImage, isOpen, onClose]);

  if (!isOpen || !currentImage) return null;

  return (
    <div
      className="fixed inset-0 z-[100] bg-black/85 backdrop-blur-md flex items-center justify-center p-3 sm:p-6 animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative max-w-5xl max-h-[92vh] bg-slate-950/90 border border-slate-700 rounded-3xl overflow-hidden shadow-2xl p-2 sm:p-3 flex flex-col items-center justify-center"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Nút hành động góc trên phải */}
        <div className="absolute top-4 right-4 z-20 flex items-center gap-2">
          {typeof currentImage === "string" && currentImage.startsWith("http") && (
            <a
              href={currentImage}
              target="_blank"
              rel="noreferrer"
              className="w-9 h-9 rounded-full bg-slate-800/80 hover:bg-slate-700 text-white flex items-center justify-center transition cursor-pointer shadow-lg backdrop-blur-xs"
              title="Mở ảnh trong tab mới"
            >
              <ExternalLink className="w-4 h-4 text-white" />
            </a>
          )}
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#1E3A8A] hover:bg-blue-900 text-white flex items-center justify-center transition cursor-pointer shadow-lg"
            title="Đóng (Esc)"
          >
            <X className="w-5 h-5 text-white" />
          </button>
        </div>

        <img
          src={currentImage}
          alt="Phóng to ảnh"
          className="w-full h-auto max-h-[85vh] object-contain rounded-2xl select-none"
          onError={(e) => {
            e.target.onerror = null;
            e.target.src = "https://placehold.co/600x400?text=Khong+Tai+Duoc+Anh";
          }}
        />
      </div>
    </div>
  );
}
