package com.example.CodeJudge.modelDTOs;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class SubmissionDTO {
    private Long submissionId;
    private String problemName;
    // FIXED: Changed from Boolean to boolean (primitive)
    // Lombok generates isAccepted() getter for primitive boolean
    // Jackson correctly serializes it as "isAccepted" in JSON
    // Boolean (wrapper) with 'is' prefix causes null mapping issues with ModelMapper
    private boolean accepted;
    private String language;
    private LocalDateTime submissionTime;
    // ADDED: username so problem page submissions show who submitted
    private String username;
}