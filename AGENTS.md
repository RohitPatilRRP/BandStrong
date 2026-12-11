# Repository graph

Use Graphify first to orient code investigations. Query `graphify-out/graph.json`
with `graphify query`, `graphify explain`, or `graphify path`, then verify the
relevant implementation in source.

Use the repository-local CLI at `.graphify-venv/bin/graphify`. If the CLI or
graph is missing, set it up from the repository root.

```sh
uv venv .graphify-venv
uv pip install --python .graphify-venv/bin/python graphifyy==0.9.129
.graphify-venv/bin/graphify extract . --code-only
```

Enable the repository's post-commit hook once per clone with
`git config --local core.hooksPath .githooks`. It refreshes the local graph
after each commit. To refresh between commits, run
`.graphify-venv/bin/graphify update .`.
