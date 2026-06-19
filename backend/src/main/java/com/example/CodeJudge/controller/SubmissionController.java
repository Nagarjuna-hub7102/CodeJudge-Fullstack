package com.example.CodeJudge.controller;

import com.example.CodeJudge.configuration.AppConstants;
import com.example.CodeJudge.execptions.ResourceNotFoundException;
import com.example.CodeJudge.model.Submission;
import com.example.CodeJudge.modelDTOs.SolvedProblemCodeDTO;
import com.example.CodeJudge.modelDTOs.SolvedSummaryDTO;
import com.example.CodeJudge.modelDTOs.SubmissionResponce;
import com.example.CodeJudge.repositories.SubmissionRepository;
import com.example.CodeJudge.service.SubmissionService;
import com.example.CodeJudge.util.AuthUtil;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.example.CodeJudge.modelDTOs.SolvedSummaryResponce;
import java.util.List;

@RestController
@RequestMapping("/api")
public class SubmissionController {

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private SubmissionService submissionService;

    @Autowired
    private AuthUtil authUtil;

    // ─── GET LOGGED-IN USER'S SUBMISSIONS ────────────────────────────────────
    // Used for: navbar "Submissions" page
    // Returns only the logged-in user's submissions (optionally filtered by problem)
    @GetMapping("/user/submissions")
    public ResponseEntity<SubmissionResponce> getAllSubmissions(
            @RequestParam(required = false) Long problemId,
            @RequestParam(defaultValue = AppConstants.PAGE_NUMBER, required = false) Integer pageNumber,
            @RequestParam(defaultValue = AppConstants.PAGE_SIZE, required = false) Integer pageSize,
            @RequestParam(defaultValue = AppConstants.SORT_SUBMISSIONS_BY, required = false) String sortBy,
            @RequestParam(defaultValue = "desc") String sortOrder) {

        Long userId = authUtil.loggedInUserId();
        SubmissionResponce response = submissionService.getAllSubmissions(
                userId, problemId, pageNumber, pageSize, sortBy, sortOrder);
        return ResponseEntity.ok(response);
    }

    // ─── GET ALL USERS' SUBMISSIONS FOR A PROBLEM ────────────────────────────
    // ADDED: Used for: problem page "Submissions" tab
    // Returns ALL users' submissions for a specific problem
    // Public endpoint — no auth needed (acts as solutions/discussion feature)
    @GetMapping("/public/problem/{problemId}/submissions")
    public ResponseEntity<SubmissionResponce> getProblemSubmissions(
            @PathVariable Long problemId,
            @RequestParam(defaultValue = AppConstants.PAGE_NUMBER, required = false) Integer pageNumber,
            @RequestParam(defaultValue = AppConstants.PAGE_SIZE, required = false) Integer pageSize,
            @RequestParam(defaultValue = AppConstants.SORT_SUBMISSIONS_BY, required = false) String sortBy,
            @RequestParam(defaultValue = "desc") String sortOrder) {

        SubmissionResponce response = submissionService.getProblemSubmissions(
                problemId, pageNumber, pageSize, sortBy, sortOrder);
        return ResponseEntity.ok(response);
    }

    // ─── GET SUBMISSION CODE ──────────────────────────────────────────────────
    @GetMapping("/user/submissions/{submissionId}")
    public ResponseEntity<String> getSubmissionCode(@PathVariable Long submissionId) {
        Submission submission = submissionRepository.findById(submissionId)
                .orElseThrow(() -> new ResourceNotFoundException("Submission", "id", submissionId));
        return ResponseEntity.ok(submission.getCode());
    }

    // ─── GET SOLVED PROBLEMS SUMMARY ─────────────────────────────────────────
    @GetMapping("/user/solved")
    public ResponseEntity<SolvedSummaryResponce> getAllSolvedProblems(
            @RequestParam(required = false) Long problemId,
            @RequestParam(defaultValue = AppConstants.PAGE_NUMBER, required = false) Integer pageNumber,
            @RequestParam(defaultValue = AppConstants.PAGE_SIZE, required = false) Integer pageSize,
            @RequestParam(defaultValue = AppConstants.SORT_SUBMISSIONS_BY, required = false) String sortBy,
            @RequestParam(defaultValue = "desc") String sortOrder) {

        Long userId = authUtil.loggedInUserId();
        SolvedSummaryResponce response = submissionService.getSolvedProblemsByUser(
                userId, pageNumber, pageSize, sortBy, sortOrder);
        return ResponseEntity.ok(response);
    }

    // ─── GET LATEST SOLVED CODE FOR A PROBLEM ────────────────────────────────
    @GetMapping("/user/solved/{problemId}")
    public ResponseEntity<SolvedProblemCodeDTO> getLatestSolvedCode(@PathVariable Long problemId) {
        Long userId = authUtil.loggedInUserId();
        SolvedProblemCodeDTO response = submissionService.getLatestSolvedCode(userId, problemId);
        return ResponseEntity.ok(response);
    }
}