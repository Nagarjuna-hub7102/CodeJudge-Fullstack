package com.example.CodeJudge.controller;

import com.example.CodeJudge.modelDTOs.ProfileSummaryDTO;
import com.example.CodeJudge.repositories.FavouriteRepository;
import com.example.CodeJudge.repositories.SubmissionRepository;
import com.example.CodeJudge.repositories.UserRepository;
import com.example.CodeJudge.model.User;
import com.example.CodeJudge.execptions.ResourceNotFoundException;
import com.example.CodeJudge.util.AuthUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class UserController {

    @Autowired
    private AuthUtil authUtil;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private FavouriteRepository favouriteRepository;

    // Lightweight endpoint — called ONCE after login, stored in React state
    // Used for: profile popup showing username, solved count, favourite count
    // Does NOT return full lists — just 3 fields
    // Two simple COUNT queries — very fast
    @GetMapping("/user/profile-summary")
    public ResponseEntity<ProfileSummaryDTO> getProfileSummary() {
        Long userId = authUtil.loggedInUserId();

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));

        // COUNT distinct solved problems
        Long solvedCount = submissionRepository.countSolvedProblemsByUser(userId);

        // COUNT favourites
        Long favouriteCount = favouriteRepository.countByUserId(userId);

        return ResponseEntity.ok(new ProfileSummaryDTO(
                user.getUserName(),
                solvedCount,
                favouriteCount
        ));
    }
}