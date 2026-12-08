package com.northwindlending.devkit.eventenvelope;

import java.time.Clock;
import java.time.Instant;
import java.util.Objects;
import java.util.UUID;
import java.util.regex.Pattern;

/**
 * The envelope of every Kafka message value (INT-010): seven mandatory fields and nothing else.
 *
 * <p>Build one with {@link #create} and turn it into JSON, and back, with {@link EventEnvelopeCodec}.
 *
 * @param eventId unique per message; consumers are idempotent on it (INT-014)
 * @param type the event type name in PascalCase: past tense for a fact, ending in {@code Requested} for a command
 * @param version the major version of the payload schema, from 1
 * @param correlationId the identifier of the business operation (INT-007)
 * @param occurredAt when the event occurred
 * @param source the name of the producing microservice
 * @param payload the event body
 * @param <T> the type of the payload
 */
public record EventEnvelope<T>(
        UUID eventId, String type, int version, String correlationId, Instant occurredAt, String source, T payload) {

    private static final Pattern TYPE = Pattern.compile("[A-Z][a-z0-9]+([A-Z][a-z0-9]+)*");
    private static final Pattern SOURCE = Pattern.compile("[a-z][a-z0-9]*(-[a-z0-9]+)*");

    /** Validates every field. */
    public EventEnvelope {
        Objects.requireNonNull(eventId, "eventId");
        if (type == null || !TYPE.matcher(type).matches()) {
            throw new IllegalArgumentException("type " + type + " is not a PascalCase event type name");
        }
        if (version < 1) {
            throw new IllegalArgumentException("version " + version + " is not a major version");
        }
        if (correlationId == null || correlationId.isBlank()) {
            throw new IllegalArgumentException("correlationId is required");
        }
        Objects.requireNonNull(occurredAt, "occurredAt");
        if (source == null || !SOURCE.matcher(source).matches()) {
            throw new IllegalArgumentException("source " + source + " is not a microservice name in kebab-case");
        }
        Objects.requireNonNull(payload, "payload");
    }

    /** Creates the envelope of a new event, with a random {@code eventId} and {@code occurredAt} from the clock. */
    public static <T> EventEnvelope<T> create(
            String type, int version, String correlationId, String source, T payload, Clock clock) {
        return new EventEnvelope<>(UUID.randomUUID(), type, version, correlationId, clock.instant(), source, payload);
    }
}
