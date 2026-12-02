package com.team.kanban.task.validation;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.MethodSource;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.stream.Stream;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

public class SecretCheckerTest {

    private static Stream<String> fakeSecrets() {
        return Stream.of("sk-ant-" + "a".repeat(20), // Anthropic
                "sk-proj-" + "a".repeat(20), // OpenAI
                "AIza" + "a".repeat(35), // Google Gemini
                "ghp_" + "a".repeat(36), // GitHub token
                "github_pat_" + "a".repeat(82), // GitHub fine-grained token
                "glpat-" + "a".repeat(20), // GitLab token
                "-----BEGIN RSA PRIVATE KEY-----", // Private key
                "my token is ghp_" + "a".repeat(36) + " please fix" // Secret inside a sentence
        );
    }

    @ParameterizedTest
    @MethodSource("fakeSecrets")
    void identifySecrets(String text) {
        assertTrue(SecretChecker.containsSecret(text));
    }

    @ParameterizedTest
    @ValueSource(strings = {"Fix validation error", "ghp-123", "task-board-drag-and-drop-feature-redesign", ""})
    void ignoreNormalText(String text) {
        assertFalse(SecretChecker.containsSecret(text));
    }


}
