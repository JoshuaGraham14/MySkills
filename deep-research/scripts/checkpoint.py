#!/usr/bin/env python3
"""The deep-research checkpoint: decides, from the state of the research, whether to search again.

Run it after every search round with the state as JSON on stdin (or a file path as the argument):

  {
    "depth": "quick" | "standard" | "deep" | "exhaustive",
    "round": 1,                      # this round's number, starting at 1
    "total_sources": 4,              # unique sources read so far
    "sub_questions": [
      {"question": "...", "answered": true, "confidence": 60,
       "source_count": 2, "best_source_tier": 1}
    ],
    "contradictions": ["..."],       # optional
    "gaps": ["..."]                  # optional
  }

Prints a report and exits 0 for PROCEED (write the report), 3 for CONTINUE (search again),
2 for input it cannot read. Standard library only.
"""
import json
import sys

# Keep these in step with references/config.md.
THRESHOLDS = {
    "quick": dict(min_rounds=1, max_rounds=3, min_sources=3, confidence=60, answered=0.6),
    "standard": dict(min_rounds=2, max_rounds=6, min_sources=5, confidence=75, answered=0.7),
    "deep": dict(min_rounds=3, max_rounds=10, min_sources=10, confidence=85, answered=0.8),
    "exhaustive": dict(min_rounds=5, max_rounds=20, min_sources=15, confidence=95, answered=0.9),
}


def load():
    try:
        raw = open(sys.argv[1]).read() if len(sys.argv) > 1 else sys.stdin.read()
        state = json.loads(raw)
        for key in ("depth", "round", "total_sources", "sub_questions"):
            if key not in state:
                raise ValueError(f"missing {key!r}")
        for q in state["sub_questions"]:
            for key in ("question", "answered", "confidence", "source_count", "best_source_tier"):
                if key not in q:
                    raise ValueError(f"a sub-question is missing {key!r}")
        return state
    except (OSError, ValueError) as err:
        print(f"checkpoint: cannot read the state ({err}). See the docstring at the top of this file.")
        sys.exit(2)


def main():
    s = load()
    t = THRESHOLDS.get(s["depth"], THRESHOLDS["standard"])
    qs = s["sub_questions"]
    rnd, sources = s["round"], s["total_sources"]
    contradictions, gaps = s.get("contradictions") or [], s.get("gaps") or []

    n = len(qs)
    answered = sum(1 for q in qs if q["answered"])
    ratio = answered / n if n else 0
    avg = sum(q["confidence"] for q in qs) / n if n else 0
    low = [q for q in qs if q["confidence"] < 40]
    medium = [q for q in qs if 40 <= q["confidence"] < t["confidence"]]
    rounds_left = rnd < t["max_rounds"]

    issues = []
    if rnd < t["min_rounds"]:
        issues.append(f"Too few rounds: {rnd} of at least {t['min_rounds']}")
    if sources < t["min_sources"]:
        issues.append(f"Too few sources: {sources} of at least {t['min_sources']}")
    if ratio < t["answered"]:
        issues.append(f"Too few sub-questions answered: {answered}/{n} ({ratio:.0%}, needs {t['answered']:.0%})")
    if avg < t["confidence"]:
        issues.append(f"Average confidence too low: {avg:.0f}%, needs {t['confidence']}%")
    if low and rounds_left:
        issues.append("Sub-questions under 40%: " + ", ".join(f'"{q["question"]}" ({q["confidence"]}%)' for q in low))
    if contradictions and rounds_left:
        issues.append(f"{len(contradictions)} unresolved contradiction(s): check them against Tier 1 sources")

    verdict = "CONTINUE" if issues else "PROCEED"
    if not rounds_left:
        verdict = "PROCEED"
        if issues:
            issues.append(f"The {s['depth']} limit of {t['max_rounds']} rounds is reached, so write the report "
                          "and put what is still open under Uncertainties and Gaps.")

    bar = "#" * round(avg / 5) + "." * (20 - round(avg / 5))
    out = [f"VERDICT: {verdict}", "", f"Research checkpoint, round {rnd} ({s['depth']})", ""]
    out += [
        f"Rounds: {rnd} (between {t['min_rounds']} and {t['max_rounds']})",
        f"Sources: {sources} (at least {t['min_sources']})",
        f"Answered: {answered}/{n} ({ratio:.0%})",
        f"Average confidence: [{bar}] {avg:.0f}% (needs {t['confidence']}%)",
        "",
        "Sub-questions:",
    ]
    for q in qs:
        mark = "ok " if q["confidence"] >= t["confidence"] else ".. " if q["confidence"] >= 40 else "!! "
        out.append(f"  {mark}[{q['confidence']}%] {q['question']}: {q['source_count']} sources, best Tier {q['best_source_tier']}")
    if issues:
        out += ["", "Issues:"] + [f"  - {i}" for i in issues]
    if contradictions:
        out += ["", "Contradictions:"] + [f"  - {c}" for c in contradictions]
    if gaps:
        out += ["", "Gaps:"] + [f"  - {g}" for g in gaps]

    out.append("")
    if verdict == "CONTINUE":
        out.append("Next actions: do another search round on the issues above, then run the checkpoint again.")
        for q in low:
            out.append(f'  First: "{q["question"]}". Try new queries and other kinds of source.')
        for q in medium:
            out.append(f'  Then: "{q["question"]}" ({q["confidence"]}%). Find sources that corroborate it.')
    else:
        out.append("Ready: write the report (references/report-template.md).")
        if gaps:
            out.append(f"  Put the {len(gaps)} gap(s) under Uncertainties and Gaps.")
        if contradictions:
            out.append(f"  Present both sides of the {len(contradictions)} contradiction(s).")
    print("\n".join(out))
    sys.exit(3 if verdict == "CONTINUE" else 0)


if __name__ == "__main__":
    main()
