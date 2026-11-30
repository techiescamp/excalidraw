# Icon library: pick a category, and delete for real

## Why

Two complaints from the owner, both reproduced on the disposable local
instance on 30 Nov 2026.

**Categories multiply.** The *Add to icon library* dialog has a free-text
Category box with a suggestion list that was always empty: the dialog asked
for the categories from an effect that ran before its body was mounted, found
no element to work from, and never sent the request. Even with the list
filled, the box starts as "General" and the browser only suggests entries that
match what is typed. So clicking it showed nothing, people typed the name
again, and every spelling became a new category. (The dialog also put the
cursor in Category rather than Name.) The live library has 23 categories, and at
least five of them are another category spelled differently: `AI &amp; ML`
next to `AI & ML`, `kubernetes` next to `Kubernetes`, `skalecube` next to
`Skalecube`, `docker` and `gup`.

**Delete does nothing.** There were two separate causes:

1. The panel asked "are you sure?" with the browser's native `confirm()`.
   When a browser suppresses page dialogs — Chrome does this once a user ticks
   "prevent this page from creating additional dialogs", and the Claude app's
   browser does it always — `confirm()` returns `false` without showing
   anything, and the delete stops silently. No request is sent.
2. The library shows one tile per *picture*, but delete removed one *row*.
   A picture saved under two names before duplicates were collapsed has two
   rows. Deleting the tile removed one, the list then showed the other, and the
   icon appeared to come straight back.

## What it does

- **Category is picked, not typed.** Clicking the Category box opens the full
  list of existing categories. Typing filters it. A name that matches an
  existing category in a different case or with stray spaces uses the
  existing spelling. A genuinely new name is still allowed, and the list says
  "New category" so it is a choice, not an accident.
- **The server keeps one spelling.** Whatever path adds an icon — the dialog,
  the admin import, the drawing tool — the category is cleaned (HTML entities
  decoded, spaces collapsed) and matched against existing categories ignoring
  case, so `kubernetes` lands in `Kubernetes`.
- **Existing near-duplicates are merged once**, by migration 020: `&amp;`
  becomes `&`, and categories that differ only in case or spacing take the most
  used spelling. Typos (`gup`, `docker`) are not guessed at.
- **Delete asks inside the panel**, not with a browser pop-up, so it cannot be
  silently suppressed.
- **Delete removes the picture**, every name it has in the library, so the tile
  does not come back. The image bytes go once nothing points at them.

## What it does not do

- It does not rename or merge typo categories by guesswork. That is a decision
  for the owner.
- It does not add a way to edit an icon's category after it is saved.
- It does not change who may delete: edit rights in every workspace that holds
  one of the names are still required, and if any is missing nothing is
  deleted.

## Data

- `icons.category` values are rewritten by migration 020 (labels only; no row
  is added or removed).
- Delete removes every `icons` row sharing the picture's `digest` that the
  workspace can see, and the `icon_blobs` row once unreferenced.

## How it is verified

- Server tests (PostgreSQL): a category typed in another case or with `&amp;`
  joins the existing one; deleting a picture with two names leaves neither;
  a delete the caller may not fully perform removes nothing.
- Migration 020 run against rows shaped like the live ones.
- Local instance, in the browser: the Category box lists every category on
  click; deleting an icon from the panel asks in the panel and the tile stays
  gone after reload, including for a picture with two names.

## Rollback

Revert the code. Migration 020 only rewrote category labels to an existing
spelling; the old code reads them unchanged, so it needs no reverse.
