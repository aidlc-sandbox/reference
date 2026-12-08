package com.northwindlending.servicetemplate.domain;

import java.util.Optional;
import java.util.UUID;

/** Where examples are kept; the persistence adapter implements it (COD-002, COD-005). */
public interface ExampleRepository {

    /** Stores a new example. */
    void add(Example example);

    /** Returns the example with this identifier, if there is one. */
    Optional<Example> find(UUID id);
}
