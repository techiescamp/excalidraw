import { Dialog } from "@excalidraw/excalidraw/components/Dialog";
import { useEffect, useState } from "react";

import "./AddIconDialog.scss";

import type { FormEvent, KeyboardEvent } from "react";

const API = import.meta.env.VITE_APP_API_URL || "/api";

// The category already in the library that this text means, ignoring case and
// stray spaces, so "kubernetes " files the icon under "Kubernetes".
export const existingCategory = (categories: string[], value: string) => {
  const wanted = value.replace(/\s+/g, " ").trim().toLowerCase();
  return categories.find((item) => item.toLowerCase() === wanted);
};

// What the list offers. Until something is typed it is every category: the
// box opens holding "General", and filtering by that hid all the others,
// which is how people came to type a category again and misspell it.
export const categoryChoices = (
  categories: string[],
  value: string,
  typed: boolean,
) => {
  const wanted = value.trim().toLowerCase();
  if (!typed || !wanted) {
    return categories;
  }
  return categories.filter((item) => item.toLowerCase().includes(wanted));
};

export const AddIconDialog = ({
  workspace,
  source,
  onClose,
  onSave,
}: {
  workspace: string;
  source: string;
  onClose: () => void;
  onSave: (name: string, category: string) => Promise<void>;
}) => {
  // Held in state, not a ref: the dialog's body is mounted after the first
  // effect runs, so a ref was still empty then, the categories were never
  // asked for, and the list under the Category box was always empty.
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [name, setName] = useState("");
  const [category, setCategory] = useState("General");
  const [categories, setCategories] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [listOpen, setListOpen] = useState(false);
  const [typed, setTyped] = useState(false);
  const [highlight, setHighlight] = useState(-1);

  const choices = categoryChoices(categories, category, typed);
  const matched = existingCategory(categories, category);
  // Something typed that is not a category yet. Offered as the last entry, so
  // a new category is a choice somebody makes rather than a typo that sticks.
  const fresh = category.trim() && !matched ? category.trim() : "";
  const options = fresh ? [...choices, fresh] : choices;

  const pick = (value: string) => {
    setCategory(existingCategory(categories, value) || value.trim());
    setTyped(false);
    setListOpen(false);
    setHighlight(-1);
  };

  const onCategoryKey = (event: KeyboardEvent<HTMLInputElement>) => {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setListOpen(true);
      const step = event.key === "ArrowDown" ? 1 : -1;
      setHighlight((current) =>
        options.length
          ? (current + step + options.length) % options.length
          : -1,
      );
    } else if (event.key === "Enter" && listOpen && highlight >= 0) {
      // Choosing from the list, not submitting the form.
      event.preventDefault();
      pick(options[highlight]);
    } else if (event.key === "Escape" && listOpen) {
      // Close the list; a second Escape closes the dialog as usual.
      event.preventDefault();
      event.stopPropagation();
      setListOpen(false);
    }
  };

  useEffect(() => {
    const ownerWindow = root?.ownerDocument.defaultView;
    if (!ownerWindow) {
      return;
    }
    const controller = new ownerWindow.AbortController();
    ownerWindow
      .fetch(`${API}/workspaces/${workspace}/icons?limit=1`, {
        credentials: "include",
        signal: controller.signal,
      })
      .then(async (response) => {
        if (!response.ok) {
          throw new Error("Could not load icon categories.");
        }
        return (await response.json()) as { categories: string[] };
      })
      .then((result) => setCategories(result.categories))
      .catch((reason: Error) => {
        if (reason.name !== "AbortError") {
          setCategories([]);
        }
      });
    return () => controller.abort();
  }, [workspace, root]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const safeName = name.trim();
    const safeCategory =
      existingCategory(categories, category) ||
      category.replace(/\s+/g, " ").trim();
    if (!safeName || !safeCategory) {
      setError("Enter a name and category for this icon.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      await onSave(safeName, safeCategory);
      onClose();
    } catch (reason) {
      setError(
        reason instanceof Error ? reason.message : "Could not save this icon.",
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <Dialog
      size="small"
      title="Add to icon library"
      onCloseRequest={onClose}
      // The Name box takes focus itself. Left to the dialog, focus landed on
      // the second field, Category, so typing a name went into the category.
      autofocus={false}
    >
      <div className="add-icon-dialog" ref={setRoot}>
        <p className="add-icon-dialog-hint">
          Save this selection for reuse anywhere in this workspace.
        </p>
        <div className="add-icon-dialog-preview-wrap">
          <img
            className="add-icon-dialog-preview"
            src={source}
            alt="Icon preview"
          />
        </div>
        <form className="add-icon-dialog-form" onSubmit={submit}>
          <label>
            Name
            <input
              autoComplete="off"
              autoFocus
              maxLength={80}
              required
              value={name}
              onChange={(event) => setName(event.target.value)}
            />
          </label>
          <div className="add-icon-dialog-category">
            <label htmlFor="add-icon-category">Category</label>
            <input
              id="add-icon-category"
              role="combobox"
              aria-expanded={listOpen}
              aria-controls="add-icon-category-list"
              aria-autocomplete="list"
              aria-activedescendant={
                listOpen && highlight >= 0
                  ? `add-icon-category-${highlight}`
                  : undefined
              }
              autoComplete="off"
              maxLength={40}
              required
              value={category}
              onFocus={(event) => {
                // Typing replaces the default instead of adding to it.
                event.currentTarget.select();
                setTyped(false);
              }}
              // Opened by a click (or the arrow keys), not by focus alone, so
              // the list does not cover the buttons as the dialog opens.
              onClick={() => setListOpen(true)}
              onChange={(event) => {
                setCategory(event.target.value);
                setTyped(true);
                setListOpen(true);
                setHighlight(-1);
              }}
              onKeyDown={onCategoryKey}
              onBlur={() => {
                setListOpen(false);
                const known = existingCategory(categories, category);
                if (known) {
                  setCategory(known);
                }
              }}
            />
            {listOpen && options.length > 0 && (
              <ul
                id="add-icon-category-list"
                className="add-icon-dialog-category-list"
                role="listbox"
                aria-label="Categories"
              >
                {options.map((item, index) => (
                  <li
                    id={`add-icon-category-${index}`}
                    key={`${index}:${item}`}
                    role="option"
                    aria-selected={index === highlight}
                    className={`add-icon-dialog-category-option${
                      index === highlight ? " is-highlighted" : ""
                    }${item === matched ? " is-current" : ""}${
                      item === fresh ? " is-new" : ""
                    }`}
                    // Picked before the input's blur closes the list.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={() => pick(item)}
                    onMouseEnter={() => setHighlight(index)}
                  >
                    {item === fresh ? `New category: "${item}"` : item}
                  </li>
                ))}
              </ul>
            )}
            {fresh && !listOpen && (
              <p className="add-icon-dialog-category-note">
                "{fresh}" is a new category.
              </p>
            )}
          </div>
          {error && (
            <p className="add-icon-dialog-error" role="alert">
              {error}
            </p>
          )}
          <div className="add-icon-dialog-actions">
            <button
              type="button"
              className="add-icon-dialog-cancel"
              disabled={saving}
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="add-icon-dialog-save"
              disabled={saving}
            >
              {saving ? "Saving…" : "Add icon"}
            </button>
          </div>
        </form>
      </div>
    </Dialog>
  );
};
