package com.northwindlending.servicetemplate.domain;

/** A value of an example that breaks a rule; it names the field. */
public class InvalidExampleException extends InvalidValueException {

    /** Creates the exception for the failing field and the reason. */
    public InvalidExampleException(String field, String message) {
        super("EXAMPLE_INVALID", field, message);
    }
}
