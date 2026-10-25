package com.example.paintingservice.service;

import com.example.paintingservice.entity.Notification;
import org.springframework.stereotype.Service;

/**
 * Service quản lý thông báo nội bộ hệ thống (In-app Notifications)
 */
@Service
public interface NotificationService extends BaseService<Notification, Long> {
}