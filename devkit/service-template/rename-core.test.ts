import { test } from "node:test";
import assert from "node:assert/strict";
import { type TemplateFile, checkTargetId, packageOf, renameTemplate, sortJavaImports } from "./rename-core.ts";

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
