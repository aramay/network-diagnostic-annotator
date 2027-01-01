---
name: adr-architecture-diagram
description: Generate codebase-grounded Mermaid software architecture diagrams paired with numbered Architecture Decision Records under ADR/NNNN-<slug>.mmd and ADR/NNNN-<slug>.md. Use when asked to document or diagram architecture for an ADR.
disable-model-invocation: true
---

# ADR Architecture Diagram

Generate software architecture diagrams directly from the codebase and save each diagram alongside a matching numbered ADR file.

## File Naming & Layout

1. Inspect `ADR/` to find the highest existing four-digit prefix (`0001-`, `0002-`, etc.). If `ADR/` does not exist yet, create it and start at `0001`.
2. Pick the next unused four-digit zero-padded number and a short kebab-case `<slug>` describing the decision or scope.
3. Write two paired files using the exact same stem:
   - `ADR/NNNN-<slug>.mmd` — pure Mermaid syntax only.
   - `ADR/NNNN-<slug>.md` — ADR context, assumptions, and unverified connections.
4. Never overwrite an existing numbered `.md` or `.mmd` file unless explicitly asked to revise that specific number.

## Codebase Inspection Rules

1. Read the actual entry points, source modules, configuration files, and dependency manifests before drawing.
2. Include only components, data stores, queues, and external services observed in files you read.
3. Label every edge with the specific call, protocol, or event connecting those nodes.

## Output Rules

### `ADR/NNNN-<slug>.mmd`

- Start directly with the Mermaid diagram header (for example, `flowchart TD`).
- Include zero markdown fences and zero prose outside Mermaid syntax so Mermaid CLI (`mmdc`) and other parsers can read the file directly.
- Group related modules with `subgraph` blocks, keep node labels short, and quote labels containing special characters such as parentheses, brackets, or colons.

### `ADR/NNNN-<slug>.md`

- Include a concise ADR header (title, status, context, decision, and consequences).
- Link to `./NNNN-<slug>.mmd` (and optionally mirror the exact diagram inside a fenced `mermaid` block for inline Markdown preview).
- Add an **Assumptions** section listing every inference made from naming, config, or partial inspection, citing the file path to check for each item.
- Add an **Unverified Connections** section listing dynamic imports, environment-driven URLs, message topics, or external integrations not confirmed end to end in code, citing the file path to check for each item. If none exist, state `None identified.` explicitly.

## Verification

- If `mmdc` is available in the environment, run `mmdc -i ADR/NNNN-<slug>.mmd -o /tmp/adr-check.svg` to verify valid syntax and fix any parse errors before finishing.
- Confirm that `ADR/NNNN-<slug>.mmd` contains no backtick fences and that every cited file path in `ADR/NNNN-<slug>.md` exists in the repository.