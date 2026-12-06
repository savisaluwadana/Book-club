# NOEMA — White editorial intelligence
The default theme is light, not a dark-mode toggle. Target visual balance: white/light surfaces dominate, graphite provides structure, and soft green identifies actions. No functionality, authentication, schema or routes changed.

| Token | Value | Use |
|---|---|---|
| Background | #FFFFFF | Page and reading canvas |
| Panel | #F7F9F7 | Secondary surfaces |
| Raised surface | #EEF3ED | Subtle green-neutral sections |
| Accent | #BFE57C | Buttons and selection |
| Soft accent | #DDF4B8 | Highlights |
| Green ink | #3F6123 | Links, tags, metrics |
| Graphite | #3A403D | Workspace sidebar |
| Charcoal | #2A2E2B | Body text |
| Black | #111111 | Headings and emphasis |
| Muted | #626B64 | Secondary text |
| Border | #D8DED8 | Dividers |
| Control border | #8B968B | Input outlines |

Georgia headings and system sans-serif body text are retained. The Cytoscape palette and legend share a single typed source, with darker category colors for legibility on light backgrounds. Native controls, focus indicators, errors, print output, mobile navigation, journal and public article reading all follow the theme.

Unit tests check key text and control contrast ratios and graph legend consistency. These numerical checks are not a complete accessibility audit. Review desktop/mobile rendered pages and keyboard focus before merging.
