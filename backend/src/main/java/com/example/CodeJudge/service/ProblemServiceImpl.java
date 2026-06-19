package com.example.CodeJudge.service;

import com.example.CodeJudge.execptions.APIException;
import com.example.CodeJudge.execptions.ResourceNotFoundException;
import com.example.CodeJudge.model.Category;
import com.example.CodeJudge.model.Favourite;
import com.example.CodeJudge.model.Problem;
import com.example.CodeJudge.model.User;
import com.example.CodeJudge.modelDTOs.ProblemDTO;
import com.example.CodeJudge.modelDTOs.ProblemResponce;
import com.example.CodeJudge.repositories.FavouriteRepository;
import com.example.CodeJudge.repositories.ProblemRepository;
import com.example.CodeJudge.repositories.UserRepository;
import com.example.CodeJudge.repositories.CategoryRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.InvalidParameterException;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

@Service
public class ProblemServiceImpl implements ProblemService {

    @Autowired
    private ProblemRepository problemRepository;

    @Autowired
    private CategoryRepository categoryRepository;

    @Autowired
    private FavouriteRepository favouriteRepository;

    @Autowired
    private UserRepository userRepository;

    // FIXED: Single helper method to map Problem → ProblemDTO everywhere
    // ModelMapper was breaking because ProblemDTO has categoryName (String)
    // but Problem entity has category (Category object) — ModelMapper can't bridge this
    private ProblemDTO toDTO(Problem problem) {
        return new ProblemDTO(
                problem.getProblemId(),
                problem.getProblemName(),
                problem.getDifficulty(),
                problem.getCategory() != null ? problem.getCategory().getCategoryName() : null
        );
    }

    @Override
    public ProblemDTO addProblem(Long categoryId, ProblemDTO problemDTO) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Category", "categoryId", categoryId));

        // Check if problem with same name already exists in this category
        boolean isProblemNotPresent = true;
        List<Problem> problems = category.getProblems();
        for (Problem value : problems) {
            if (value.getProblemName().equals(problemDTO.getProblemName())) {
                isProblemNotPresent = false;
                break;
            }
        }

