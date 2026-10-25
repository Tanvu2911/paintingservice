import axios from "axios";
import { BASE_URL } from "./ApiEndpoints";

const AxiosConfig = axios.create({
    baseURL: BASE_URL,
    headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
    },
    timeout: 30000,
});

const excludeEndpoints = [
    "/login",
    "/register",
    "/refresh-token",
    "/home",
];

AxiosConfig.interceptors.request.use(
    (config) => {
        const shouldSkipToken = excludeEndpoints.some((endpoint) =>
            config.url?.includes(endpoint)
        );

        if (!shouldSkipToken) {
            const accessToken = localStorage.getItem("token");

            if (accessToken) {
                config.headers.Authorization = `Bearer ${accessToken}`;
            }
        }

        return config;
    },
    (error) => {
        return Promise.reject(error);
    }
);

let isRefreshing = false;
let failedQueue = [];

const processQueue = (error, token = null) => {
    failedQueue.forEach((prom) => {
        if (error) {
            prom.reject(error);
        } else {
            prom.resolve(token);
        }
    });
    failedQueue = [];
};

AxiosConfig.interceptors.response.use(
    (response) => {
        return response;
    },
    async (error) => {
        const originalRequest = error.config;

        if (error.response) {
            const status = error.response.status;

            // Xử lý tự động làm mới Access Token khi gặp lỗi 401
            if (
                status === 401 &&
                originalRequest &&
                !originalRequest._retry &&
                !originalRequest.url?.includes("/login") &&
                !originalRequest.url?.includes("/refresh-token")
            ) {
                const refreshToken = localStorage.getItem("refreshToken");

                if (refreshToken) {
                    if (isRefreshing) {
                        return new Promise((resolve, reject) => {
                            failedQueue.push({ resolve, reject });
                        })
                            .then((token) => {
                                originalRequest.headers.Authorization = `Bearer ${token}`;
                                return AxiosConfig(originalRequest);
                            })
                            .catch((err) => Promise.reject(err));
                    }

                    originalRequest._retry = true;
                    isRefreshing = true;

                    try {
                        const refreshResponse = await axios.post(`${BASE_URL}/refresh-token`, {
                            refreshToken,
                        });

                        const { token: newAccessToken, refreshToken: newRefreshToken } = refreshResponse.data;

                        if (newAccessToken) {
                            localStorage.setItem("token", newAccessToken);
                        }
                        if (newRefreshToken) {
                            localStorage.setItem("refreshToken", newRefreshToken);
                        }

                        AxiosConfig.defaults.headers.common.Authorization = `Bearer ${newAccessToken}`;
                        originalRequest.headers.Authorization = `Bearer ${newAccessToken}`;

                        processQueue(null, newAccessToken);
                        isRefreshing = false;

                        return AxiosConfig(originalRequest);
                    } catch (refreshErr) {
                        processQueue(refreshErr, null);
                        isRefreshing = false;

                        localStorage.removeItem("token");
                        localStorage.removeItem("refreshToken");
                        localStorage.removeItem("user");

                        window.dispatchEvent(new Event("auth:logout"));

                        if (window.location.pathname !== "/login") {
                            window.location.href = "/login";
                        }

                        return Promise.reject(refreshErr);
                    }
                }
            }

            // 401 không có refreshToken hoặc 403 trên endpoint cá nhân (/me)
            const isIdentityEndpoint = originalRequest?.url?.includes("/me");
            if (status === 401 || (status === 403 && isIdentityEndpoint)) {
                localStorage.removeItem("token");
                localStorage.removeItem("refreshToken");
                localStorage.removeItem("user");

                // Bắn event để AuthContext tự động cập nhật
                window.dispatchEvent(new Event("auth:logout"));

                if (window.location.pathname !== "/login") {
                    window.location.href = "/login";
                }
            }
            // 403: Không có quyền truy cập
            else if (status === 403) {
                console.warn("403 Forbidden: Bạn không có quyền thực hiện thao tác này.");
            }
            else if (status >= 500) {
                console.error("Lỗi hệ thống từ máy chủ (5xx).");
            }
        } else if (error.code === "ECONNABORTED") {
            console.error("Yêu cầu quá hạn thời gian xử lý (Timeout).");
        }

        return Promise.reject(error);
    }
);

export default AxiosConfig;