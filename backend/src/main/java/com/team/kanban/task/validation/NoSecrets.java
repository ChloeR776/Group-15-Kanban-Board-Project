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
    String message() default "A potential secret has been detected. Don't store secrets in tasks. Instead, refer to them by name and store them in your .env file.";

    Class<?>[] groups() default {};

    Class<? extends Payload>[] payload() default {};
}
