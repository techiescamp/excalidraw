import { readFileSync } from "fs";
import { join } from "path";

import { describe, expect, it } from "vitest";

import { categoryChoices, existingCategory } from "../components/AddIconDialog";

const library = ["AI & ML", "General", "Kubernetes", "Networking"];

describe("choosing an icon category", () => {
  it("shows every category when the box is clicked", () => {
    // The box opens holding "General". Filtering by that hid every other
    // category, so people typed theirs again and misspelled it.
    expect(categoryChoices(library, "General", false)).toEqual(library);
  });

  it("narrows the list to what is typed", () => {
    expect(categoryChoices(library, "netw", true)).toEqual(["Networking"]);
    expect(categoryChoices(library, "", true)).toEqual(library);
  });

  it("uses the spelling already in the library", () => {
    expect(existingCategory(library, "kubernetes")).toBe("Kubernetes");
    expect(existingCategory(library, "  ai  &  ml ")).toBe("AI & ML");
    expect(existingCategory(library, "Kubernetes Logos")).toBe(undefined);
  });
});

describe("deleting an icon", () => {
  it("does not ask with the browser's confirm()", () => {
    // A browser that suppresses page dialogs answers confirm() "no" without
    // showing it, and the delete silently did nothing.
    const source = readFileSync(
      join(__dirname, "..", "components", "AppSidebar.tsx"),
      "utf8",
    )
      .split("\n")
      .filter((line) => !line.trim().startsWith("//"))
      .join("\n");
    expect(source).not.toMatch(/\.confirm\(/);
  });
});
