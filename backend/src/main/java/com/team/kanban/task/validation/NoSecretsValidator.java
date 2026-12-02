package com.team.kanban.task.validation;

import jakarta.validation.ConstraintValidator;
import jakarta.validation.ConstraintValidatorContext;

public class NoSecretsValidator implements ConstraintValidator<NoSecrets, String> {
    @Override
    public boolean isValid(String value, ConstraintValidatorContext context) {
        return !SecretChecker.containsSecret(value);
    }
}
