package com.example.paintingservice.repository;

import com.example.paintingservice.entity.StaffProfile;
import com.example.paintingservice.entity.User;

import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StaffProfileRepository extends JpaRepository<StaffProfile, Long> {

    Optional<StaffProfile> findByUserId(Long userId);
    Optional<StaffProfile> findByUser_Id(Long userId);
    Optional<StaffProfile> findByUser(User user);

    @EntityGraph(attributePaths = {"user", "user.role"})
    List<StaffProfile> findByUser_Role_NameAndAvailableTrue(String roleName);

    boolean existsByUserId(Long userId);

}