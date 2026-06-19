package com.example.CodeJudge.service;

import com.example.CodeJudge.execptions.ResourceNotFoundException;
import com.example.CodeJudge.judge0.Judge0Client;
import com.example.CodeJudge.judge0.Judge0Responce;
import com.example.CodeJudge.model.Problem;
import com.example.CodeJudge.model.Submission;
import com.example.CodeJudge.model.TestCase;
import com.example.CodeJudge.model.User;
import com.example.CodeJudge.modelDTOs.RunCodeRequest;
import com.example.CodeJudge.modelDTOs.RunCodeResponce;
import com.example.CodeJudge.modelDTOs.SubmissionResult;
import com.example.CodeJudge.openAI.OpenAIService;
import com.example.CodeJudge.repositories.ProblemRepository;
import com.example.CodeJudge.repositories.SubmissionRepository;
import com.example.CodeJudge.repositories.TestCaseRepository;
import com.example.CodeJudge.repositories.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class CodeJudgeServiceImpl implements CodeJudgeService{

    @Autowired
    private ProblemRepository problemRepository;

    @Autowired
    private TestCaseRepository testCaseRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SubmissionRepository submissionRepository;

    @Autowired
    private Judge0Client judge0Client;


    @Override
    public List<RunCodeResponce> runUserCode(RunCodeRequest request) {
        Problem problem = problemRepository.findById(request.getProblemId())
                .orElseThrow(() -> new RuntimeException("Problem not found"));

        // Fetch top 2 sample test cases from DB for this problem
        List<TestCase> testCases = testCaseRepository
                .findTop2ByProblem_ProblemIdOrderByIdAsc(problem.getProblemId());

        List<RunCodeResponce> results = new ArrayList<>();

        for (TestCase testCase : testCases) {
            System.out.println("🛠 Running code for input: " + testCase.getInput());

            // CORRECT order: (code, language, input)
            Judge0Responce judgeResponse = judge0Client.submit(
                    request.getCode(),
                    request.getLanguage(),
                    testCase.getInput()
            );

            RunCodeResponce response = new RunCodeResponce();
            response.setInput(testCase.getInput());
            response.setExpectedOutput(testCase.getExpectedOutput());

            // FIXED: Handle null response from Judge0 (network error, rate limit, etc.)
            if (judgeResponse == null) {
                response.setActualOutput(null);
                response.setError("No response from Judge0. Please try again.");
                response.setStatus("Error");
                response.setIsCorrect(false);
                results.add(response);
                continue;
            }

            // FIXED: Handle null status — Judge0 occasionally returns response with null status
            if (judgeResponse.getStatus() == null) {
                response.setActualOutput(null);
                response.setError("Invalid response from Judge0. Status was null.");
                response.setStatus("Error");
                response.setIsCorrect(false);
                results.add(response);
                continue;
            }

            String stdout = judgeResponse.getStdout();
            String compileError = judgeResponse.getCompileOutput(); // compile errors only
            String runError = judgeResponse.getStderr();            // runtime errors only

            // Build error message: compile error takes priority over runtime error
            String error = "";
            if (compileError != null && !compileError.isBlank()) {
                error = compileError.trim();
            } else if (runError != null && !runError.isBlank()) {
                error = runError.trim();
            }

            String expected = testCase.getExpectedOutput() != null
                    ? testCase.getExpectedOutput().trim() : "";

            // FIXED: Trim both sides before comparing — Judge0 stdout usually has trailing newline
            boolean isCorrect = stdout != null && stdout.trim().equals(expected);

            response.setActualOutput(stdout != null ? stdout.trim() : null);
            response.setError(error);
            response.setStatus(judgeResponse.getStatus().getDescription());
            response.setIsCorrect(isCorrect);

            System.out.println("Judge0 Status: " + judgeResponse.getStatus().getDescription());
            if (!isCorrect) {
                System.out.println("Test failed — Expected: [" + expected + "] Actual: [" + stdout + "]");
            }

            results.add(response);
        }

        return results;
    }

    @Override
    public SubmissionResult submitCode(RunCodeRequest request, String userEmail) {
        Problem problem = problemRepository.findById(request.getProblemId())
                .orElseThrow(() -> new RuntimeException("Problem not found"));

        User user = userRepository.findByEmail(userEmail)
                .orElseThrow(() -> new RuntimeException("User not found"));

        // FIXED: Fetch AI-generated test cases from DB (isSample = false)
        // No longer calling OpenAI on every submission
        // Test cases are generated once when admin creates the problem description
        List<TestCase> testCases = testCaseRepository.findByProblemAndIsSampleFalse(problem);

        // Guard: if no AI test cases exist, fail with clear message
        if (testCases == null || testCases.isEmpty()) {
            return new SubmissionResult(false,
                    "No test cases found for this problem. Please contact admin.", null, null, null);
        }

        boolean allPassed = true;
        String failedInput = null;
        String failedExpected = null;
        String failedActual = null;

        for (TestCase testCase : testCases) {
            // FIXED: Correct parameter order (code, language, input)
            // Previously was (code, input, language) — swapped language and input!
            Judge0Responce response = judge0Client.submit(
                    request.getCode(),
                    request.getLanguage(),
                    testCase.getInput()
            );

            // FIXED: Null check on entire response — Judge0 can return null on failure
            if (response == null) {
                allPassed = false;
                failedInput = testCase.getInput();
                failedExpected = testCase.getExpectedOutput();
                failedActual = "No response from Judge0";
                break;
            }

            // FIXED: Null check on status before using it
            if (response.getStatus() == null) {
                allPassed = false;
                failedInput = testCase.getInput();
                failedExpected = testCase.getExpectedOutput();
                failedActual = "Invalid response from Judge0";
                break;
            }

            String expected = testCase.getExpectedOutput() != null
                    ? testCase.getExpectedOutput().trim() : "";

            // FIXED: Use stdout (actual program output) NOT compileOutput (compile errors)
            // compileOutput is only populated when there is a compile error
            // stdout is the actual printed output of the program
            String actual = response.getStdout() != null ? response.getStdout().trim() : "";

            // FIXED: Also check if there was a compile error — if so, fail immediately
            if (response.getCompileOutput() != null && !response.getCompileOutput().isBlank()) {
                allPassed = false;
                failedInput = testCase.getInput();
                failedExpected = expected;
                failedActual = "Compile Error: " + response.getCompileOutput().trim();
                break;
            }

            // FIXED: Also check runtime error
            if (response.getStderr() != null && !response.getStderr().isBlank()) {
                allPassed = false;
                failedInput = testCase.getInput();
                failedExpected = expected;
                failedActual = "Runtime Error: " + response.getStderr().trim();
                break;
            }

            if (!expected.equals(actual)) {
                allPassed = false;
                failedInput = testCase.getInput();
                failedExpected = expected;
                failedActual = actual;
                break;
            }
        }

        // Save submission to DB — always save regardless of pass or fail
        Submission submission = new Submission();
        submission.setCode(request.getCode());
        submission.setLanguage(request.getLanguage()); // ADDED: save language used
        // NOTE: submissionTime is handled by @CreationTimestamp in Submission.java
        // Do NOT call setSubmissionTime() here — Hibernate sets it automatically
        submission.setAccepted(allPassed);
        submission.setUser(user);
        submission.setProblem(problem);
        submissionRepository.save(submission);

        if (allPassed) {
            return new SubmissionResult(true, "All test cases passed ✅", null, null, null);
        } else {
            return new SubmissionResult(false, "Test case failed ❌", failedInput, failedExpected, failedActual);
        }
    }
}
