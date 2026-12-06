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

### Responsive workspace
At widths up to 800px a native section picker replaces the desktop sidebar link list. The contribution action remains visible. At 360px and below it stacks. Intrinsic-width constraints prevent long text, selects and nested grids from stretching the viewport; graph ResizeObserver updates the canvas when its container changes size. Touch controls target at least 44px (checkboxes retain their normal size), and mobile input text is 16px. The Playwright workspace test uses isolated owner fixtures and covers all 13 sections at 320/390/768px, contribution form and graph controls, then checks desktop navigation. It is a viewport smoke test, not full workflow coverage or physical-device certification.
