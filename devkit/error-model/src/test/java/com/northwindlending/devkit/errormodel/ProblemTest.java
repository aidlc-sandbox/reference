package com.northwindlending.devkit.errormodel;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import java.net.URI;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.Test;

class ProblemTest {

    private final ObjectMapper mapper = new ObjectMapper();

    @Test
    void shouldDeriveTheTypeFromTheErrorCode() {
        Problem problem = Problem.of("ASSET_NOT_FOUND", "Asset not found", 404, "No asset A-1.");

        assertEquals(URI.create("https://problems.northwind-lending.example/asset-not-found"), problem.type());
    }

    @Test
    void shouldRefuseAnErrorCodeThatIsNotUpperSnakeCase() {
        assertThrows(IllegalArgumentException.class, () -> ProblemTypes.of("asset-not-found"));
        assertThrows(IllegalArgumentException.class, () -> ProblemTypes.of(null));
    }

    @Test
    void shouldRefuseAStatusThatIsNotAnError() {
        assertThrows(IllegalArgumentException.class, () -> Problem.of("OK", "Fine", 200, null));
        assertThrows(IllegalArgumentException.class, () -> Problem.of("OOPS", "Oops", 600, null));
    }

    @Test
    void shouldRefuseAMissingTitle() {
        assertThrows(IllegalArgumentException.class, () -> Problem.of("OOPS", " ", 500, null));
    }

    @Test
    void shouldLeaveEmptyMembersOutOfTheJson() throws Exception {
        JsonNode json = mapper.valueToTree(Problem.of("ASSET_NOT_FOUND", "Asset not found", 404, null));

        assertEquals(List.of("type", "title", "status"), fieldNames(json));
    }

    @Test
    void shouldListTheFailingFieldsOfAValidationError() throws Exception {
        Problem problem = Problem.validation("The request is not valid.", List.of(new FieldError("name", "is blank")))
                .withInstance(URI.create("/v1/assets"));

        JsonNode json = mapper.valueToTree(problem);

        assertEquals(400, json.get("status").asInt());
        assertEquals(
                "https://problems.northwind-lending.example/validation-failed",
                json.get("type").asText());
        assertEquals("/v1/assets", json.get("instance").asText());
        assertEquals("name", json.get("errors").get(0).get("field").asText());
        assertEquals("is blank", json.get("errors").get(0).get("message").asText());
    }

    @Test
    void shouldRefuseAValidationErrorWithoutFailingFields() {
        assertThrows(IllegalArgumentException.class, () -> Problem.validation("Not valid.", List.of()));
        assertThrows(IllegalArgumentException.class, () -> Problem.validation("Not valid.", null));
    }

    @Test
    void shouldRefuseAFieldErrorWithoutFieldOrMessage() {
        assertThrows(IllegalArgumentException.class, () -> new FieldError("", "is blank"));
        assertThrows(IllegalArgumentException.class, () -> new FieldError("name", null));
    }

    @Test
    void shouldNotChangeWhenTheListOfErrorsChanges() {
        List<FieldError> errors = new ArrayList<>(List.of(new FieldError("name", "is blank")));
        Problem problem = Problem.validation("Not valid.", errors);

        errors.clear();

        assertEquals(1, problem.errors().size());
        assertThrows(UnsupportedOperationException.class, () -> problem.errors().clear());
    }

    private static List<String> fieldNames(JsonNode json) {
        List<String> names = new ArrayList<>();
        json.fieldNames().forEachRemaining(names::add);
        return names;
    }
}
