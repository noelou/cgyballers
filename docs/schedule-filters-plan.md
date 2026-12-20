# Plan: Schedule page filters

Status: discussed, not built yet (2026-12-19).

## Problem
The Schedule page has two separate control rows:
1. Category tabs (Open Age / 40 Up) + Season dropdown (`SeasonSelect.vue`)
2. Team dropdown + Status dropdown ("All Games / Upcoming / Final / Forfeit / Cancelled")

It feels crowded, and "All Games" sits oddly next to "All Teams".

## Proposal
1. **One filter bar, NBA order:** Category tabs and Season first (what you're
   looking at), then Team, then Status (narrowing it down). Wraps into a neat
   grid on phones.
2. **Simplify Status.** Default label "All results" instead of "All Games".
   Options: Upcoming, Final. Forfeit and Cancelled are rare: fold into "Other"
   or drop them.
3. **Add a Stage filter** (Elimination, Play-In, Quarterfinals, Semifinals,
   Finals). More useful than Forfeit/Cancelled once playoffs start. The data
   already has `games.stage`. Only show it when playoff games exist.
4. **Upcoming first for the current season.** The list is newest-first today;
   for a season still running, upcoming games should be on top. Separate from
   the filters.
5. **No month filter.** The league plays Wednesdays and the list is already
   grouped by date.

Suggested bar:
`[Open Age] [40 Up]` · `Season ▾` · `Team ▾` · `Result ▾` · `Stage ▾` (only with playoff games)

## Tradeoff
More dropdowns vs fewer: five selects in a row is too much on a phone, hence
cutting Forfeit/Cancelled and hiding Stage until it matters.

## Open questions
- Keep Forfeit and Cancelled in the status filter, or fold them away?
- Build the Stage filter now, or wait until the next playoffs?

## Related
- `docs/seasons-plan.md` (category tabs + season dropdown, already built)
- `src/pages/Schedule.vue`, `src/components/SeasonSelect.vue`
