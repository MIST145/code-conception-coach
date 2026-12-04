# Architecture rules
- Keep analyzer output selection in a pure shared helper used by downloads and list creation, so all output paths apply the same duplicate policy.
- Use the shared file parser for JSON import normalization so the analyzer and list imports accept the same formats.
- Run focused parser and analyzer rule tests with `bun run test`.