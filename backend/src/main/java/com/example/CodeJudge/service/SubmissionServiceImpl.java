package com.example.CodeJudge.service;

import com.example.CodeJudge.execptions.ResourceNotFoundException;
import com.example.CodeJudge.model.Problem;
import com.example.CodeJudge.model.Submission;
import com.example.CodeJudge.model.User;
import com.example.CodeJudge.modelDTOs.SolvedProblemCodeDTO;
import com.example.CodeJudge.modelDTOs.SolvedSummaryResponce;
import com.example.CodeJudge.modelDTOs.SolvedSummaryDTO;
import com.example.CodeJudge.modelDTOs.SubmissionDTO;
import com.example.CodeJudge.modelDTOs.SubmissionResponce;
import com.example.CodeJudge.repositories.ProblemRepository;
import com.example.CodeJudge.repositories.SubmissionRepository;
import com.example.CodeJudge.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
public class SubmissionServiceImpl implements SubmissionService {

    @Autowired
    private ProblemRepository problemRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SubmissionRepository submissionRepository;

    // FIXED: Removed ModelMapper — manual toDTO() to avoid isAccepted null bug
    // ModelMapper can't correctly map primitive boolean 'isAccepted' field
    private SubmissionDTO toDTO(Submission sub) {
        SubmissionDTO dto = new SubmissionDTO();
        dto.setSubmissionId(sub.getId());
        dto.setProblemName(sub.getProblem() != null ? sub.getProblem().getProblemName() : null);
        // FIXED: directly set boolean value — no mapping issues
        dto.setAccepted(sub.isAccepted());
        dto.setLanguage(sub.getLanguage());
        dto.setSubmissionTime(sub.getSubmissionTime());
        // ADDED: set username for problem page submissions
        dto.setUsername(sub.getUser() != null ? sub.getUser().getUserName() : null);
        return dto;
    }

    // ─── GET ALL SUBMISSIONS (logged-in user only) ───────────────────────────
    // Used for: navbar "Submissions" page — shows user's own submissions
    @Override
    public SubmissionResponce getAllSubmissions(
            Long userId,
            Long problemId,
            Integer pageNumber,
            Integer pageSize,
            String sortBy,
            String sortOrder) {

        User user = validateUser(userId);
        Problem problem = validateProblem(problemId);
        Pageable pageable = createPageable(pageNumber, pageSize, sortBy, sortOrder);
        Page<Submission> submissionPage = getFilteredSubmissions(user, problem, pageable);
        return makeResponse(submissionPage);
    }

    // ─── GET PROBLEM SUBMISSIONS (all users) ─────────────────────────────────
    // ADDED: Used for: problem page "Submissions" tab
    // Shows ALL users' submissions for a specific problem
    // Acts as a "Solutions" feature since there's no discussion page
    @Override
    public SubmissionResponce getProblemSubmissions(
            Long problemId,
            Integer pageNumber,
            Integer pageSize,
            String sortBy,
            String sortOrder) {

        Problem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> new ResourceNotFoundException("Problem", "id", problemId));

        Pageable pageable = createPageable(pageNumber, pageSize, sortBy, sortOrder);
        Page<Submission> submissionPage = submissionRepository.findByProblem(problem, pageable);
        return makeResponse(submissionPage);
    }

    @Override
    public SolvedSummaryResponce getSolvedProblemsByUser(Long userId, Integer pageNumber,
                                                  Integer pageSize, String sortBy,
                                                  String sortOrder) {
        // FIXED: Use Sort.unsorted() — sorting handled inside native query
        // Pageable sort was using camelCase field names causing SQL error
        Pageable pageable = PageRequest.of(pageNumber, pageSize, Sort.unsorted());

        Page<Object[]> resultPage = submissionRepository.findSolvedProblemsByUser(userId, pageable);

        List<SolvedSummaryDTO> solvedProblems = resultPage.getContent().stream()
                .map(obj -> new SolvedSummaryDTO(
                        ((Number) obj[0]).longValue(),
                        (String) obj[1],
                        (String) obj[2]
                ))
                .toList();

        // ADDED: totalSolvedCount included so frontend does not need a separate API call
        Long totalSolvedCount = submissionRepository.countSolvedProblemsByUser(userId);

        return new SolvedSummaryResponce(
                solvedProblems,
                totalSolvedCount,
                resultPage.getNumber(),
                resultPage.getSize(),
                resultPage.getTotalElements(),
                resultPage.getTotalPages(),
                resultPage.isLast()
        );
    }

    @Override
    public SolvedProblemCodeDTO getLatestSolvedCode(Long userId, Long problemId) {
        Submission submission = submissionRepository
                .findLatestAcceptedSubmissionByUserAndProblem(userId, problemId);

        if (submission == null) {
            throw new ResourceNotFoundException("Accepted Submission", "problemId", problemId);
        }

        return new SolvedProblemCodeDTO(submission.getCode(), submission.getSubmissionTime());
    }

    // ─── Helper Methods ───────────────────────────────────────────────────────

    private User validateUser(Long userId) {
        if (userId == null) return null;
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User", "id", userId));
    }

    private Problem validateProblem(Long problemId) {
        if (problemId == null) return null;
        return problemRepository.findById(problemId)
                .orElseThrow(() -> new ResourceNotFoundException("Problem", "id", problemId));
    }

    private Pageable createPageable(int page, int size, String sortBy, String sortDir) {
        Sort.Direction direction = sortDir.equalsIgnoreCase("asc")
                ? Sort.Direction.ASC : Sort.Direction.DESC;
        return PageRequest.of(page, size, Sort.by(direction, sortBy));
    }

    private Page<Submission> getFilteredSubmissions(User user, Problem problem, Pageable pageable) {
        if (problem != null && user != null) {
            return submissionRepository.findByUserAndProblem(user, problem, pageable);
        } else if (problem != null) {
            return submissionRepository.findByProblem(problem, pageable);
        } else if (user != null) {
            return submissionRepository.findByUser(user, pageable);
        } else {
            return submissionRepository.findAll(pageable);
        }
    }

    private SubmissionResponce makeResponse(Page<Submission> page) {
        // FIXED: Use toDTO() helper instead of ModelMapper
        // ModelMapper was returning null for isAccepted field
        List<SubmissionDTO> dtos = page.getContent().stream()
                .map(this::toDTO)
                .toList();

        return new SubmissionResponce(
                dtos,
                page.getNumber(),
                page.getSize(),
                page.getTotalElements(),
                page.getNumberOfElements(),
                page.isLast()
        );
    }
}