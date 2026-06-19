package com.example.CodeJudge.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

@Entity
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Submission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(columnDefinition = "TEXT", nullable = false)
    private String code;

    // FIXED: Was @Column(insertable=false, updatable=false)
    // which means it was NEVER written to DB even when you called setSubmissionTime()
    // @CreationTimestamp tells Hibernate to automatically set this on insert
    // updatable = false means it cannot be changed after creation — correct behavior
    @CreationTimestamp
    @Column(name = "submission_time", updatable = false)
    private LocalDateTime submissionTime;

    private boolean isAccepted;

    // ADDED: Store the language used in submission
    // Without this, submission history has no language info
    private String language;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "user_id", nullable = false)
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "problem_id", nullable = false)
    private Problem problem;
}