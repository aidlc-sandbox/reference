package com.northwindlending.servicetemplate.adapters.messaging;

import static io.restassured.RestAssured.given;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.fail;

import com.northwindlending.devkit.eventenvelope.EventEnvelope;
import com.northwindlending.devkit.eventenvelope.EventEnvelopeCodec;
import com.northwindlending.servicetemplate.domain.ExampleCreated;
import io.quarkus.test.common.QuarkusTestResource;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.kafka.InjectKafkaCompanion;
import io.quarkus.test.kafka.KafkaCompanionResource;
import io.restassured.http.ContentType;
import io.smallrye.reactive.messaging.kafka.companion.ConsumerTask;
import io.smallrye.reactive.messaging.kafka.companion.KafkaCompanion;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;
import org.apache.kafka.clients.consumer.ConsumerRecord;
import org.junit.jupiter.api.Test;

/** One integration test per produced topic, against Kafka from Dev Services (DEL-006). */
@QuarkusTest
@QuarkusTestResource(KafkaCompanionResource.class)
class KafkaExampleEventsIT {

    private static final String TOPIC = "examples.example-events.v1";

    @InjectKafkaCompanion
    KafkaCompanion companion;

    @Test
    void shouldPublishAnEnvelopeKeyedByTheExampleWhenAnExampleIsCreated() {
        try (ConsumerTask<String, String> records =
                companion.consumeStrings().withOffsetReset("earliest").fromTopics(TOPIC)) {
            String id = given().contentType(ContentType.JSON)
                    .header("X-Correlation-Id", "c-kafka")
                    .body("{\"name\":\"Published\"}")
                    .when()
                    .post("/v1/examples")
                    .then()
                    .statusCode(201)
                    .extract()
                    .path("id");

            ConsumerRecord<String, String> record = awaitRecordKeyed(records, id);
            EventEnvelope<ExampleCreated> envelope =
                    new EventEnvelopeCodec().fromJson(record.value(), ExampleCreated.class);

            assertEquals("ExampleCreated", envelope.type());
            assertEquals(1, envelope.version());
            assertEquals("c-kafka", envelope.correlationId());
            assertEquals("service-template", envelope.source());
            assertEquals(new ExampleCreated(UUID.fromString(id), "Published"), envelope.payload());
        }
    }

    // Other tests create examples too, so the topic may hold records of theirs: wait for the one of this test.
    private static ConsumerRecord<String, String> awaitRecordKeyed(ConsumerTask<String, String> records, String key) {
        Instant deadline = Instant.now().plus(Duration.ofSeconds(60));
        while (Instant.now().isBefore(deadline)) {
            Optional<ConsumerRecord<String, String>> found =
                    records.stream().filter(r -> key.equals(r.key())).findFirst();
            if (found.isPresent()) {
                return found.get();
            }
            try {
                records.awaitNextRecord(Duration.ofSeconds(1));
            } catch (AssertionError noRecordYet) {
                // Look again until the deadline.
            }
        }
        return fail("no record keyed " + key + " on " + TOPIC);
    }
}
