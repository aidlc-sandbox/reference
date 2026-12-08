package com.northwindlending.devkit.errormodel;

/**
 * One failing field of a validation error.
 *
 * @param field the JSON property path of the field, in camelCase, for example {@code acquisitionCost.amount}
 * @param message why the value is refused, for the caller
 */
public record FieldError(String field, String message) {

    /** Validates that both members are present. */
    public FieldError {
        if (field == null || field.isBlank()) {
            throw new IllegalArgumentException("field is required");
        }
        if (message == null || message.isBlank()) {
            throw new IllegalArgumentException("message is required");
        }
    }
}
