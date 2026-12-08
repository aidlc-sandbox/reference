# Reference repository

The Reference material of the Northwind AI-SDLC sandbox: what Agents may read, and the
functional specifications that wait for their Run. Northwind Lending, its rules and its
services are invented: see [PROVENANCE.md](PROVENANCE.md).

The Product reads this repository at a tag pinned in its environment file. Before an Agent
starts, its workflow checks out only the paths its Stage is entitled to, found through the
index files below. Nothing finds a file by walking the folders.

| Folder | Holds | Index |
| --- | --- | --- |
| [functional-specs/](functional-specs/) | Functional specifications waiting for their Run; a Run copies one into its Delivery repository | none |
| [standards/](standards/) | Standards, one file per area, grouped as backend or frontend | [standards/index.yaml](standards/index.yaml) |
| [catalog/](catalog/) | Catalog entries, each with `capabilities.md` (what it offers, when to use it and when not) and `integration.md` (how to call it) | [catalog/index.yaml](catalog/index.yaml) |
| [devkit/](devkit/) | Libraries that Target code uses, the scaffolders Target repositories are created from, and the design system with its static kit; see [devkit/README.md](devkit/README.md) | [devkit/index.yaml](devkit/index.yaml) |

## Functional specifications

- [Depreciation](functional-specs/depreciation.md): the Depreciation bounded context of fixed
  asset management; rules `DEP-BR-nnn`, worked examples `EX-nn`.

## Changing this repository

- Every change goes through a pull request. The `index` check fails when an index row points
  at a missing file or a folder (or a Standards file) has no row; run it locally with
  `npm ci && npm run check`.
- The `devkit` check builds the libraries, `service-template` and `app-template`, proves that a
  renamed service and a renamed application build too, and draws the static kit's example mock
  in headless Chrome; see [devkit/README.md](devkit/README.md).
- A change that the Product must see gets a new tag. Tags are never moved or deleted, because
  environment files pin them.
