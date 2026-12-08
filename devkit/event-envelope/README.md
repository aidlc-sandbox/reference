# event-envelope

The envelope of every Kafka message value (INT-010, TEC-011): `eventId`, `type`, `version`,
`correlationId`, `occurredAt`, `source` and `payload`, all mandatory, and nothing else.

- `EventEnvelope.create(type, version, correlationId, source, payload, clock)` makes the
  envelope of a new event, with a random `eventId`.
- `EventEnvelopeCodec.toJson(envelope)` writes the message value; instants are ISO 8601 UTC and
  decimal amounts keep their scale (INT-005, COD-006).
- `EventEnvelopeCodec.fromJson(json, payloadType)` reads it back. It refuses a missing or extra
  top-level field with `EnvelopeFormatException`, and ignores unknown fields in the payload
  (INT-015).

The message key is the aggregate's identifier (INT-013); see `KafkaExampleEvents` in
`service-template`.

Build and install: `./mvnw install`. Coordinates: `com.northwindlending.devkit:event-envelope:1.0.0`.
