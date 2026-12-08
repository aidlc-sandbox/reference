package com.northwindlending.servicetemplate.domain;

import java.util.Objects;
import java.util.UUID;

/**
 * The aggregate of the template, to be replaced by the service's own. It shows a value validated in the constructor
 * (COD-004) that throws a {@link DomainException} with a stable code (COD-010).
 *
 * @param id the identifier
 * @param name a name of 1 to 100 characters, not blank
 */
public record Example(UUID id, String name) {

    /** The longest name accepted. */
    public static final int NAME_MAX_LENGTH = 100;

    /** Validates the name. */
    public Example {
        Objects.requireNonNull(id, "id");
        if (name == null || name.isBlank()) {
            throw new InvalidExampleException("name", "The name is blank.");
        }
        if (name.length() > NAME_MAX_LENGTH) {
            throw new InvalidExampleException("name", "The name is longer than " + NAME_MAX_LENGTH + " characters.");
        }
    }

    /** Creates a new example with a fresh identifier. */
    public static Example create(String name) {
        return new Example(UUID.randomUUID(), name);
    }
}
