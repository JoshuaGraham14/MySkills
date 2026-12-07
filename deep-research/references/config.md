# Research configuration

`scripts/checkpoint.py` enforces the numbers below. Change both together.

## Depth levels

### Quick
```yaml
depth: quick
search_rounds: 1 to 3
min_sources: 3
confidence_threshold: 60
min_answered: 60%
time_budget: "2 minutes"
strategy: "search, extract, report"
use_cases:
  - Simple factual questions
  - "What is X?"
  - Quick verification
```

### Standard
```yaml
depth: standard
search_rounds: 2 to 6
min_sources: 5
confidence_threshold: 75
min_answered: 70%
time_budget: "5 minutes"
strategy: "plan, search, reflect, fill gaps, report"
use_cases:
  - Technology comparisons
  - "Should I use X or Y?"
  - Feature investigations
```

### Deep
```yaml
depth: deep
search_rounds: 3 to 10
min_sources: 10
confidence_threshold: 85
min_answered: 80%
time_budget: "10 minutes"
strategy: "decompose, search in parallel, cross-reference, iterate, full report"
use_cases:
  - Architecture decisions
  - Competitive analysis
  - Technology evaluations
```

### Exhaustive
```yaml
depth: exhaustive
search_rounds: 5 to 20
min_sources: 15
confidence_threshold: 95
min_answered: 90%
time_budget: "20 minutes"
strategy: "full decomposition, systematic search, multi-hop reasoning, verify every claim, detailed report with appendices"
use_cases:
  - Academic literature reviews
  - Market research
  - Security audits
  - Due diligence
```

## Source credibility tiers

```yaml
tier_1_authoritative:
  weight: 1.0
  examples:
    - Official documentation
    - Peer-reviewed papers (arXiv, ACM, IEEE)
    - Official announcements
    - Government and regulatory sources

tier_2_reliable:
  weight: 0.8
  examples:
    - Established tech publications (InfoQ, The Verge, Ars Technica)
    - Blogs by known engineers
    - Conference talks and proceedings
    - Well-maintained GitHub repos (over 1k stars)

tier_3_community:
  weight: 0.5
  examples:
    - Highly voted Stack Overflow answers
    - Reddit discussions (verified claims only)
    - Medium and Dev.to articles
    - Forum posts

tier_4_unverified:
  weight: 0.2
  examples:
    - Anonymous blog posts
    - Social media posts from unverified accounts
    - SEO content farms
    - Undated or unsigned content
```

## Confidence scoring

For each sub-question:

```
confidence = (source_count_weight × 0.3) + (source_quality_weight × 0.4) + (consistency_weight × 0.3)

source_count_weight:
  1 source:   0.3
  2 sources:  0.6
  3 or more:  1.0

source_quality_weight:
  tier 1 only:        1.0
  tier 1 and tier 2:  0.85
  tier 2 only:        0.7
  tier 3 or lower:    0.4

consistency_weight:
  all sources agree:   1.0
  minor differences:   0.7
  contradictions:      0.3
```

Multiply by 100 for the percentage the checkpoint takes.
