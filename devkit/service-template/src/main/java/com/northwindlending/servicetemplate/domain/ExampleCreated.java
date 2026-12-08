package com.northwindlending.servicetemplate.domain;

import java.util.UUID;

/**
 * The fact that an example was created (INT-011: past tense).
 *
 * @param exampleId the identifier of the new example, also the message key (INT-013)
 * @param name its name
 */
public record ExampleCreated(UUID exampleId, String name) {

    /** The event type name. */
    public static final String TYPE = "ExampleCreated";

    /** The major version of the payload schema. */
    public static final int VERSION = 1;

    /** The event about a new example. */
    public static ExampleCreated of(Example example) {
        return new ExampleCreated(example.id(), example.name());
    }
}
