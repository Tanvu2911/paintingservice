import { useEffect, useRef, useState } from "react";

/**
 * ScrollReveal - Kích hoạt hiệu ứng xuất hiện nhẹ nhàng, tinh tế khi cuộn trang.
 * Đã được cắt giảm độ xê dịch và thời gian animation để giao diện trang nhã, không gây rối mắt.
 */
export default function ScrollReveal({
  children,
  animation = "fade-up",
  delay = 0,
  duration = 320,
  className = "",
  threshold = 0.05,
  once = true,
  as: Component = "div",
  ...props
}) {
  const ref = useRef(null);
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;

    if (!("IntersectionObserver" in window)) {
      setIsVisible(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          if (once) observer.disconnect();
        } else if (!once) {
          setIsVisible(false);
        }
      },
      {
        threshold,
        rootMargin: "0px 0px -10px 0px",
      }
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [threshold, once]);

  // Các trạng thái CSS khởi tạo và khi visible (độ lệch nhẹ nhàng, không giật mạnh)
  const animationMap = {
    "fade-up": {
      init: "opacity-0 translate-y-2 pointer-events-none",
      active: "opacity-100 translate-y-0 pointer-events-auto",
    },
    "fade-down": {
      init: "opacity-0 -translate-y-2 pointer-events-none",
      active: "opacity-100 translate-y-0 pointer-events-auto",
    },
    "fade-left": {
      init: "opacity-0 -translate-x-2 pointer-events-none",
      active: "opacity-100 translate-x-0 pointer-events-auto",
    },
    "fade-right": {
      init: "opacity-0 translate-x-2 pointer-events-none",
      active: "opacity-100 translate-x-0 pointer-events-auto",
    },
    "zoom-in": {
      init: "opacity-0 scale-[0.98] pointer-events-none",
      active: "opacity-100 scale-100 pointer-events-auto",
    },
    "fade": {
      init: "opacity-0 pointer-events-none",
      active: "opacity-100 pointer-events-auto",
    },
  };

  const anim = animationMap[animation] || animationMap["fade-up"];

  return (
    <Component
      ref={ref}
      style={{
        transitionDuration: `${duration}ms`,
        transitionDelay: `${isVisible ? delay : 0}ms`,
        transitionTimingFunction: "cubic-bezier(0.16, 1, 0.3, 1)",
      }}
      className={`transition-all will-change-[transform,opacity] ${
        isVisible ? anim.active : anim.init
      } ${className}`}
      {...props}
    >
      {children}
    </Component>
  );
}
