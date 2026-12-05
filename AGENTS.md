# Architecture rules
- Keep analyzer output selection in a pure shared helper used by downloads and list creation, so all output paths apply the same duplicate policy.
- Use the shared file parser for JSON import normalization so the analyzer and list imports accept the same formats.
- Run focused parser and analyzer rule tests with `bun run test`.
- Load complete item lists through the shared paginated loader with stable ordering, so exports and conflict checks never truncate at the API row cap.
- Store list categories separately and associate items through a nullable, list-scoped category foreign key, so category renames preserve assignments and deletion preserves items.