        if (isProblemNotPresent) {
            // FIXED: Manual mapping instead of ModelMapper
            // ModelMapper was trying to map categoryName (String) → Category (object) — fails
            Problem problem = new Problem();
            problem.setProblemName(problemDTO.getProblemName());
            problem.setDifficulty(problemDTO.getDifficulty());
            problem.setCategory(category);

            Problem savedProblem = problemRepository.save(problem);

            // FIXED: Use toDTO() helper instead of ModelMapper
            return toDTO(savedProblem);
        } else {
            throw new APIException("Problem already exists!");
        }
    }

    @Override
    public ProblemResponce getProblems(Long categoryId, String difficulty, Integer pageNumber,
                                       Integer pageSize, String sortBy, String sortOrder) {

        if (difficulty != null && !Arrays.asList("EASY", "MEDIUM", "HARD")
                .contains(difficulty.toUpperCase())) {
            throw new InvalidParameterException("Difficulty must be EASY, MEDIUM or HARD");
        }

        Category category = null;
        if (categoryId != null) {
            category = categoryRepository.findById(categoryId)
                    .orElseThrow(() -> new ResourceNotFoundException("Category", "id", categoryId));
        }

        List<String> allowedSortFields = Arrays.asList("problemId", "problemName", "difficulty");
        if (sortBy == null || !allowedSortFields.contains(sortBy)) {
            sortBy = "problemId";
        }
        if (sortOrder == null || (!sortOrder.equalsIgnoreCase("asc")
                && !sortOrder.equalsIgnoreCase("desc"))) {
            sortOrder = "asc";
        }

        Sort sortByAndOrder = sortOrder.equalsIgnoreCase("asc")
                ? Sort.by(sortBy).ascending()
                : Sort.by(sortBy).descending();

        Pageable pageable = PageRequest.of(pageNumber, pageSize, sortByAndOrder);
        Page<Problem> problemsPage;

        if (category != null && difficulty != null) {
            problemsPage = problemRepository.findByCategoryAndDifficultyIgnoreCase(category, difficulty, pageable);
        } else if (category != null) {
            problemsPage = problemRepository.findByCategory(category, pageable);
        } else if (difficulty != null) {
            problemsPage = problemRepository.findByDifficultyIgnoreCase(difficulty, pageable);
        } else {
            problemsPage = problemRepository.findAll(pageable);
        }

        // FIXED: Use toDTO() helper — no ModelMapper, no infinite recursion
        List<ProblemDTO> problemDTOS = problemsPage.getContent()
                .stream()
                .map(this::toDTO)
                .toList();

        ProblemResponce problemResponce = new ProblemResponce();
        problemResponce.setProblemDTOS(problemDTOS);
        problemResponce.setPageNumber(problemsPage.getNumber());
        problemResponce.setPageSize(problemsPage.getSize());
        problemResponce.setTotalElements(problemsPage.getTotalElements());
        problemResponce.setTotalPages(problemsPage.getTotalPages());
        problemResponce.setLastPage(problemsPage.isLast());

        return problemResponce;
    }

    @Override
    @Transactional(readOnly = true)
    public ProblemResponce getAllUserFavourites(Long userId, Integer pageNumber, Integer pageSize,
                                                String sortBy, String sortOrder) {

        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("user", "userId", userId));

        // FIXED: Use unsorted pageable — sorting through Favourite → Problem causes
        // "Could not resolve attribute 'problemId' of Favourite" error
        // Hibernate tries to apply sort on Favourite entity, not on Problem entity
        Pageable pageDetails = PageRequest.of(pageNumber, pageSize, Sort.unsorted());

        Page<Problem> problemPage = favouriteRepository.findProblemsByUser(user, pageDetails);

        List<ProblemDTO> problemDTOS = problemPage.getContent()
                .stream()
                .map(this::toDTO)
                .toList();

        ProblemResponce problemResponce = new ProblemResponce();
        problemResponce.setProblemDTOS(problemDTOS);
        problemResponce.setTotalElements(problemPage.getTotalElements());
        problemResponce.setTotalPages(problemPage.getTotalPages());
        problemResponce.setPageNumber(problemPage.getNumber());
        problemResponce.setPageSize(problemPage.getSize());
        problemResponce.setLastPage(problemPage.isLast());

        return problemResponce;
    }

    @Override
    @Transactional
    public boolean toggleFavorite(Long userId, Long problemId) {
        if (!userRepository.existsById(userId)) {
            throw new ResourceNotFoundException("User", "id", userId);
        }
        if (!problemRepository.existsById(problemId)) {
            throw new ResourceNotFoundException("Problem", "id", problemId);
        }

        User user = userRepository.getReferenceById(userId);
        Problem problem = problemRepository.getReferenceById(problemId);

        Optional<Favourite> existing = favouriteRepository.findByUserAndProblem(user, problem);
        if (existing.isPresent()) {
            favouriteRepository.delete(existing.get());
            return false;
        } else {
            Favourite favourite = new Favourite();
            favourite.setUser(user);
            favourite.setProblem(problem);
            favouriteRepository.save(favourite);
            return true;
        }
    }

    @Override
    public ProblemResponce getAllProblems(Integer pageNumber, Integer pageSize,
                                          String sortBy, String sortOrder) {
        Sort sortByAndOrder = sortOrder.equalsIgnoreCase("asc")
                ? Sort.by(sortBy).ascending()
                : Sort.by(sortBy).descending();

        Pageable pageDetails = PageRequest.of(pageNumber, pageSize, sortByAndOrder);
        Page<Problem> pageProblems = problemRepository.findAll(pageDetails);

        // FIXED: Use toDTO() helper instead of ModelMapper
        List<ProblemDTO> problemDTOS = pageProblems.getContent()
                .stream()
                .map(this::toDTO)
                .toList();

        ProblemResponce problemResponce = new ProblemResponce();
        problemResponce.setProblemDTOS(problemDTOS);
        problemResponce.setPageNumber(pageProblems.getNumber());
        problemResponce.setPageSize(pageProblems.getSize());
        problemResponce.setTotalElements(pageProblems.getTotalElements());
        problemResponce.setTotalPages(pageProblems.getTotalPages());
        problemResponce.setLastPage(pageProblems.isLast());
        return problemResponce;
    }

    @Override
    public ProblemResponce searchByCategory(Long categoryId, Integer pageNumber, Integer pageSize,
                                            String sortBy, String sortOrder) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() ->
                        new ResourceNotFoundException("Category", "categoryId", categoryId));

        Sort sortByAndOrder = sortOrder.equalsIgnoreCase("asc")
                ? Sort.by(sortBy).ascending()
                : Sort.by(sortBy).descending();

        Pageable pageDetails = PageRequest.of(pageNumber, pageSize, sortByAndOrder);
        Page<Problem> pageProblems = problemRepository
                .findByCategoryOrderByDifficultyAsc(category, pageDetails);

        List<Problem> problems = pageProblems.getContent();
        if (problems.isEmpty()) {
            throw new APIException(category.getCategoryName() + " category does not have any problems");
        }

        // FIXED: Use toDTO() helper instead of ModelMapper
        List<ProblemDTO> problemDTOS = problems.stream().map(this::toDTO).toList();

        ProblemResponce problemResponce = new ProblemResponce();
        problemResponce.setProblemDTOS(problemDTOS);
        problemResponce.setPageSize(pageProblems.getSize());
        problemResponce.setTotalElements(pageProblems.getTotalElements());
        problemResponce.setTotalPages(pageProblems.getTotalPages());
        problemResponce.setLastPage(pageProblems.isLast());
        return problemResponce;
    }

    @Override
    public ProblemResponce searchProblemByKeyword(String keyword, Integer pageNumber, Integer pageSize,
                                                  String sortBy, String sortOrder) {
        Sort sortByAndOrder = sortOrder.equalsIgnoreCase("asc")
                ? Sort.by(sortBy).ascending()
                : Sort.by(sortBy).descending();

        Pageable pageDetails = PageRequest.of(pageNumber, pageSize, sortByAndOrder);
        Page<Problem> pageProblems = problemRepository
                .findByProblemNameLikeIgnoreCase('%' + keyword + '%', pageDetails);

        List<Problem> problems = pageProblems.getContent();
        if (problems.isEmpty()) {
            throw new APIException("Problems not found with keyword: " + keyword);
        }

        // FIXED: Use toDTO() helper instead of ModelMapper
        List<ProblemDTO> problemDTOS = problems.stream().map(this::toDTO).toList();

        ProblemResponce problemResponce = new ProblemResponce();
        problemResponce.setProblemDTOS(problemDTOS);
        problemResponce.setPageSize(pageProblems.getSize());
        problemResponce.setTotalElements(pageProblems.getTotalElements());
        problemResponce.setTotalPages(pageProblems.getTotalPages());
        problemResponce.setLastPage(pageProblems.isLast());
        return problemResponce;
    }

    @Override
    public ProblemDTO updateProblem(Long problemId, ProblemDTO problemDTO) {
        Problem problemFromDb = problemRepository.findById(problemId)
                .orElseThrow(() -> new ResourceNotFoundException("Problem", "problemId", problemId));

        // FIXED: Manual update — ModelMapper was setting category to null
        // because ProblemDTO has categoryName (String) not Category (object)
        problemFromDb.setProblemName(problemDTO.getProblemName());
        problemFromDb.setDifficulty(problemDTO.getDifficulty());

        // Only update category if categoryName is provided
        if (problemDTO.getCategoryName() != null) {
            Category category = categoryRepository.findByCategoryName(problemDTO.getCategoryName())
                    .orElseThrow(() -> new ResourceNotFoundException(
                            "Category", "categoryName", problemDTO.getCategoryName()));
            problemFromDb.setCategory(category);
        }

        Problem savedProblem = problemRepository.save(problemFromDb);

        // FIXED: Use toDTO() helper instead of ModelMapper
        return toDTO(savedProblem);
    }

    @Override
    public ProblemDTO deleteProblem(Long problemId) {
        Problem problem = problemRepository.findById(problemId)
                .orElseThrow(() -> new ResourceNotFoundException("Problem", "problemId", problemId));

        problemRepository.delete(problem);

        // FIXED: Use toDTO() helper instead of ModelMapper
        return toDTO(problem);
    }
}