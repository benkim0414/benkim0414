# Skills catalogue

Skills lets a visitor browse the skill catalogue, search by name, and open a skill for detail.

## Sub-features

- `skills-open` reaches `/skills` from nav or Home.
- `skills-search` filters the catalogue by query text.
- `skills-open-row` selects a catalogue row, then opens the skill from the panel.
- `skills-empty` shows an empty state for a query with no matches.

## How to get to it (user POV)

- Choose the `Skills` link in the desktop TopNav.
- Open `Navigation`, then choose `Skills` on phone widths.
- Choose `Show all` from Home Top skills.
- Open `/skills` directly.

## Driving it with control-github-io

Preconditions:

- Doctor is healthy.
- Desktop width (≥768px) unless proving the drawer path.
- Catalogue includes Kubernetes (synthetic data set).

- **Nav entry.** From Home, choose Skills. Run `control-github-io browser navigate --url /`, `control-github-io browser click --role link --name Skills`, and `control-github-io browser ready --selector 'main[aria-labelledby="skills-page-title"]'`. Pathname is `/skills`.
- **Search match.** Type `kubernetes` in the search field. Run `control-github-io browser fill --selector 'main input[placeholder="Skill name"]' --value kubernetes` then `control-github-io browser eval --expression '[...document.querySelectorAll("main tbody tr")].map((row) => row.innerText)'`. One row remains, and it starts with `Kubernetes`.
- **Proof.** Run `control-github-io browser snapshot --aria --path skills/catalogue.aria.txt` and `control-github-io browser screenshot --path skills/catalogue.png`. Both show the Skills heading and the Kubernetes row.
- **Open row.** Choose the row. Run `control-github-io browser click --selector 'main tbody tr'`. A panel with the heading `Kubernetes` opens beside the table, and the pathname stays `/skills`.
- **Open detail.** Choose `View Kubernetes details` in the panel. Run `control-github-io browser click --role link --name "View Kubernetes details"` then `control-github-io browser ready --selector 'main[aria-label="Skill detail"] h1'`. Pathname is `/skills/kubernetes`.
- **Empty search.** Run `control-github-io browser navigate --url /skills` and `control-github-io browser fill --selector 'main input[placeholder="Skill name"]' --value volcano-not-a-skill`. The page shows `No skills match your search or filters.`

## Gotchas

- The recipe is for the table layout. At narrow widths the catalogue shows cards, and a card goes directly to `/skills/:id`. Do not report one layout as proof of the other.
- Mobile drawer also exposes `Search skills` — that searches nav shortcuts, not the Skills page catalogue. Catalogue search lives on `/skills`.
- Do not count unit-test MemoryRouter renders as browser proof.
