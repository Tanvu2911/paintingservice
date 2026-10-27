/**
 * HỆ THỐNG VAI TRÒ CHUẨN DUY NHẤT (SINGLE SOURCE OF TRUTH)
 * Tương ứng 1:1 với Backend Role.java (ROLE_ADMIN, ROLE_CUSTOMER, ROLE_SURVEYOR, ROLE_TECHNICIAN)
 */
export const ROLES = {
  ADMIN: "ROLE_ADMIN",
  CUSTOMER: "ROLE_CUSTOMER",
  SURVEYOR: "ROLE_SURVEYOR",
  TECHNICIAN: "ROLE_TECHNICIAN",
};

/**
 * Chuẩn hóa bất kỳ chuỗi vai trò hoặc đối tượng nào về 1 trong 4 Role chuẩn:
 * 'ROLE_ADMIN' | 'ROLE_CUSTOMER' | 'ROLE_SURVEYOR' | 'ROLE_TECHNICIAN'
 */
export function normalizeRole(roleInput) {
  if (!roleInput) return null;
  let raw =
    typeof roleInput === "object"
      ? roleInput.name || roleInput.role || roleInput.roleName
      : roleInput;
  if (!raw || typeof raw !== "string") return null;

  const clean = raw.trim().toUpperCase();

  // 1. Quản trị viên
  if (clean === "ROLE_ADMIN" || clean === "ADMIN") {
    return ROLES.ADMIN;
  }

  // 2. Nhân viên Giám sát / Khảo sát (SURVEYOR / SUPERVISOR)
  if (
    clean === "ROLE_SURVEYOR" ||
    clean === "SURVEYOR" ||
    clean === "ROLE_SUPERVISOR" ||
    clean === "SUPERVISOR" ||
    clean === "SURVEY"
  ) {
    return ROLES.SURVEYOR;
  }

  // 3. Đội thợ Kỹ thuật (TECHNICIAN / WORKER / PAINTER / STAFF)
  if (
    clean === "ROLE_TECHNICIAN" ||
    clean === "TECHNICIAN" ||
    clean === "ROLE_WORKER" ||
    clean === "WORKER" ||
    clean === "ROLE_PAINTER" ||
    clean === "PAINTER" ||
    clean === "ROLE_STAFF" ||
    clean === "STAFF" ||
    clean === "NHANVIEN"
  ) {
    return ROLES.TECHNICIAN;
  }

  // 4. Khách hàng
  if (
    clean === "ROLE_CUSTOMER" ||
    clean === "CUSTOMER" ||
    clean === "ROLE_USER" ||
    clean === "USER"
  ) {
    return ROLES.CUSTOMER;
  }

  return clean;
}

/**
 * Trích xuất Role chuẩn từ đối tượng User hoặc LocalStorage
 */
export function getRoleName(user) {
  let raw = user?.role || user?.roleName;
  if (!raw && user?.roleId) {
    if (user.roleId === 1) return ROLES.ADMIN;
    if (user.roleId === 2) return ROLES.CUSTOMER;
    if (user.roleId === 3) return ROLES.TECHNICIAN;
    if (user.roleId === 4) return ROLES.SURVEYOR;
  }
  if (!raw) {
    try {
      const saved = localStorage.getItem("user");
      if (saved) {
        const parsed = JSON.parse(saved);
        raw = parsed?.role || parsed?.roleName;
        if (!raw && parsed?.roleId) {
          if (parsed.roleId === 1) return ROLES.ADMIN;
          if (parsed.roleId === 2) return ROLES.CUSTOMER;
          if (parsed.roleId === 3) return ROLES.TECHNICIAN;
          if (parsed.roleId === 4) return ROLES.SURVEYOR;
        }
      }
    } catch (e) {}
  }
  return normalizeRole(raw);
}

/**
 * Kiểm tra xem user có mang một targetRole cụ thể không (hỗ trợ cả mảng các roles)
 */
export function hasRole(user, targetRole) {
  const currentRole = getRoleName(user);
  if (!currentRole) return false;

  if (Array.isArray(targetRole)) {
    return targetRole.map(normalizeRole).includes(currentRole);
  }
  return currentRole === normalizeRole(targetRole);
}

/**
 * Lấy nhãn hiển thị Tiếng Việt chuẩn hóa cho Role trên toàn bộ giao diện:
 * - ROLE_ADMIN -> "Quản trị viên"
 * - ROLE_CUSTOMER -> "Khách hàng"
 * - ROLE_SURVEYOR -> "Nhân viên Giám sát / Khảo sát"
 * - ROLE_TECHNICIAN -> "Đội thợ Kỹ thuật"
 */
export function getRoleLabel(roleInput) {
  const normalized = normalizeRole(roleInput);
  switch (normalized) {
    case ROLES.ADMIN:
      return "Quản trị viên";
    case ROLES.CUSTOMER:
      return "Khách hàng";
    case ROLES.SURVEYOR:
      return "Nhân viên Giám sát / Khảo sát";
    case ROLES.TECHNICIAN:
      return "Đội thợ Kỹ thuật";
    default:
      return roleInput || "Chưa xác định";
  }
}

export function isAdmin(user) {
  return hasRole(user, ROLES.ADMIN);
}

export function isSurveyStaff(user) {
  return hasRole(user, ROLES.SURVEYOR);
}

export function isTechnicianStaff(user) {
  return hasRole(user, ROLES.TECHNICIAN);
}

export function isStaff(user) {
  return isSurveyStaff(user) || isTechnicianStaff(user);
}

export function isCustomer(user) {
  if (typeof window !== "undefined" && window.location.pathname.startsWith("/customer")) return true;
  if (!user) return false;
  return hasRole(user, ROLES.CUSTOMER) || (!isAdmin(user) && !isStaff(user));
}

/**
 * Điều hướng người dùng về đúng trang chủ phân hệ theo Role sau khi Login
 */
export function getRedirectPath(user) {
  if (!user) return "/login";
  if (isAdmin(user)) return "/admin/dashboard";
  if (isTechnicianStaff(user)) return "/staff/technician/dashboard";
  if (isSurveyStaff(user)) return "/staff/survey/dashboard";
  return "/customer/dashboard";
}
