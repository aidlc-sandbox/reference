import { test } from "node:test";
import assert from "node:assert/strict";
import { type TemplateFile, checkTargetId, isExampleFile, packageOf, renameTemplate, sortJavaImports } from "./rename-core.ts";

const file = (path: string, content: string, executable = false): TemplateFile => ({ path, content, executable });

const TEMPLATE = [
  file("pom.xml", "<artifactId>service-template</artifactId>"),
  file("mvnw", "#!/bin/sh", true),
  file(
    "src/main/java/com/northwindlending/servicetemplate/domain/Example.java",
    "package com.northwindlending.servicetemplate.domain;",
  ),
  file(
    "src/test/java/com/northwindlending/servicetemplate/LayerArchitectureTest.java",
    "package com.northwindlending.servicetemplate;",
  ),
  file("deploy/base/service.yaml", "name: service-template"),
  file("rename.ts", "script"),
  file("rename-core.ts", "script"),
  file("rename-core.test.ts", "script"),
];

test("the package is the organisation domain and the identifier without hyphens", () => {
  assert.equal(packageOf("depreciation-service"), "com.northwindlending.depreciationservice");
});

test("names, packages and Java folders become those of the Target; the script stays behind", () => {
  const renamed = renameTemplate(TEMPLATE, "depreciation-service");
  assert.deepEqual(
    renamed.map((f) => [f.path, f.content, f.executable]),
    [
      ["deploy/base/service.yaml", "name: depreciation-service", false],
      ["mvnw", "#!/bin/sh", true],
      ["pom.xml", "<artifactId>depreciation-service</artifactId>", false],
      [
        "src/main/java/com/northwindlending/depreciationservice/domain/Example.java",
        "package com.northwindlending.depreciationservice.domain;",
        false,
      ],
      [
        "src/test/java/com/northwindlending/depreciationservice/LayerArchitectureTest.java",
        "package com.northwindlending.depreciationservice;",
        false,
      ],
    ],
  );
});

test("an identifier that cannot name a service is refused", () => {
  assert.deepEqual(checkTargetId("depreciation-service"), []);
  for (const id of ["Depreciation", "9lives", "depreciation_service", "-a", "a--b", ""]) {
    assert.equal(checkTargetId(id).length, 1, id);
  }
  assert.match(checkTargetId("pack-age")[0]!, /Java keyword/);
  assert.match(checkTargetId("service-template")[0]!, /may not be service-template/);
  assert.throws(() => renameTemplate(TEMPLATE, "Bad"), /not lower-case kebab-case/);
});

test("imports are sorted again after the rename, static ones first", () => {
  const java = [
    "package com.northwindlending.depreciationservice;",
    "",
    "import static org.junit.Assert.fail;",
    "import static org.junit.Assert.assertEquals;",
    "",
    "import com.northwindlending.devkit.EventEnvelope;",
    "import com.northwindlending.depreciationservice.domain.ExampleCreated;",
    "import com.northwindlending.devkit.EventEnvelope.Codec;",
    "",
    "class X {}",
  ].join("\n");
  assert.equal(
    sortJavaImports("X.java", java),
    [
      "package com.northwindlending.depreciationservice;",
      "",
      "import static org.junit.Assert.assertEquals;",
      "import static org.junit.Assert.fail;",
      "",
      "import com.northwindlending.depreciationservice.domain.ExampleCreated;",
      "import com.northwindlending.devkit.EventEnvelope;",
      "import com.northwindlending.devkit.EventEnvelope.Codec;",
      "",
      "class X {}",
    ].join("\n"),
  );
  assert.equal(sortJavaImports("x.yaml", "import b;\nimport a;"), "import b;\nimport a;");
  assert.equal(sortJavaImports("X.java", "class X {}"), "class X {}");
});

test("without the example, its classes, tests, migration, Contract and channel stay behind", () => {
  const properties = [
    "quarkus.application.name=service-template",
    "# Kafka through SmallRye Reactive Messaging (TEC-010); Dev Services start it in dev and test.",
    "mp.messaging.outgoing.example-events.connector=smallrye-kafka",
    "mp.messaging.outgoing.example-events.topic=examples.example-events.v1",
    "",
  ].join("\n");
  const template = [
    ...TEMPLATE,
    file("src/main/java/com/northwindlending/servicetemplate/domain/DomainException.java", "package com.northwindlending.servicetemplate.domain;"),
    file("src/main/java/com/northwindlending/servicetemplate/domain/InvalidExampleException.java", "x"),
    file("src/main/java/com/northwindlending/servicetemplate/adapters/rest/DomainExceptionMapper.java", "x"),
    file("src/test/java/com/northwindlending/servicetemplate/adapters/rest/ExampleResourceIT.java", "x"),
    file("src/main/resources/db/migration/V1__create_example.sql", "CREATE TABLE example ();"),
    file("src/main/resources/application.properties", properties),
    file("src/main/contracts/openapi.yaml", "openapi: 3.1.0"),
    file("src/main/contracts/asyncapi.yaml", "asyncapi: 3.0.0"),
  ];
  const renamed = renameTemplate(template, "depreciation-service", { withoutExample: true });
  assert.deepEqual(
    renamed.map((f) => f.path),
    [
      "deploy/base/service.yaml",
      "mvnw",
      "pom.xml",
      "src/main/java/com/northwindlending/depreciationservice/adapters/rest/DomainExceptionMapper.java",
      "src/main/java/com/northwindlending/depreciationservice/domain/DomainException.java",
      "src/main/resources/application.properties",
      "src/test/java/com/northwindlending/depreciationservice/LayerArchitectureTest.java",
    ],
  );
  assert.equal(
    renamed.find((f) => f.path.endsWith("application.properties"))!.content,
    "quarkus.application.name=depreciation-service\n# Kafka through SmallRye Reactive Messaging (TEC-010); Dev Services start it in dev and test.\n",
  );
  // With the example, nothing is left out.
  assert.equal(renameTemplate(template, "depreciation-service").length, template.length - 3);
});

test("the example's files are told apart by name and folder", () => {
  assert.equal(isExampleFile("src/main/java/com/northwindlending/servicetemplate/application/FindExample.java"), true);
  assert.equal(isExampleFile("src/main/java/com/northwindlending/servicetemplate/adapters/ClockProducer.java"), false);
  assert.equal(isExampleFile("src/main/resources/db/migration/V2__add_asset.sql"), false);
  assert.equal(isExampleFile("src/main/contracts/openapi.yaml"), true);
  assert.equal(isExampleFile("deploy/overlays/dev/kustomization.yaml"), false);
});
