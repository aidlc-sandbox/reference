package com.northwindlending.servicetemplate.adapters.persistence;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import java.util.UUID;

/** The table row of an example; mapped to and from the domain object (COD-005). */
@Entity
@Table(name = "example")
public class ExampleEntity {

    @Id
    UUID id;

    @Column(nullable = false, length = 100)
    String name;
}
