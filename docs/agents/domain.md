# Domain docs

Where this project keeps its words and its decisions, and how every skill reads them.

## Before exploring, read these

- **`GLOSSARY.md`** at the root: the project's words, each defined once.
- **`docs/adr/`**: one short file per hard-to-reverse decision, once there are any.
- **`docs/grills/` in the private checkout** (`jparker2006/ClosedWiz`): one file per grill. Read the grill that fed the spec privately; never copy it into this public repository.
- **`docs/design/brief.md`**: the public design brief, in our own words, once the design-system ticket writes it.

If the glossary or ADRs do not exist yet, carry on without them.

## Private storage

The private repository is `jparker2006/ClosedWiz`; private records, the mood board and orchestrator state stay there. Verify private visibility before writing. A public source names a decision and a private-comment pointer, never exact replies, private file links or thread ids.

## Layout

```
/
├── GLOSSARY.md
├── docs/
│   ├── adr/
│   └── design/brief.md
└── ...
```

## Use the glossary's words

When your output names something the glossary defines (an issue title, a ticket, a test name, a review), use the glossary's word. Avoid the words it lists under _Avoid_.

Public ADR sources use `<decider>, <YYYY-MM-DD>: <decision in plain words> ([private record](<full private-comment URL>)).`

## Flag ADR conflicts

If your output contradicts an ADR, say so plainly instead of quietly overriding it.
