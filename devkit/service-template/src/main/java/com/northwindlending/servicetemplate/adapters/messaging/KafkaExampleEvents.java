package com.northwindlending.servicetemplate.adapters.messaging;

import com.northwindlending.devkit.eventenvelope.EventEnvelope;
import com.northwindlending.devkit.eventenvelope.EventEnvelopeCodec;
import com.northwindlending.servicetemplate.application.ExampleEvents;
import com.northwindlending.servicetemplate.domain.ExampleCreated;
import io.smallrye.reactive.messaging.kafka.Record;
import jakarta.enterprise.context.ApplicationScoped;
import java.time.Clock;
import org.eclipse.microprofile.config.inject.ConfigProperty;
import org.eclipse.microprofile.reactive.messaging.Channel;
import org.eclipse.microprofile.reactive.messaging.Emitter;

/**
 * Publishes the facts of the service on its topic, in the envelope of {@code event-envelope} (INT-010), keyed by the
 * aggregate's identifier (INT-013).
 */
@ApplicationScoped
public class KafkaExampleEvents implements ExampleEvents {

    private final Emitter<Record<String, String>> emitter;
    private final EventEnvelopeCodec codec;
    private final Clock clock;
    private final String source;

    KafkaExampleEvents(
            @Channel("example-events") Emitter<Record<String, String>> emitter,
            Clock clock,
            @ConfigProperty(name = "quarkus.application.name") String source) {
        this.emitter = emitter;
        this.codec = new EventEnvelopeCodec();
        this.clock = clock;
        this.source = source;
    }

    @Override
    public void created(ExampleCreated event, String correlationId) {
        EventEnvelope<ExampleCreated> envelope =
                EventEnvelope.create(ExampleCreated.TYPE, ExampleCreated.VERSION, correlationId, source, event, clock);
        emitter.send(Record.of(event.exampleId().toString(), codec.toJson(envelope)));
    }
}
