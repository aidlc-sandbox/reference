package com.northwindlending.devkit.eventenvelope;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;

class EventEnvelopeCodecTest {

    record AssetCapitalised(String assetId, BigDecimal amount, String currency, LocalDate capitalisedOn) {}

    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-03-31T10:15:30Z"), ZoneOffset.UTC);
    private static final AssetCapitalised PAYLOAD =
            new AssetCapitalised("A-1", new BigDecimal("1200.00"), "EUR", LocalDate.parse("2026-03-31"));

    private final EventEnvelopeCodec codec = new EventEnvelopeCodec();
    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void shouldWriteTheSevenFieldsAndNothingElse() throws Exception {
        EventEnvelope<AssetCapitalised> envelope =
                EventEnvelope.create("AssetCapitalised", 1, "c-1", "asset-register", PAYLOAD, CLOCK);

        String text = codec.toJson(envelope);
        JsonNode json = mapper.readTree(text);

        List<String> names = new ArrayList<>();
        json.fieldNames().forEachRemaining(names::add);
        assertEquals(List.of("eventId", "type", "version", "correlationId", "occurredAt", "source", "payload"), names);
        assertEquals("2026-03-31T10:15:30Z", json.get("occurredAt").asText());
        assertEquals("2026-03-31", json.get("payload").get("capitalisedOn").asText());
        assertTrue(text.contains("\"amount\":1200.00"), text);
    }

    @Test
    void shouldReadBackWhatItWrote() {
        EventEnvelope<AssetCapitalised> envelope =
                EventEnvelope.create("AssetCapitalised", 1, "c-1", "asset-register", PAYLOAD, CLOCK);

        EventEnvelope<AssetCapitalised> read = codec.fromJson(codec.toJson(envelope), AssetCapitalised.class);

        assertEquals(envelope, read);
    }

    @Test
    void shouldIgnoreUnknownFieldsInsideThePayload() {
        String json = envelopeJson("\"payload\":{\"assetId\":\"A-1\",\"currency\":\"EUR\",\"addedLater\":true}");

        EventEnvelope<AssetCapitalised> read = codec.fromJson(json, AssetCapitalised.class);

        assertEquals("A-1", read.payload().assetId());
    }

    @Test
    void shouldRefuseAnExtraTopLevelField() {
        String json = envelopeJson("\"payload\":{},\"key\":\"A-1\"");

        EnvelopeFormatException e =
                assertThrows(EnvelopeFormatException.class, () -> codec.fromJson(json, AssetCapitalised.class));
        assertTrue(e.getMessage().contains("unexpected top-level field key"), e.getMessage());
    }

    @Test
    void shouldRefuseAMissingField() {
        String json = envelopeJson("\"payload\":{}").replace("\"source\":\"asset-register\",", "");

        EnvelopeFormatException e =
                assertThrows(EnvelopeFormatException.class, () -> codec.fromJson(json, AssetCapitalised.class));
        assertTrue(e.getMessage().contains("missing source"), e.getMessage());
    }

    @Test
    void shouldRefuseMalformedValues() {
        String badInstant = envelopeJson("\"payload\":{}").replace("2026-03-31T10:15:30Z", "yesterday");
        String badVersion = envelopeJson("\"payload\":{}").replace("\"version\":1", "\"version\":\"1\"");
        String badType = envelopeJson("\"payload\":{}").replace("AssetCapitalised", "asset_capitalised");

        for (String json : List.of(badInstant, badVersion, badType, "[]", "not json")) {
            assertThrows(EnvelopeFormatException.class, () -> codec.fromJson(json, AssetCapitalised.class), json);
        }
    }

    @Test
    void shouldRefuseAnInvalidEnvelope() {
        UUID id = UUID.randomUUID();
        Instant now = CLOCK.instant();
        assertThrows(
                IllegalArgumentException.class,
                () -> new EventEnvelope<>(id, "assetCapitalised", 1, "c", now, "s", PAYLOAD));
        assertThrows(
                IllegalArgumentException.class,
                () -> new EventEnvelope<>(id, "AssetCapitalised", 0, "c", now, "s", PAYLOAD));
        assertThrows(
                IllegalArgumentException.class,
                () -> new EventEnvelope<>(id, "AssetCapitalised", 1, " ", now, "s", PAYLOAD));
        assertThrows(
                IllegalArgumentException.class,
                () -> new EventEnvelope<>(id, "AssetCapitalised", 1, "c", now, "Asset", PAYLOAD));
        assertThrows(
                NullPointerException.class,
                () -> new EventEnvelope<>(id, "AssetCapitalised", 1, "c", null, "s", PAYLOAD));
        assertThrows(
                NullPointerException.class, () -> new EventEnvelope<>(id, "AssetCapitalised", 1, "c", now, "s", null));
    }

    private static String envelopeJson(String payload) {
        return "{\"eventId\":\"" + UUID.randomUUID() + "\",\"type\":\"AssetCapitalised\",\"version\":1,"
                + "\"correlationId\":\"c-1\",\"occurredAt\":\"2026-03-31T10:15:30Z\",\"source\":\"asset-register\","
                + payload + "}";
    }
}
