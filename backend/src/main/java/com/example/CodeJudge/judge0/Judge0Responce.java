package com.example.CodeJudge.judge0;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class Judge0Responce {
    @JsonProperty("stdout")
    private String stdout;

    @JsonProperty("stderr")
    private String stderr;

    @JsonProperty("compile_output")
    private String compileOutput;

    @JsonProperty("status")
    private Judge0Status status;

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Judge0Status {

        private int id;
        private String description;
    }
}
