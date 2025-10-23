# Library Map: Copilot/Claude-style Capabilities → OSS Libraries

This document maps common Copilot CLI and Claude Code features to 
open-source libraries in both Node/TS (what Copilot-like stacks often use) 
and Python (what we’ll use in this Aider fork). Use it as a capability 
checklist and as guidance for implementation choices.

Legend
- Node/TS: libraries and patterns commonly seen in Copilot-like 
ecosystems.
- Python: libraries we’ll use in this Aider fork to achieve the same 
behavior.

1) Terminal UI and Input
- Goal: Rich TUI, multi-line prompts, pickers, status, key bindings.
- Node/TS:
  - Ink (React for CLIs) + React + chalk + boxen
  - inquirer or prompts for pickers
  - node-pty for terminal integration in hosts (VS Code shim patterns)
- Python:
  - textual (full TUI framework) or rich + prompt_toolkit
  - questionary for pickers, or textual widgets
  - shellingham (shell detection)

References:
- VS Code Copilot shim writes PATH wrappers to invoke the @github/copilot 
entrypoint (node-pty mentioned in comments).
- Many community CLIs (e.g., groq-cli) use Ink + chalk.

2) Command Parsing and Config
- Goal: Robust CLI flags, subcommands, config files (JSON/YAML/JSONC), 
schema validation.
- Node/TS:
  - yargs or commander
  - jsonc-parser, yaml, zod
- Python:
  - typer (on click) or argparse
  - pydantic for schema validation
  - ruamel.yaml or PyYAML; json5 for JSONC-like leniency

3) File Matching, Globs, and Ignore Rules
- Goal: Respect .gitignore, path allow/deny lists, fast file scans.
- Node/TS:
  - ignore, minimatch, fast-glob
- Python:
  - pathspec (gitignore semantics)
  - glob / fnmatch
  - watchdog or watchfiles (if you need watchers)

4) Diffs, Patches, and Safe Edits
- Goal: Minimal, reviewable diffs; apply patches; explain changes.
- Node/TS:
  - diff (unified diffs), jsdiff
- Python:
  - unidiff for parsing diffs
  - use git apply under the hood (safer) or patch with unidiff-generated 
hunks
  - rich for colorized diffs in TUI

5) Git Integration and Workflow
- Goal: Branching, staging, commits, diffs, history, PR-ready commits.
- Node/TS:
  - simple-git (wrapper) or shell out to git
- Python:
  - GitPython for repo operations
  - or shell out to git for apply/commit (preferred for reliability)
  - conventional-commit tooling optional (cz-conventional-changelog or 
custom)

6) HTTP, APIs, and GitHub Integration
- Goal: Fetch models or docs; integrate with GitHub issues/PRs; auth.
- Node/TS:
  - undici (HTTP)
  - @octokit/rest (GitHub)
- Python:
  - httpx (HTTP)
  - PyGithub for GitHub API
  - requests can be fallback if preferred

7) Model Clients (LLMs)
- Goal: Pluggable LLM providers for chat and tool use.
- Node/TS:
  - @anthropic-ai/sdk, openai, @azure/openai, @google/genai (depending on 
provider)
- Python:
  - anthropic, openai, azure-ai-inference or azure-openai, 
google-generativeai
  - Instructor or pydantic tools for structured outputs

8) Session State, Caching, and Storage
- Goal: Resume sessions, maintain logs, cache context, store trusted dirs.
- Node/TS:
  - lru-cache, lowdb or file-based JSON storage
- Python:
  - diskcache or cachetools
  - platformdirs for config paths
  - or json/yaml files under XDG base dirs

9) Model Context Protocol (MCP) / Tooling
- Goal: Add MCP servers, manage tool permissions, invoke remote tools.
- Node/TS:
  - model-context-protocol (official MCP client, TS)
- Python:
  - mcp (Python client SDK, when available)
  - Otherwise, implement lightweight adapters for the MCP message formats

10) Parsing, Trees, and Code Intelligence (optional)
- Goal: Better code awareness and refactors.
- Node/TS:
  - tree-sitter, web-tree-sitter; vscode-languageserver-types for 
structures
- Python:
  - tree_sitter (Python bindings) if needed
  - rope/jedi for Python refactors (language-specific)

11) Logging, Telemetry (local), and Privacy
- Goal: Local logs for troubleshooting; strict privacy by default.
- Node/TS:
  - pino or winston
- Python:
  - structlog or standard logging with rich tracebacks
  - No telemetry by default; redact secrets in logs

12) Security and Permissions
- Goal: Trusted directories; per-tool allow/deny; “show before execute.”
- Patterns to replicate:
  - Maintain an allowlist of directories (/add-dir equivalent).
  - Explicit approval gates for write or destructive commands.
  - Git safeguards: never push to protected branches by default.

Notes on “official” Copilot deps
- Copilot CLIs and extensions use first-party packages such as:
  - @github/copilot, @github/copilot-language-server (closed-source bits 
shipped on npm)
  - They also pull common OSS libs (diff, ignore, minimatch, jsonc-parser, 
lru-cache, etc.) in related repos.
- Our Aider fork will use OSS equivalents in Python to replicate 
capabilities with similar UX and safety.

Links (background reading)
- VS Code Copilot Chat deps include @github/copilot, diff, ignore, 
jsonc-parser, lru-cache, minimatch, undici, yargs.
- Copilot integrations reference xterm/monaco for in-IDE terminals and 
editors.
