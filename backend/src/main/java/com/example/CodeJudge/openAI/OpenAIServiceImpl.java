package com.example.CodeJudge.openAI;

import com.example.CodeJudge.execptions.ResourceNotFoundException;
import com.example.CodeJudge.model.Problem;
import com.example.CodeJudge.model.ProblemDescription;
import com.example.CodeJudge.model.TestCase;
import com.example.CodeJudge.repositories.ProblemDescriptionRepository;
import com.example.CodeJudge.repositories.TestCaseRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.*;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.Map;

@Service
public class OpenAIServiceImpl implements OpenAIService{
    @Autowired
    private RestTemplate restTemplate;

    @Autowired
    private ProblemDescriptionRepository problemDescriptionRepository;

    // ADDED: We now save test cases directly to DB here
    @Autowired
    private TestCaseRepository testCaseRepository;

    @Value("${openai.api.key}")
    private String apiKey;

    private static final String OPENAI_URL = "https://api.openai.com/v1/chat/completions";

    // This method is now called ONLY from ProblemDescriptionServiceImpl.createDescription()
    // NOT from submitCode() anymore
    @Override
    public List<TestCase> generateTestCasesForProblem(Problem problem) {

        // Fetch problem description — needed for prompt
        ProblemDescription problemDescription = problemDescriptionRepository.findByProblem(problem)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "ProblemDescription", "problem", problem.getProblemId()));

        // FIXED: Pass both problemStatement AND constraints to prompt
        // Previously was passing problem.getProblemDescription() which returns the
        // ProblemDescription object's toString(), not the actual statement text
        String prompt = buildPrompt(
                problem.getProblemName(),
                problemDescription.getProblemStatement(),
                problemDescription.getConstraints()
        );

        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.setBearerAuth(apiKey);

        // FIXED: temperature lowered from 0.7 to 0.2
        // Lower temperature = more consistent, deterministic test cases
        // 0.7 was causing different test cases every call — unreliable for judging
        Map<String, Object> body = Map.of(
                "model", "gpt-3.5-turbo",
                "messages", List.of(
                        Map.of("role", "system", "content",
                                // FIXED: More explicit system prompt — tells GPT to return ONLY raw JSON
                                // no markdown, no backticks, no explanation text
                                "You are a test case generator. Return ONLY a raw JSON array. " +
                                        "No markdown, no backticks, no explanation. Just the JSON array."),
                        Map.of("role", "user", "content", prompt)
                ),
                "temperature", 0.2
        );

        HttpEntity<Map<String, Object>> request = new HttpEntity<>(body, headers);

        ResponseEntity<OpenAIResponce> response;
        try {
            response = restTemplate.exchange(
                    OPENAI_URL, HttpMethod.POST, request, OpenAIResponce.class);
        } catch (Exception e) {
            System.err.println("❌ OpenAI API call failed: " + e.getMessage());
            e.printStackTrace();
            throw new RuntimeException("Failed to call OpenAI API: " + e.getMessage(), e);
        }

        // FIXED: Null check on response body and choices
        if (response.getBody() == null
                || response.getBody().getChoices() == null
                || response.getBody().getChoices().isEmpty()) {
            throw new RuntimeException("No response from OpenAI — empty body or choices");
        }

        String content = response.getBody().getChoices().get(0).getMessage().getContent();
        System.out.println("📩 OpenAI raw response: " + content);

        // FIXED: Strip markdown code fences if GPT wraps response in ```json ... ```
        // Even with instructions, GPT sometimes still adds these — we must handle it
        String cleanedContent = content.trim();
        if (cleanedContent.startsWith("```")) {
            // Remove opening fence (```json or ```)
            cleanedContent = cleanedContent.replaceAll("^```[a-zA-Z]*\\n?", "");
            // Remove closing fence
            cleanedContent = cleanedContent.replaceAll("```$", "").trim();
        }

        // Parse JSON into a simple helper class first (not TestCase entity directly)
        // because TestCase has a 'problem' field and @NotBlank constraints
        // that Jackson can't populate from the JSON
        List<TestCaseData> parsedTestCases;
        try {
            ObjectMapper mapper = new ObjectMapper();
            parsedTestCases = Arrays.asList(mapper.readValue(cleanedContent, TestCaseData[].class));
        } catch (JsonProcessingException e) {
            System.err.println("❌ Failed to parse OpenAI response as JSON: " + cleanedContent);
            throw new RuntimeException("Failed to parse test cases from OpenAI response", e);
        }

        // FIXED: Build proper TestCase entities and save to DB
        // Previously was trying to deserialize directly into TestCase entity
        // which has @NotBlank, @ManyToOne etc. that break Jackson deserialization
        List<TestCase> savedTestCases = new ArrayList<>();
        for (TestCaseData data : parsedTestCases) {

            // Skip any test case that has null/blank input or output
            if (data.getInput() == null || data.getInput().isBlank()
                    || data.getExpectedOutput() == null || data.getExpectedOutput().isBlank()) {
                System.out.println("⚠️ Skipping invalid test case from OpenAI: " + data);
                continue;
            }

            // Skip duplicates — check if this exact test case already exists for this problem
            boolean alreadyExists = testCaseRepository
                    .existsByInputAndExpectedOutputAndProblem(
                            data.getInput(), data.getExpectedOutput(), problem);
            if (alreadyExists) {
                System.out.println("⚠️ Skipping duplicate test case: " + data.getInput());
                continue;
            }

            TestCase testCase = new TestCase();
            testCase.setInput(data.getInput());
            testCase.setExpectedOutput(data.getExpectedOutput());
            testCase.setSample(false); // AI-generated = not a sample test case
            testCase.setProblem(problem);

            savedTestCases.add(testCaseRepository.save(testCase));
        }

        System.out.println("✅ Saved " + savedTestCases.size() + " AI test cases for problem: "
                + problem.getProblemName());

        return savedTestCases;
    }

    // Simple inner class just for Jackson deserialization of OpenAI response
    // We use this instead of TestCase entity to avoid JPA/validation issues
    public static class TestCaseData {
        private String input;
        private String expectedOutput;

        public String getInput() { return input; }
        public void setInput(String input) { this.input = input; }
        public String getExpectedOutput() { return expectedOutput; }
        public void setExpectedOutput(String expectedOutput) { this.expectedOutput = expectedOutput; }

        @Override
        public String toString() {
            return "input=" + input + ", expectedOutput=" + expectedOutput;
        }
    }

    private String buildPrompt(String problemName, String problemStatement, String constraints) {
        // FIXED: Was calling problem.getProblemDescription() which returns the entity object
        // toString, not the actual description text
        // Now correctly uses problemStatement string directly
        return """
                Generate 10 test cases in JSON format for the following coding problem.
                Include normal cases, edge cases, and boundary cases.
                
                Problem Title: %s
                Problem Statement: %s
                Constraints: %s
                
                Rules:
                - Return ONLY a raw JSON array, no markdown, no explanation
                - Each test case must have "input" and "expectedOutput" fields
                - Input should be exactly as the user would type it in stdin
                - Output should be exactly what the program should print to stdout
                
                Example format:
                [
                  { "input": "5\\n1 2 3 4 5", "expectedOutput": "15" },
                  { "input": "1\\n0", "expectedOutput": "0" }
                ]
                """.formatted(problemName, problemStatement, constraints);
    }
}
