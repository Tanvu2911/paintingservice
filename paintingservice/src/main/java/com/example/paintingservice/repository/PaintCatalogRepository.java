package com.example.paintingservice.repository;

import com.example.paintingservice.entity.PaintCatalog;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PaintCatalogRepository extends JpaRepository<PaintCatalog, Long> {
    List<PaintCatalog> findByActiveTrueOrderByIdAsc();
    List<PaintCatalog> findByBrandNameIgnoreCaseAndActiveTrue(String brandName);
}
