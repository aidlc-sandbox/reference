package com.northwindlending.servicetemplate.domain;

/** A value of an example that breaks a rule; it names the field. */
public class InvalidExampleException extends DomainException {

    private final String field;

    /** Creates the exception for the failing field and the reason. */
    public InvalidExampleException(String field, String message) {
        super("EXAMPLE_INVALID", message);
        this.field = field;
    }

    /** The JSON property that holds the refused value. */
    public String field() {
        return field;
    }
}
