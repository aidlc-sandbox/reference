package com.northwindlending.servicetemplate.domain;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import org.junit.jupiter.api.Test;

/** A unit test without the framework (DEL-006): business rules are tested here, not through REST. */
class ExampleTest {

    @Test
    void shouldGiveEachNewExampleItsOwnIdentifier() {
        assertNotEquals(Example.create("a").id(), Example.create("a").id());
    }

    @Test
    void shouldRejectTheNameWhenItIsBlank() {
        InvalidExampleException e = assertThrows(InvalidExampleException.class, () -> Example.create(" "));

        assertEquals("name", e.field());
        assertEquals("EXAMPLE_INVALID", e.code());
    }

    @Test
    void shouldRejectTheNameWhenItIsLongerThanTheMaximum() {
        String name = "x".repeat(Example.NAME_MAX_LENGTH + 1);

        assertThrows(InvalidExampleException.class, () -> Example.create(name));
    }

    @Test
    void shouldAcceptTheNameWhenItHasTheMaximumLength() {
        String name = "x".repeat(Example.NAME_MAX_LENGTH);

        assertEquals(name, Example.create(name).name());
    }
}
