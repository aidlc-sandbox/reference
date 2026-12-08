package com.northwindlending.devkit.eventenvelope;

/** A Kafka message value that is not a valid event envelope (INT-010). Consumers send it to the dead-letter topic. */
public class EnvelopeFormatException extends RuntimeException {

    /** Creates the exception with the reason and, when there is one, its cause. */
    public EnvelopeFormatException(String message, Throwable cause) {
        super(message, cause);
    }
}
