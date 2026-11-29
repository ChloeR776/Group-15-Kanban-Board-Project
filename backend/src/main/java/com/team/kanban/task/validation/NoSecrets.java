package com.team.kanban.task.validation;

import jakarta.validation.Constraint;
import jakarta.validation.Payload;

import java.lang.annotation.ElementType;
import java.lang.annotation.Retention;
import java.lang.annotation.RetentionPolicy;
import java.lang.annotation.Target;

@Constraint(validatedBy = NoSecretsValidator.class)
@Target({ElementType.FIELD, ElementType.PARAMETER})
@Retention(RetentionPolicy.RUNTIME)
public @interface NoSecrets {
    String message() default "Potential secret detected. Don't store secrets in tasks. Keep them in your .env file instead.";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
