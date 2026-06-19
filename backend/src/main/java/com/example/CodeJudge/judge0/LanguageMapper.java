package com.example.CodeJudge.judge0;

import java.util.HashMap;
import java.util.Map;

public class LanguageMapper {

    private static final Map<String, Integer> map = new HashMap<>();

    static {
        map.put("java", 62);
        map.put("python", 71);
        map.put("cpp", 54);
        map.put("c", 50);
        map.put("javascript", 63);
    }

    public static Integer getLanguageId(String lang) {
        // FIXED: null safety — if lang is null, default to java instead of crashing
        if (lang == null || lang.isBlank()) {
            return 62; // default to Java
        }
        return map.getOrDefault(lang.toLowerCase().trim(), 62);
    }
}
