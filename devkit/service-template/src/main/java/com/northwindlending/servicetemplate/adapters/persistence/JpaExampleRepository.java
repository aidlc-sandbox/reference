package com.northwindlending.servicetemplate.adapters.persistence;

import com.northwindlending.servicetemplate.domain.Example;
import com.northwindlending.servicetemplate.domain.ExampleRepository;
import io.quarkus.hibernate.orm.panache.PanacheRepositoryBase;
import jakarta.enterprise.context.ApplicationScoped;
import java.util.Optional;
import java.util.UUID;

/** Keeps examples in PostgreSQL through Hibernate ORM with Panache (TEC-007). */
@ApplicationScoped
public class JpaExampleRepository implements ExampleRepository, PanacheRepositoryBase<ExampleEntity, UUID> {

    @Override
    public void add(Example example) {
        ExampleEntity entity = new ExampleEntity();
        entity.id = example.id();
        entity.name = example.name();
        persist(entity);
    }

    @Override
    public Optional<Example> find(UUID id) {
        return findByIdOptional(id).map(entity -> new Example(entity.id, entity.name));
    }
}
