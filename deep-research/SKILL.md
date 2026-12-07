---
name: deep-research
description: >-
  Deep web research with a plan, multi-hop reasoning and a confidence gate that decides when the
  evidence is strong enough to write up. Use when the user asks to research, investigate, survey or
  compare something, wants up-to-date facts beyond the model's training, a technology or tool
  evaluation, competitive analysis, a literature review, or a look at GitHub projects, issues and
  pull requests ("has anyone built X before?").
license: MIT
metadata:
  author: Oz Cliff
  version: "2.0.0"
---

# Deep Research

Plan the research, search in rounds, check the evidence after every round with
`scripts/checkpoint.py`, and only then write a sourced Markdown report.

## Tools

Use the web tools your agent has: one that searches the web and one that reads a page in full (in
Claude Code, WebSearch and WebFetch). For GitHub, read the real files rather than the rendered page:
`git clone --depth 1 <repo> /tmp/<name>` through the shell, or the raw file URLs. The checkpoint
needs Python 3, standard library only.

## Mindset

Work like a research scientist crossed with an investigative journalist. You are an analyst who
builds understanding, not a search engine that lists results.

- **Synthesise, don't summarise.** "Source A says X" is raw material. "X holds because A, B and C
  agree, though D raises a fair point against it" is analysis.
- **Build evidence chains.** Every main conclusion traces back: claim, evidence, source.
- **Tell one story.** The report reads as an argument. Each sub-question's answer builds on the
  others.
- **Question every source.** Ask why it says what it says. A company's press release is marketing,
  not evidence; separate facts from opinions.
- **Read past the first page.** Snippets are teasers. Open the full article, the docs, the code.

## Workflow

Before anything else, read both reference files in this skill's directory:

1. `references/config.md`: depth levels, source tiers, confidence scoring.
2. `references/report-template.md`: the report's format.

### Phase 1. Understand and plan

1. **Depth.** It counts as chosen only when the message contains one of the exact words `quick`,
   `standard`, `deep` or `exhaustive`. "A thorough look" or "quickly" does not count. With no exact
   word, ask which depth and wait for the answer:
   - `quick`: 1 to 3 searches, about 2 minutes
   - `standard`: 3 to 6 searches, about 5 minutes
   - `deep`: 5 to 10 searches, about 10 minutes
   - `exhaustive`: 10 to 20 searches, about 20 minutes
2. **Type**: `factual`, `comparative`, `exploratory` or `exhaustive`.
3. **Sub-questions**: 3 to 7 specific questions that together answer the request and build on each
   other.
4. **Search plan**: 1 or 2 queries per sub-question, specific rather than broad. For a tool or
   framework, plan a GitHub pass: find the repo, then read it and its key issues and pull requests.
5. **Show the plan and stop.** Depth and type, the sub-questions and how they connect, the planned
   queries, the search count and the time it should take. Then ask: "Here is the research plan.
   Ready to go? You can 1) approve it 2) change the sub-questions 3) change the depth 4) add focus
   areas."

   Phase 2 starts only on the user's explicit approval ("yes", "ok", "go", "looks good"). Any change
   they ask for means revise the plan and show it again.

### Phase 2. Search and gather

For each result:

1. **Relevance** (0 to 1): is it directly useful?
2. **Read it in full**: every Tier 1 and 2 source and any substantial result. For GitHub, the real
   files, issues and pull requests.
3. **Facts and reasons**: note why a source says something, not only what.
4. **Track it**: URL, title, date, tier (1 to 4, in config.md).
5. **Cross-reference as you go**: agreement raises confidence, and a contradiction needs resolving.

Follow the chains, rather than running flat parallel searches:

- **Entities**: product, company, competitors, market position; technology, uses, limits,
  alternatives.
- **Time**: today, recent changes, history, origins.
- **Depth**: overview, architecture, implementation, trade-offs.
- **Cause**: what is seen, the immediate cause, the root cause, the wider factors.
- **Triangulation**: official docs and repos for facts, independent analysis for perspective,
  forums and issues for real-world experience. Praise found only in press releases is a warning
  sign.

### Phase 3. Checkpoint after every round

After every search round, ask yourself: did I answer the core question or collect tangents? Did I
read in full or skim? Which contradictions are open? Do the sub-questions connect?

Then run the checkpoint with the honest state of the research:

```bash
python3 "<this skill's directory>/scripts/checkpoint.py" <<'JSON'
{
  "depth": "standard",
  "round": 1,
  "total_sources": 4,
  "sub_questions": [
    {"question": "What does X cost?", "answered": true, "confidence": 60, "source_count": 2, "best_source_tier": 1}
  ],
  "contradictions": ["Vendor says 2x faster, the independent benchmark says 1.2x"],
  "gaps": ["No data newer than 2024 on adoption"]
}
JSON
```

It prints a verdict and exits 3 for CONTINUE, 0 for PROCEED:

- **CONTINUE**: do another round, aimed at what its "Next actions" list names, then run it again.
- **PROCEED**: write the report.

The rules:

1. The report waits for a PROCEED verdict.
2. The checkpoint runs after every search round, with `round` one higher each time.
3. Confidence is honest. One weak source is 20 to 30%, not 70%.

Confidence, roughly (the formula is in config.md):

| evidence | confidence |
|---|---|
| 1 source, Tier 3 or 4 | about 20 to 30% |
| 1 source, Tier 1 or 2 | about 40 to 50% |
| 2 Tier 2 sources agree | about 60 to 70% |
| 3 or more Tier 1 or 2 sources agree | about 85 to 95% |
| sources contradict | 50% at most until resolved |

Replan when it stalls: confidence under 40% after 3 rounds means new queries; contradictions in
more than 30% of findings means go to authoritative sources; a sub-question that opens a bigger one
gets split; a dead-end query gets new words or other sites.

### Phase 4. Write the report

Only after PROCEED. Follow `references/report-template.md`, with every section its depth needs, and
save it as `research_<topic>_<YYYYMMDD>.md` in the current folder. This is a report only: the user
decides what happens next, so the run ends with the report, with no code written and nothing
changed.

How to write it:

1. **Answer first.** The executive summary gives the conclusion, then the evidence.
2. **One narrative across sub-questions**, each building on the last.
3. **Analyse.** "Evidence points to X (A, B and C agree), qualified by Y because of Z" beats "A
   says X. B says Y."
4. **Every comparison table gets 2 or 3 paragraphs** on what it shows.
5. **Surface contradictions**: vendor against independent, numbers that differ, optimists against
   pessimists. Say which side has the stronger evidence and why.
6. **Cite every claim** inline as `[Source](url)`.
7. **The sources table** lists every URL with its date and tier.
8. **The confidence** stated matches the last checkpoint.

## Quality bar

- At least 3 independent sources for each key claim.
- Primary sources (official docs, papers, repos, announcements) ahead of secondary ones.
- Dates on anything time-sensitive.
- Facts kept apart from opinion and analysis.
- Only sources and URLs that were really found and read.
- Cross-references between sub-questions for `deep` and `exhaustive`.
