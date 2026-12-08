package com.northwindlending.devkit.eventenvelope;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.DeserializationFeature;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.databind.SerializationFeature;
import com.fasterxml.jackson.databind.cfg.JsonNodeFeature;
import com.fasterxml.jackson.databind.node.ObjectNode;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import java.time.Instant;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.List;
import java.util.Set;
import java.util.UUID;

/**
 * Writes an {@link EventEnvelope} as the JSON value of a Kafka message, and reads one back.
 *
 * <p>Reading refuses a message whose top level misses a field or holds another one (INT-010), and ignores unknown
 * fields inside the payload (INT-015). Instants are ISO 8601 in UTC with a {@code Z} suffix (INT-005), and decimal
 * numbers keep their scale, so an amount keeps the minor units of its currency (COD-006).
 */
public final class EventEnvelopeCodec {

    private static final List<String> FIELDS =
            List.of("eventId", "type", "version", "correlationId", "occurredAt", "source", "payload");

    private final ObjectMapper mapper;

    /** A codec with its own mapper, which writes dates as ISO 8601 text. */
    public EventEnvelopeCodec() {
        this(new ObjectMapper());
    }

    /** A codec that writes and reads payloads like {@code mapper}, which it copies and never changes. */
    public EventEnvelopeCodec(ObjectMapper mapper) {
        this.mapper = mapper.copy()
                .registerModule(new JavaTimeModule())
                .disable(SerializationFeature.WRITE_DATES_AS_TIMESTAMPS)
                .disable(DeserializationFeature.FAIL_ON_UNKNOWN_PROPERTIES)
                .enable(DeserializationFeature.USE_BIG_DECIMAL_FOR_FLOATS)
                .configure(JsonNodeFeature.STRIP_TRAILING_BIGDECIMAL_ZEROES, false);
    }

    /** Returns the JSON text of the envelope. */
    public String toJson(EventEnvelope<?> envelope) {
        ObjectNode node = mapper.createObjectNode();
        node.put("eventId", envelope.eventId().toString());
        node.put("type", envelope.type());
        node.put("version", envelope.version());
        node.put("correlationId", envelope.correlationId());
        node.put("occurredAt", envelope.occurredAt().toString());
        node.put("source", envelope.source());
        node.set("payload", mapper.valueToTree(envelope.payload()));
        try {
            return mapper.writeValueAsString(node);
        } catch (JsonProcessingException e) {
            throw new EnvelopeFormatException("the envelope cannot be written as JSON", e);
        }
    }

    /**
     * Reads the JSON text of an envelope whose payload is a {@code payloadType}.
     *
     * @throws EnvelopeFormatException when the text is not a valid envelope
     */
    public <T> EventEnvelope<T> fromJson(String json, Class<T> payloadType) {
        JsonNode node = parse(json);
        checkFields(node);
        try {
            return new EventEnvelope<>(
                    UUID.fromString(text(node, "eventId")),
                    text(node, "type"),
                    version(node),
                    text(node, "correlationId"),
                    Instant.parse(text(node, "occurredAt")),
                    text(node, "source"),
                    mapper.treeToValue(node.get("payload"), payloadType));
        } catch (JsonProcessingException | IllegalArgumentException | DateTimeParseException e) {
            throw new EnvelopeFormatException("the envelope is not valid: " + e.getMessage(), e);
        }
    }

    private JsonNode parse(String json) {
        try {
            JsonNode node = mapper.readTree(json);
            if (node == null || !node.isObject()) {
                throw new EnvelopeFormatException("the message value is not a JSON object", null);
            }
            return node;
        } catch (JsonProcessingException e) {
            throw new EnvelopeFormatException("the message value is not JSON", e);
        }
    }

    private static void checkFields(JsonNode node) {
        List<String> problems = new ArrayList<>();
        for (String field : FIELDS) {
            if (!node.hasNonNull(field)) {
                problems.add("missing " + field);
            }
        }
        Set<String> known = Set.copyOf(FIELDS);
        node.fieldNames().forEachRemaining(name -> {
            if (!known.contains(name)) {
                problems.add("unexpected top-level field " + name);
            }
        });
        if (!problems.isEmpty()) {
            throw new EnvelopeFormatException("the envelope is not valid: " + String.join("; ", problems), null);
        }
    }

    private static String text(JsonNode node, String field) {
        JsonNode value = node.get(field);
        if (!value.isTextual()) {
            throw new IllegalArgumentException(field + " is not a string");
        }
        return value.asText();
    }

    private static int version(JsonNode node) {
        JsonNode value = node.get("version");
        if (!value.isInt()) {
            throw new IllegalArgumentException("version is not an integer");
        }
        return value.asInt();
    }
}
