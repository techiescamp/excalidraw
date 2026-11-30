-- One spelling per icon category. The category box was free text, so the same
-- category was saved as "AI & ML" and "AI &amp; ML", "Kubernetes" and
-- "kubernetes". New icons are matched to an existing spelling from now on;
-- this folds the ones already saved. Labels only: no icon is added or removed.

-- Text that arrived HTML-escaped, and stray runs of spaces.
UPDATE icons
   SET category = btrim(regexp_replace(
         replace(replace(replace(replace(replace(category,
           '&lt;', '<'), '&gt;', '>'), '&quot;', '"'), '&#39;', ''''), '&amp;', '&'),
         '\s+', ' ', 'g'))
 WHERE category ~ '&(amp|lt|gt|quot|#39);|\s\s|\t|\n';

-- Spellings that differ only in case become the one written with capitals,
-- and between those the one most icons already use.
WITH spellings AS (
  SELECT category, lower(category) AS folded, count(*) AS used
    FROM icons
   GROUP BY category
), chosen AS (
  SELECT DISTINCT ON (folded) folded, category
    FROM spellings
   ORDER BY folded, (category <> lower(category)) DESC, used DESC, category
)
UPDATE icons
   SET category = chosen.category
  FROM chosen
 WHERE lower(icons.category) = chosen.folded
   AND icons.category <> chosen.category;
