package com.team.kanban.task.validation;

import java.util.List;
import java.util.regex.Pattern;

public final class SecretChecker {
    private static final List<Pattern> SECRET_PATTERNS = List.of(
            // AI providers
            Pattern.compile("\\bsk-ant-[0-9a-zA-Z_-]{20,}"),           // Anthropic (Claude)
            Pattern.compile("\\bsk-(proj-)?[0-9a-zA-Z_-]{20,}"),       // OpenAI (ChatGPT)
            Pattern.compile("AIza[0-9A-Za-z_-]{35}"),               // Google (Gemini)

            // Code hosting
            Pattern.compile("gh[pousr]_[0-9a-zA-Z]{36}"),           // GitHub tokens
            Pattern.compile("github_pat_[0-9a-zA-Z_]{82}"),         // GitHub fine-grained token
            Pattern.compile("glpat-[0-9a-zA-Z_-]{20}"),             // GitLab personal access token

            // Private keys
            Pattern.compile("-----BEGIN [A-Z ]*PRIVATE KEY-----")   // PEM private key block
    );

    private SecretChecker() {
    }

    public static boolean containsSecret(String text) {
        if (text == null) {
            return false;
        }
        return SECRET_PATTERNS.stream().anyMatch(pattern -> pattern.matcher(text).find());
    }
}
