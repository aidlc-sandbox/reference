package com.northwindlending.servicetemplate.domain;

import java.util.UUID;

/** No example has the requested identifier. */
public class ExampleNotFoundException extends NotFoundException {

    /** Creates the exception for the identifier that was not found. */
    public ExampleNotFoundException(UUID id) {
        super("EXAMPLE_NOT_FOUND", "No example has the identifier " + id + ".");
    }
}
