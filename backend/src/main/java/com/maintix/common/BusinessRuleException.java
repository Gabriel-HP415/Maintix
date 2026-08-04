package com.maintix.common;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

/**
 * Thrown when a request is well-formed but violates a business rule that
 * isn't a structural validation failure (e.g. insufficient stock, illegal
 * state transition, deleting an entity with active references).
 */
@ResponseStatus(HttpStatus.UNPROCESSABLE_ENTITY)
public class BusinessRuleException extends RuntimeException {
    public BusinessRuleException(String message) { super(message); }
}
