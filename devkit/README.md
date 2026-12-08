# Devkit

The company's libraries and project templates: what Target code is built with and what Target
repositories are created from. The Standards name them (TEC-006, TEC-011); the Product reads
the list from [index.yaml](index.yaml), and the repository manifest of a Run chooses its
scaffolders there.

| Entry | Kind | What it is |
| --- | --- | --- |
| [error-model](error-model/) | library | The error response of every REST interface: RFC 9457 problem details, a stable `type` URI per error code, failing fields for validation errors (INT-006) |
| [event-envelope](event-envelope/) | library | The envelope of every Kafka message value, with its seven fields, and the codec that writes and reads it (INT-010) |
| [service-template](service-template/) | scaffolder | The model Quarkus microservice. `./mvnw verify` runs the formatter, the ArchUnit layer test, the tests on Dev Services and JaCoCo at 80 % line coverage of the whole module. It carries the OpenAPI match test (it serves only operations of its Contract, as declared there) and the kustomize base with `dev`, `test` and `prod` overlays |
| [app-template](app-template/) | scaffolder | The model Angular 19 application, carrying the design system: the six `ds-` components as thin wrappers over Angular Material. `npm run lint` runs ESLint and Stylelint with the design system rules, and Prettier; `npm test` runs Jest with `jest-axe` and 80 % line coverage of the whole application. Its example feature calls a client typed from a Contract copy, whose types every build generates |
| [design-system](app-template/design-system/) | static-kit | The design system description, its tokens, and the static kit (a stylesheet and a script) that draws the `ds-` tags of a design proposal's HTML mocks, light theme at 1280 pixels |

## Using it

- **Libraries** are not published to a Maven repository. Install them locally before building
  a service: `./mvnw install` in `error-model/`, then in `event-envelope/`. Their version is
  `1.0.0`; `service-template` depends on that version.
- **A new service** is the template copied and renamed from its Target identifier:

  ```sh
  node devkit/service-template/rename.ts depreciation-service ../depreciation-service
  ```

  The script needs Node.js 24 and nothing else. It replaces `service-template` with the
  identifier everywhere (artifact, application, image and Kubernetes names, database), moves
  the base package to `com.northwindlending.<identifier without hyphens>`, sorts the Java
  imports again for the formatter, and leaves itself and `target/` behind.
- **A new application** is made the same way:

  ```sh
  node devkit/app-template/rename.ts depreciation-app ../depreciation-app
  ```

  It replaces `app-template` with the identifier (project, package, output), the title
  `App template` with the identifier's words (`Depreciation app`), and the component prefix
  `app` with the identifier's first segment (`depreciation`), which may not be `ds`. It leaves
  itself, `node_modules/` and build and test output behind. Run `npm ci` in the new folder.
- **A Target repository** starts from the same scripts with `--without-example` before the
  identifier. A service then has no `Example` classes, tests, migration, topic or Contract, and
  an application no `example` feature, route or Contract copy. Provisioning adds the Target's own
  Contract (`src/main/contracts/`) or the copies of the Contracts it consumes
  (`contracts/<provider>/`). What is left passes the same build. The example stays here as the
  pattern a Code Agent follows.
- **A design proposal's mocks** are drawn by the static kit of
  [app-template/design-system/](app-template/design-system/): its description, section 7, says
  how a mock is written and what the kit reports.

## Declared sandbox deviations

The Devkit of the sandbox leaves out five parts of the quality bar that the Standards ask for.
Nothing in a service's or application's build runs them, and no check stands in for them:

1. **Static analysis** (DEL-008, and the complexity limits of COD-013).
2. **Dependency vulnerability scanning** (SEC-012).
3. **The container image build** (DEL-009). The kustomize descriptors name an image that is
   never built.
4. **Coverage of changed code only** (DEL-007). The build enforces 80 % line coverage of the
   whole module instead.
5. **Authentication in the browser** (FCO-011). `app-template` has no authentication service
   and no HTTP interceptor, because the sandbox has no identity provider.

## Checks

The `devkit` workflow:

- builds and installs both libraries, runs `./mvnw verify` and `kustomize build` on every
  overlay of `service-template`, of a service renamed from it, and of one renamed without the
  example and given a Contract it does not serve yet, and runs three probes that
  must make `./mvnw verify` fail: unformatted code, a domain class that imports a framework
  type, and code no test covers;
- runs `npm run build`, `npm run lint` and `npm test` on `app-template`, on an application
  renamed from it, and on one renamed without the example and given a consumed Contract copy,
  and four probes that must make them fail: a raw Material tag in a page, a
  literal colour in a stylesheet, code no test covers, and a page that axe finds inaccessible;
- draws every state of the static kit's example mock in headless Chrome
  (`node checks/static-kit.ts`), keeps the images as a workflow artifact, and proves that the
  kit reports a `ds-` tag that is not a component.

The `index` workflow runs the unit tests of both rename scripts and of the static kit check.
