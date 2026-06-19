package com.example.CodeJudge.service;

import com.example.CodeJudge.execptions.APIException;
import com.example.CodeJudge.execptions.ResourceNotFoundException;
import com.example.CodeJudge.model.Problem;
import com.example.CodeJudge.model.ProblemDescription;
import com.example.CodeJudge.modelDTOs.ProblemDescriptionDTO;
import com.example.CodeJudge.openAI.OpenAIService;
import com.example.CodeJudge.repositories.ProblemDescriptionRepository;
import com.example.CodeJudge.repositories.ProblemRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@Transactional
public class ProblemDescriptionServiceImpl implements ProblemDescriptionService {

    @Autowired
    private ProblemRepository problemRepository;

    @Autowired
    private ProblemDescriptionRepository problemDescriptionRepository;

    @Autowired
    private OpenAIService openAIService;


    private ProblemDescriptionDTO toDTO(ProblemDescription pd) {
        ProblemDescriptionDTO dto = new ProblemDescriptionDTO();
        dto.setProblemDescriptionId(pd.getProblemDescriptionId());
        dto.setProblemStatement(pd.getProblemStatement());
        dto.setConstraints(pd.getConstraints());
        dto.setSampleInput(pd.getSampleInput());
        dto.setSampleOutput(pd.getSampleOutput());
        dto.setInputFormat(pd.getInputFormat());
        if (pd.getProblem() != null) {
            dto.setProblemName(pd.getProblem().getProblemName());
            dto.setDifficulty(pd.getProblem().getDifficulty());
            dto.setCategory(pd.getProblem().getCategory());
        }
        return dto;
    }

    @Override
    public ProblemDescriptionDTO getDescriptionByProblemId(Long problemId) {
        Problem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> new ResourceNotFoundException("Problem", "ProblemId", problemId));

        ProblemDescription problemDescription = problemDescriptionRepository.findByProblem(problem)
                .orElseThrow(() -> new ResourceNotFoundException("ProblemDescription", "Problem", problemId));

        // FIXED: Use toDTO() helper instead of ModelMapper
        return toDTO(problemDescription);
    }

    @Override
    public ProblemDescriptionDTO createDescription(Long problemId, ProblemDescriptionDTO problemDescriptionDTO) {
        Problem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> new ResourceNotFoundException("Problem", "problemId", problemId));

        boolean descriptionExists = problemDescriptionRepository.findByProblem(problem).isPresent();
        if (descriptionExists) {
            throw new APIException("Description already exists for problem: "
                    + problem.getProblemName() + ". Use update instead.");
        }

        ProblemDescription problemDescription = new ProblemDescription();
        problemDescription.setProblemStatement(problemDescriptionDTO.getProblemStatement());
        problemDescription.setConstraints(problemDescriptionDTO.getConstraints());
        problemDescription.setSampleInput(problemDescriptionDTO.getSampleInput());
        problemDescription.setSampleOutput(problemDescriptionDTO.getSampleOutput());
        problemDescription.setInputFormat(problemDescriptionDTO.getInputFormat());
        problemDescription.setProblem(problem);

        ProblemDescription savedDescription = problemDescriptionRepository.save(problemDescription);
        System.out.println("✅ Problem description saved for: " + problem.getProblemName());

        try {
            System.out.println("🤖 Generating AI test cases for: " + problem.getProblemName());
            openAIService.generateTestCasesForProblem(problem);
        } catch (Exception e) {
            System.err.println("⚠️ AI test case generation failed for: "
                    + problem.getProblemName() + " — " + e.getMessage());
            e.printStackTrace();
        }

        // FIXED: Use toDTO() helper instead of ModelMapper
        return toDTO(savedDescription);
    }

    @Override
    public ProblemDescriptionDTO updateDescription(ProblemDescriptionDTO problemDescriptionDTO,
                                                   Long problemDescriptionId) {
        ProblemDescription problemDescriptionFromDb = problemDescriptionRepository
                .findById(problemDescriptionId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "problemDescription", "problemDescriptionId", problemDescriptionId));

        Problem problem = problemRepository.findByProblemName(problemDescriptionDTO.getProblemName())
                .orElseThrow(() -> new ResourceNotFoundException(
                        "Problem", "problemName", problemDescriptionDTO.getProblemName()));

        problemDescriptionFromDb.setProblemStatement(problemDescriptionDTO.getProblemStatement());
        problemDescriptionFromDb.setConstraints(problemDescriptionDTO.getConstraints());
        problemDescriptionFromDb.setSampleInput(problemDescriptionDTO.getSampleInput());
        problemDescriptionFromDb.setSampleOutput(problemDescriptionDTO.getSampleOutput());
        problemDescriptionFromDb.setInputFormat(problemDescriptionDTO.getInputFormat());
        problemDescriptionFromDb.setProblem(problem);

        ProblemDescription updatedDescription = problemDescriptionRepository.save(problemDescriptionFromDb);

        // FIXED: Use toDTO() helper instead of ModelMapper
        return toDTO(updatedDescription);
    }

    @Override
    @Transactional
    public void deleteProblemDescription(Long problemDescriptionId) {
        ProblemDescription problemDescription = problemDescriptionRepository
                .findById(problemDescriptionId)
                .orElseThrow(() -> new ResourceNotFoundException(
                        "ProblemDescription", "problemDescriptionId", problemDescriptionId));

        // Delete from owning side (Problem)
        // Direct delete is ignored by Hibernate because Problem still holds the reference
        Problem problem = problemDescription.getProblem();
        problem.setProblemDescription(null);
        problemRepository.save(problem);
    }
}