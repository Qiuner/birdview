# Architecture drill-down

[中文](drilldown.zh.md)

Give any local module its own evidence-backed child map when readers need more detail. A child can itself expand modules. Keep the overview coherent; a directory or file does not automatically deserve a map. All maps travel in one offline HTML file, with module-detail links, breadcrumbs and browser back/forward navigation.

## Authoring

Add a flat `drilldown` array to the root architecture. Each entry contains `parent: { mapId, moduleId, revision }` and `map`, a complete architecture map without its own `drilldown` array. Deeper entries reference another entry's map. See the fictional, bilingual [three-level example](../examples/drilldown.architecture.json).

Map IDs must be unique across the document. Every child must reach the root without cycles, expand one existing local module and match its parent map revision. Each module has at most one child. Project ID and optional source commit must match the root. Local child ownership must be contained in the parent module's file/directory ownership. Evidence and relationships still need independent review; containment does not prove coverage. Revise child bindings when parent map revisions change. Validation covers all levels, including bilingual and role requirements when requested.

Use `detailStatus: "leaf"` for a reviewed module that needs no further split, or `"uninspected"` for an uninspected interior. An absent status without a child is also displayed as unmapped, never as a verified leaf. A leaf cannot have a child. Status does not replace source evidence or uncertainty fields.

## Advisory thresholds

Optional module `sourceMetrics` records `sourceLines` and `sourceFiles`; optional `testFiles` records tests separately. Authors measure these for the module's ownership at the documented source revision: effective source lines exclude blank/comment-only lines; source totals exclude tests, generated files, dependencies and vendored code. Count distinct matching files once. Do not guess counts from directory names. The renderer displays authored counts; it does not scan or automatically split source code.

By default, suggest review for splitting above **5,000 effective source lines** or **20 source files**. Aim for **6–12 internal nodes** per map; warn above **15** local nodes. Root `drilldownOptions` can override positive `sourceLines`, `sourceFiles` and `nodeWarning` thresholds. These are soft advice, never hard limits. Reviewed leaves can remain large. A child map replaces its parent's size advice with an entry link.

## Reading and boundaries

The header names architecture drill-down, the expanded module and the current level. A return link and breadcrumbs navigate to the parent. A labeled boundary encloses the authored child map; parent context stays outside it.

A child view adds dashed, muted copies of the parent boundary and its direct neighbors, preserving only their authored parent-level relationships. These context nodes own no child files and have no fabricated connections to internal components. They do not count toward internal node advice or offer child links. Groups remain authored independently at each level.

Activity and the root catalog constraint view stay in the overview; root module bindings are not projected onto children. Child maps can still carry their own authored map constraints. The optional review link remains a project-level review. Unknown map links fall back to the overview with a notice. Legacy single-map documents require no migration.

Render the example with:

~~~sh
node scripts/render.mjs examples/drilldown.architecture.json architecture.html
~~~
