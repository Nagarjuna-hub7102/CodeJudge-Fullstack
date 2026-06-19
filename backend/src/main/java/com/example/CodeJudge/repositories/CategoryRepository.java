package com.example.CodeJudge.repositories;

import com.example.CodeJudge.model.Category;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface CategoryRepository extends JpaRepository<Category,Long> {
    Optional<Category> findByCategoryName(String categoryName);  // changed return type
    boolean existsByCategoryName(String name);


}
