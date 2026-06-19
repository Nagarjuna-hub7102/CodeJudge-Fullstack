package com.example.CodeJudge.repositories;

import com.example.CodeJudge.model.Favourite;
import com.example.CodeJudge.model.Problem;
import com.example.CodeJudge.model.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface FavouriteRepository extends JpaRepository<Favourite, Long> {

    @Query("SELECT f.problem FROM Favourite f WHERE f.user = :user")
    Page<Problem> findProblemsByUser(@Param("user") User user, Pageable pageDetails);

    Optional<Favourite> findByUserAndProblem(User user, Problem problem);

    // ADDED: Count favourites for a user
    // Used in profile summary — lightweight count query
    @Query("SELECT COUNT(f) FROM Favourite f WHERE f.user.userId = :userId")
    Long countByUserId(@Param("userId") Long userId);
}