Use formal methods and automated verification for code changes unless Jesse explicitly opts out.

- Define the changed behavior's contracts and invariants before implementation.
- Use property, model, or state-machine tests where suitable; distinguish tested properties from mathematical proofs.
- Run the relevant type, production-build, behavioral, and dependency-audit gates.
- For UI changes, capture deterministic before/after desktop and mobile screenshots and check interactions. Preserve the evidence and make the checks repeatable in CI.
- Report failures and verification limits accurately. Do not weaken a failing check merely to make it pass.
- Follow VERIFICATION.md for this repository's commands and contracts.
