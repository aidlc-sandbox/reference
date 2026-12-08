package com.northwindlending.devkit.errormodel;

import com.fasterxml.jackson.annotation.JsonInclude;
import java.net.URI;
import java.util.List;
import java.util.Objects;

/**
 * An error response of a REST interface: a problem details document of RFC 9457 (INT-006).
 *
 * <p>Serialize it with the media type {@link #MEDIA_TYPE}. It carries no stack trace and no internal identifier, by
 * construction: only the members below exist. Empty members are left out of the JSON.
 *
 * @param type a stable URI per error kind, built from a stable error code by {@link #of}
 * @param title a short summary of the error kind, the same for every occurrence
 * @param status the HTTP status code, from 400 to 599
 * @param detail an explanation of this occurrence, for the caller
 * @param instance the URI of the request that failed, when known
 * @param errors the failing fields of a validation error, empty otherwise
 */
@JsonInclude(JsonInclude.Include.NON_EMPTY)
public record Problem(URI type, String title, int status, String detail, URI instance, List<FieldError> errors) {

    /** The media type of every error response. */
    public static final String MEDIA_TYPE = "application/problem+json";

    /** The error code of a validation error. */
    public static final String VALIDATION_FAILED = "VALIDATION_FAILED";

    /** Validates the members and makes the list of errors unmodifiable. */
    public Problem {
        Objects.requireNonNull(type, "type");
        if (title == null || title.isBlank()) {
            throw new IllegalArgumentException("title is required");
        }
        if (status < 400 || status > 599) {
            throw new IllegalArgumentException("status " + status + " is not an error status");
        }
        errors = errors == null ? List.of() : List.copyOf(errors);
    }

    /**
     * Builds the problem of one error kind.
     *
     * @param code the stable error code, in UPPER_SNAKE_CASE, for example {@code ASSET_NOT_FOUND}
     */
    public static Problem of(String code, String title, int status, String detail) {
        return new Problem(ProblemTypes.of(code), title, status, detail, null, List.of());
    }

    /** Builds a validation error (status 400) that lists the failing fields. */
    public static Problem validation(String detail, List<FieldError> errors) {
        if (errors == null || errors.isEmpty()) {
            throw new IllegalArgumentException("a validation error lists at least one failing field");
        }
        return new Problem(ProblemTypes.of(VALIDATION_FAILED), "Validation failed", 400, detail, null, errors);
    }

    /** Returns the same problem for the request at {@code instance}. */
    public Problem withInstance(URI instance) {
        return new Problem(type, title, status, detail, instance, errors);
    }
}
