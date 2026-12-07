# Lessons

From building a 20-minute talk with this kit, and from every round of review it went through.
Each one cost a round once; follow them first time.

## How a presenter usually works on a deck

- **They brief in their own notes and speak the detail.** Each slide's `script/<id>.md` holds their
  talking points in their own voice, not slide copy. Start each file from their brief, marked as
  such, so they can rewrite it in their own words.
- **They review in the browser and send screenshots,** often of one element. Look at the
  screenshot first, then find the element in the code.
- **They ask in bursts.** One message can hold five changes across three slides. Make a list, do
  every item, and say per item what changed and how it was checked.
- **Timing matters.** Agree the minutes per section up front. Steps per slide are speaking beats;
  a slide with nothing to say on a press is a press too many.

## What reviewers asked for, again and again

- **Fantastic, never lazy.** People notice a blink between slides, an element vanishing after the
  rest, text a few px off centre, a row growing when its text arrives. Check every transition in
  both directions before saying it's done.
- **Real things only.** Real documents, real screen recordings (sped up, still playing while the
  points beside them change), real prices, the real tool's real output. Ground each number in its
  source and say where it came from; no invented examples, no claims of a query that wasn't run.
- **Right about the facts.** When a slide says what a tool does, check that it really does it,
  and not some other system in the chain.
- **Sparse copy.** One line per idea; the talk carries the rest. Cut explanatory ledes and labels
  the slide doesn't need. No em or en dashes anywhere (`tools/dash-check.py`), and the presenter's
  own voice in the notes: contractions, "I", plain English for the audience.
- **Nothing secret, nothing sensitive.** No credentials, no connection details, no real stake or
  margin figures (redact them).
- **Each look its own.** A look that tries to be clever (an Art Deco take on the brand was tried)
  loses to the brand's own. A section about a product of its own can switch to that product's look,
  starting exactly where that section starts.

## Content: claims, quotes and proof

- **A quiz has to be genuinely hard.** "Which of these said it?" only works when the audience
  really can't tell: real quotes, with part of each hidden and revealed on a press. Too-literal
  picks give it away.
- **Real clips.** Download what the presenter links (yt-dlp) and let them trim; play the clip
  under the quote with who said it.
- **Proof on the board, detail in the talk.** A claim gets a proof slide: a few sourced facts
  shown briefly, the sources kept in the deck's `research/`, anything unverified kept off the
  slides until checked.
- **Say exactly what's true.** When a slide counts or quantifies, check it against the source
  before anyone asks "are you sure this number is right?".
- **Name the safety, briefly.** When a slide shows an AI tool doing real work, say what keeps it
  safe (it was checked for secrets, there are checkpoints, a person presses submit).

## Showstoppers

Every deck should leave the room wowed: creative, engaging and professional on every slide, and
above all in the transitions.

- **A handover, not a fade.** Going forward, the outgoing slide vanishes at once and the incoming
  one draws its exact last frame, then moves: zoom into the part the next slide explains, zoom
  through it into what's inside, zoom back out to the whole picture. Export the outgoing slide's
  last frame as a component and start the next slide from it.
- **Words earn their place.** Cut the eyebrow the header already says, the title over every
  scene, the lede under it, the captions on a diagram's links. Once the graphic explains a press,
  the text goes; the one line that stays is set where it looks best, big, in the space the content
  left.
- **Each actor its own symbol.** When a diagram has several actors (people, services, agents),
  each gets its own line symbol, drawn in one style, that plays once as it arrives. The brand mark
  stays the brand mark.
- **Ambient motion fires, it doesn't stream.** A diagram's links come alive as dots that fire at
  random, like neurons, a couple at a time, in colours that mean something, each node flashing as
  one passes. A constant stream of dots is too many; a quick shot down a side branch now and then
  reads better than a steady one.

## Restraint

- **Decoration plays once, then rests.** A sparkle spinning, the dot grid pulsing everywhere, a
  mascot animating on a loop: all were asked to stop. Idle motion is a choice, not a default.
- **Fewer words and headers.** "Just remove the title." "Make the subheader the title." A
  highlighted word does more than a sentence.
- **Look for stray text.** A leftover fragment made it onto a slide once; read every slide's text
  in the browser before showing it.

## Making a logo or mascot

Work from a reference the presenter gives, not from imagination: invented shapes got rejected
until a real reference was traced. Offer two or three versions made different ways, and keep the
script that makes them in the deck's `design/`.

## Corrections, by kind

| kind | what was said | the rule |
|---|---|---|
| timing | the name box appeared before the zoom landed | reveal text only once the thing it labels has arrived |
| motion | a tile blinked between two slides | anything meant to stay put across slides must not fade with the page |
| motion | brackets vanished after the rest of the page | every element leaves with its page (`slideV`, `AnimatePresence propagate`) |
| motion | the burst should be bigger, quicker, off the screen | when an effect is liked, more of it is wanted, never less: go further |
| motion | no dot ripple on the explosion | one effect at a time; extra flourishes compete |
| layout | the payoff text overflowed, then the row grew to fit | rows get their final height up front |
| layout | the titles under the icons should be centred | centre what sits under centred things |
| state | struck cards were dimmed | strike through, stay opaque |
| chrome | the header showed on a screen meant for one thing | a screen meant to have one thing on it has only that thing |
| chrome | a cursor blinked top left all section | a cursor blinks twice and goes |
| clicks | two brackets came on two presses | things that make one point land on one press |
| copy | "Built with" and a product's name | a logo can stand in for the word |

## Working rules for the agent

- **Keep images small.** Every image read is resent on each later call, and the model API rejects
  requests over a byte limit long before the context fills. 1000px JPEGs at quality 60, contact
  sheets under 1400px.
- **Slow motion to check an effect:** temporarily divide its clock (`/ 10`, marked `TEMP-SLOW`),
  screenshot, then put it back and grep that the marker is gone before going on.
- **Check opacity, not just looks,** for blinks: sample the element's computed opacity (walking up
  its parents) every 60ms across the change.
- **Lanes, for a big deck:** one agent per section or look, each owning its folder, its class
  prefix, its `script/<prefix>-*.md` and its `public/<look>/`. One owns `Deck.tsx` and `slides.ts`;
  the others ask before touching them, and say when they're done. Refer to slides by id.
- **Several agents, one deck.** When sections are built separately, the transitions between them
  come out inconsistent. Share one motion vocabulary (`src/motion.ts`), and walk every join between
  two lanes' slides in both directions before handing back.
- **Say what's really wrong.** Diagnose before explaining, and explain the actual cause (a single
  oversized request is not "the conversation is too long").
- **Everything durable goes in a repo, never `/tmp`.** A reboot once took the media tooling with it.

## The day itself

- A clicker (they send PageDown/PageUp or the arrow keys), and the laptop on localhost. A contents
  slide after the title whose rows jump to each section.
- The last slide carries the hosted address (`docs/hosting.md`), so the room can find the deck
  afterwards.

## Building the media

- **Screen recordings:** speed them up (3x worked for a form-filling demo) and keep them playing;
  the slide's points change beside the video instead of stopping it.
- **Time-lapses:** classify every frame, find each segment by the density of active frames, take
  the frame nearest each window's median to kill jitter, hold the first and last frames a moment,
  ffmpeg `deflicker`, 1280x720 libx264 crf 24 `+faststart`, 10 to 28s each. Raw footage stays out
  of git (`media/raw/` is ignored).
- **Stills for every video** (`design/posters.sh`), for the hosted copy.
- **Logos:** official files only, each from its owner's own source, with each source written down
  in a `SOURCES.md` beside them.
