# Decisions

Joe's verdicts on the site's design, newest first. Each one stands until he changes it.

## 2026-12-08: English keeps its white, with a thin dark edge

- 2026-12-08: English stays white on the strips with a thin dark edge so it clears 3:1 against every era colour. Joe: 'Yeah, you can fix both those issues'
- 2026-12-08: Edged everywhere, the film page's strip read dark grey, since its thin windows were mostly edge. Option B: only white at least 4 px wide gets the edge (the talk-lane bars, the wall's longer runs, the share cards); thinner white stays as it was. Joe: 'Babel: b'

## 2026-12-03: no e2e run before every push; film pages stop shifting when the font loads

- Offered a pre-push hook running the e2e tests locally (the push before had failed CI on two stale e2e assertions): "doesn't that take forever that sucks It just makes everything take forever and it eats it has a super CPU intensive process". No hook; CI's e2e run stays the gate.
- Offered a fallback font sized to Bricolage's metrics, so film headers stop moving when the web font loads (Black Panther's page: CLS 0.10 live): "Yeah, fix everything".

## 2026-12-03: every dataviz-reviewer finding gets fixed

- The dataviz-reviewer's first site review (14 findings: what the script count can't see, n on the trust and genre bars, "not detected in the speech" instead of "never heard", strip labels by size, one 3 s threshold for "none", film counts on decades, blue meaning one thing, share-card rows on one time scale, and the smaller ones): "Yeah, fix everything." Earlier verdicts stand: the fixes are captions, labels and counts, not redesigns.
- Shown Babel's film-page strip before and after, with each window drawn at its true width instead of at least 2 px (the strip goes from looking mostly talk to its real 17%), and purple (#5b2a86) for the fifth language colour in place of brown, so Spanish and Russian don't merge under deuteranopia: "y". Both ship.
- The reviewer's second pass left four open: chart hover content out of keyboard reach, Babel's Japanese unlabelled on phones, the 3 s rule judged on rounded seconds (eight films count on 2.5 to 2.9 s), and red and green still close for colour-blind readers: "yeah - fix those".

## 2026-12-03: every other-language moment says what's being said, in its language and in English

- "When a human being is scrolling over it, they want to understand what that scene was about, what it was saying." The strip's caption and the scene cards show the words as spoken (the run's saved transcripts) with English: the film's own subtitle where it has one, else our translation. No new GPU jobs and no paid API ("you want me to spend money on this thing that I didn't even fucking need?").
- A lone scene card was "way too big": it now keeps a normal card's width.
- Shown Marty Supreme's cards, where a long Japanese line and its English cover most of the still: "That's fine if it gets crowded. The point is the language." Both lines stay on the cards.
- Where the English comes from stays off How it works: "It's not how the parser works. That's just how the site works."
- The original-language line stays Whisper's transcript, not a subtitle track in that language: Joe asked why we don't use subtitles, then left the call to me ("whatever is best"). I'm Still Here's Portuguese track is European Portuguese translated back from the English ("Todos falam de nós"), where Whisper has what the actors say ("Tá todo mundo lá fora falando da gente"). Lines where Whisper looped on one phrase ("da filha, da filha, …") are dropped.

## 2026-12-03: CI skips decisions-only and mockup-only pushes

- Offered skipping CI for commits that only touch `DECISIONS.md` or `.mockups/` (each such push ran the full suite and cancelled the deploy of the code push before it): "Yeah, you can do that." A push that changes anything else still runs every check before it deploys.

## 2026-12-03: language pages keep the 3-second threshold

- Offered a 30-second cutoff for which films count under a language (to drop noise like CODA's 3 s of Italian), after checking it would also drop real lines (Amadeus's and Titanic's Italian) and 21 of the 47 language pages: "That's fine, you can skip it." A film counts under every language its film page lists (3 s or more); each card says how much.

## 2026-12-02: every film page shows its scenes' stills and a frame a minute

- Asked for images from the scenes on the "longest scenes in another language" cards of every film page: each card shows a still from inside its scene.
- Offered the frame-a-minute scrubbing for all 351 films, not only the 25 pilot films (about 240 MB in the repo): "Yeah, fix everything."

## 2026-12-02: every list newest first

- "On all the pages, can we go from most recent to least recent? So I want like 1970 at the bottom." Every list of films, years, eras and decades runs 2025 first: Every film, Years, each group page and its default sort ("Newest first"), the home wall, share-card rows and the numbers page's decade rows. Charts with time running left to right keep 1970 on the left, and a year page's arrows stay older left, newer right.

## 2026-12-02: numbers page round 4: the genre and director charts link out; page vs screen, by decade and IMDb get redone

- On the numbers page, clicking a genre or a director should open that genre's or director's page ("if you click on a genre, can it take you to that genre page? Same with the director list"). Done: the genre bars and director names link.
- Page vs screen's scatter: "this thing looks confusing to me. I don't like it." It goes back to the script chart he approved for Nightingale on 2026-11-30 (one named row per English-language film, open circle for the script, a dot for the film), in the site's colours.
- By decade "is just a shitty table" and "weird". Joe wants to see whether recent decades have more languages, and suggested putting each decade's colour where the numbers were. Mockups A to C in `.mockups/numbers/round4.html`.
- IMDb's languages vs what you hear: no table, and no numbers. "We have a table within a table, which visually looks terrible." Mockups A and B in the same file.
- Picks: page vs screen as mocked up ("looks so much better"), but "In the film, in its era's colour" is confusing: the key has to restate what each mark and colour is. Clicking a film's name (Traffic, Lion, The French Connection) opens its page. By decade: A (bars in each decade's colour) and C (languages by decade), both kept; C needs hover, and its square sizes are hard to compare "but it's okay". IMDb: A (each film's listed languages as chips, then one square per listed language).
- The folded "As a table" links come off the numbers page. Each chart's figures stay as a hidden table for screen readers, its links out of the Tab order. The languages-by-decade squares become one size, shaded by minutes, instead of sized.
- "Where the minutes are": "Can you make the films the color of the decade they belong to?" Each film's block takes its decade's colour, the same six shades as "The languages" chart.
- Of three more places for decade colours (mockups in `.mockups/numbers/colour.html`: the trust rows, genre bars split by decade, the record cards), "fix everything": all three. Each trust row's bar is in its decade's colour, each genre's bar splits by the decade its minutes come from, and each record card has a decade stripe under its still and its year in that colour.

## 2026-12-02: the site bar sits on one line; group cards keep their timeline strips

- Of the site bar with logo 4 at a mid width (his browser at 180%): "The header looks terrible." The search had dropped onto a row of its own. It now shrinks to stay on the logo's row, and the logo's strip, the current page's underline and the search's rule share one bottom line.
- Offered the timeline strips back in place of sorted bars on the grouped share cards (numbers, years, directors, genres, and any director or genre over 12 films): "Do that." Each row is a group's films end to end, oldest first, with names in their own column.
- The film page with the moving nominees chart: "the page looks pretty good."

## 2026-12-02: the star and palm say what they are

A friend couldn't tell what the star and palm icons meant. Of a key under the intro (option A) or a short label in each icon's chip (option B), Joe picked B. The list, the film cards and the home page's year view now show "Best Picture" and "Cannes" chips; the full prize stays in the tooltip, and the film page keeps its long labels.

## 2026-12-02: launch now, before Nightingale's piece

- Asked whether to hold the public launch until Nightingale runs the Babel Strip piece on January 22, 2027: "We can launch it now. That's fine." The site goes public on 2026-12-02; the long write-up still waits until mid-February.

## 2026-12-02: Genres, Directors and Years are reached from Every film

- Of three ways to make the group pages easier to find (a "Browse" link in the top bar, all three in the top bar, or the group pages' own Genres, Directors, Years row on Every film), Joe picked C: Every film gets that row, with "All films" first, and the top bar stays Films, Numbers, How it works. All three in the top bar ran off a phone's screen.

## 2026-12-01: numbers page round 2: richer hover cards, a key for every colour, a clearer ceremony chart

- Hover should show more than the name: "having a picture or a screenshot or the movie poster" and "more detailed information". Clicking through to the film page is good.
- The director chart's colours had no key: "There should be like a legend." Every chart needs its encodings explained: "You're weirdly missing a lot of details that makes clarity about what these things mean tricky."
- "Each ceremony's nominees thing is kind of weird." The international members line "is like fine" but "still not super clear what's going on there". Three replacements mocked up.
- Of the three (A: stills on a timeline, B: before and after 2016, C: bars per ceremony), Joe picked A: each mostly-foreign nominee's still at its ceremony, the nominee rules (5, 10, 5 to 10, 10) as a band under the axis, and the 2016 recruiting marker.
- The site isn't live yet ("The site's not live yet"), so nothing waits on the Nightingale date before launch.

## 2026-12-01: a numbers page that shows the data, not an analysis

- Of 15 section ideas for a numbers page like Punc's and Bechdel's, Joe picked 12: the typical film vs the tail over the years, when the Academy changed, IMDb's list vs what you hear, page vs screen, where in the film, how far to trust these, by genre, by director, by decade, the languages, concentration, and records. Winners vs nominees, set abroad, and the results that didn't hold are out.
- "I don't want to do an analysis on it... just give the data and visualize it in our site style": no hypothesis verdicts or tests on the page, just the data, charted. Mockup first.
- The mockup (`.mockups/numbers/`): "lgtm".

## 2026-12-01: one template for genre, director and year pages; the film page's bar charts go

Joe said the genre page "is especially bad" and the group pages "look different than the other pages". He wanted hover effects, better internal linking, a page for each year's nominees, and "more interesting" charts than bars on the film page. His picks from the mockup:

- 1A: genre, director and year pages share one template: the group's own wall (point at a row for the film), then film cards with a hover lift and a sort toggle, then links to other genres and to directors.
- 2B: the Genres, Directors and (new) Years index pages are ruler rows: each group's films as dots on one 0–100% line, with the group's share marked.
- 3A and 3B: a page per year's nominees, with previous and next year; "Also nominated in 1994" on a film page gets a "See all 5" link to it.
- 4: the bottom of Every film links to every genre, director and year.
- 5B: the language bars become the film's talk as one strip sorted by language; pointing at a language lights it up on the film's strip.
- 5C: "Among the nominees" becomes every nominee plotted by year and share, with this film's year-mates ringed.
- 5E: "The script against the screen" becomes a slope chart of every film with a script, this one in ink.
- Not picked: tiles with a mini wall for the index pages (2A), the dot ruler on group pages (1B), a waffle chart (5A), a beeswarm (5D).

## 2026-12-01: the wall gets one line of headline numbers

- Asked whether the home page should carry its findings as text, since crawlers can't read the canvas wall: yes, as one line under the wall ("Across all 351, 5.7% of the talk isn't in English; 155 films have none."), computed from the data.

## 2026-12-01: the live site shows the films' own English subtitles and the saved frames

- Asked whether the live site may show the films' own English subtitle lines (about 15 films, the ones whose subtitle track covers their other-language dialogue) on the still and the scene cards, plus the frames saved every 10 seconds for the 26 pilot films, as short excerpts: yes.
- Only the lines spoken in another language are shown, not a film's English dialogue.

## 2026-12-01: round 16 verdicts: talk lane, scene cards, genre and director pages go in

- The words-per-minute lane under the strip (4A) goes in, to try, with a subtitle that says what it is.
- The longest scenes as cards placed on the strip: "I like that. We should add that."
- Genre pages: "Let's use those." A little long, "maybe that's fine." Director pages: "That looks fine."
- The mockups are too wordy: "you're so wordy."

## 2026-12-01: mock up real subtitles on the still, scene cards and a talk waveform; genre and director pages wanted

- Of seven film-page ideas, Joe picked three to mock up: real subtitles on the still (the line spoken at that moment, with its English translation), the longest scenes as cards placed on the strip, and a strip whose height follows words per minute. The comic strip of language switches, the contact sheet and extra TMDB stills weren't picked.
- Joe asked whether speakers could be named from the subtitles. About 50 films' English subtitles name some speakers ("COBB:"), but the voice clusters can't carry those names to other lines (in Inception, Cobb and Arthur share a cluster), so "who speaks what" is out.
- Joe wants landing pages like Bechdel Script Test's, for genres, directors or actors. Mockup first.

## 2026-12-01: less explaining on the home page, and the film pages need more visuals than text

- "You're over explaining stuff, and then it's confusing." The wall's "Hover a row to lift it out. Click a minute to pin it" line is gone, and the first screen's line no longer says "Here's how to read one" with "How it was measured" under it (How it works stays in the site bar).
- The mid-page "Every film as a list" link is gone; the footer keeps it.
- The wall's "1974 nominees" and "The Godfather Part II" buttons named a film nobody had picked. They appear only once a pin picks a film.
- Film pages are still too text-heavy: "We just have like bar charts and the strip and then some text. That's not enough. I want it to be more visual and interactive," and more caption-based. Mockups first.
- Wanted: a small icon on a film that won Best Picture or the Palme d'Or. Mockup first.

## 2026-12-01: the language colours are darker, so every one stands off every era colour

Of three ways to handle language colours that blurred into the orange and blue era bands (keep them, darken them, or give each stretch an ink edge), Joe picked the darker colours (option A). Ink edges turned most short stretches into black lines.

- Each colour is the least darkening of the old one that reaches 3:1 against every era colour (WCAG 1.4.11): red #a60d26, blue #1a46c2, green #105f2d, teal #055a6e, grey #56524d. Ink and brown already passed.
- Amber darkened would have matched the brown, so the eighth colour is a dark magenta, #9d174d.
- test/colors.test.mjs fails if a colour drops under 3:1 or the CSS swatches stop matching the strip.

## 2026-12-01: a film page's strip moves up into its era-coloured band, with the home page's labels

Of three film-page directions (home-style labels with nothing else moved, a white page laid out like the home page, the strip moved up into the band), Joe picked the strip in the band (option C).

- The era-coloured field stays. The strip, its hour marks and its key move up inside it, under the title and the still, so a film page reads as one block.
- On a phone the strip comes before the still, so it's on the first screen; before, it started below the fold.
- The labels work like the home page's: each one straight above where its language is first heard, English included, with the time, a swatch in that language's colour and the name, in up to three rows, as many as fit. The old row of labels at the far left with elbow lines is gone. The language's own name stays in the table below, which lists every language.
- A label still lights its language up on the strip, and pressing it again steps through its scenes.

## 2026-12-01: the header and first screen are "How to read a strip"

Of six header directions (letterbox film frame, a wordmark built from the 351 strips, the films stacked as a tower, every language set at the size of its minutes, a labeled strip diagram, and a scroll through 55 years), Joe picked the labeled strip diagram (option E).

- The old first screen didn't work for him: "that bar underneath of it with like the fake babble strip is like kind of confusing. I don't like how the header looks on desktop or mobile." The unlabeled band of the first 30 films' strips is gone.
- The first screen teaches how to read one strip before the wall shows 351 of them: one film (Babel, 2006, first) drawn large, a leader label with a colour swatch where each kind of minute appears (English, each other language, no one talking), as many as fit without overlapping, so a phone shows fewer, and a playhead that runs through it while the still's burned-in subtitle changes. Drag along the strip or use the arrow keys to move it; "Read another film" swaps in the next one.
- The playhead runs by itself on load. This bends the "nothing animates on first paint" motion rule, because Joe asked for movement. It stops as soon as the visitor touches the strip, and doesn't run under reduced motion (the whole film shows, every label on).
- The site bar loses its boxes: the name with a small strip mark, Films and How it works as plain links, and the search as an underlined field. One row plus the links on a phone, instead of three boxed rows.

## 2026-12-02: every page gets its own share card, in the site's branding

- Joe: "I want them social share cards for every page. I want them to be unique and say what they are, but still like have this type branding." Today only film pages (a bare still) and Numbers have their own; every other page shares the home screenshot.
- Ten logo ideas and ten share-card systems are mocked up in `.mockups/brand/index.html` for his pick.

## 2026-12-02: logo round 1: riff on A, B and C; share cards: one tinted still, one strip, the era colour

- Logos (`.mockups/brand/index.html`): Joe likes A (underline strip), B (subtitle brackets) and C (three eras) most. A "works great", but its strip runs longer than the name, which he doesn't like. He likes B's bracketed name, and C and B as favicons. Next: seven riffs on those three.
- Share cards: he likes card 2's era colours with the strip in them, and wants one picture on the card, stylized in the page's colour. One strip, easy to read: card 6 (wall slice), the one recommended, had so many lines behind it that it was "confusing to tell what's happening", and several others had too many strips.

## 2026-12-02: logo round 2: 1 and 4, lined up exactly; share cards: K2's look, no small text, no unexplained numbers

- Logos (`.mockups/brand/round2.html`): Joe likes 1 (strip cut to the name) and 4 (the strip between the brackets). In 4 the strip no longer lined up with the bracketed name: "I need these things to line up." A strip under a wordmark starts and ends exactly where the wordmark's ink does, checked by measuring the pixels, not the text box.
- Share cards: Joe likes K2's look (the tinted still full-bleed with one strip). The logo goes bigger and in one colour, never on a white box ("looks terrible"; K3's logo straight on the colour works better). No small text: too much of it, too small, and nobody can tell what the card is. The page's name can stay off the card, since the link preview prints it; the card says what the page shows and why to care, as visually and in as few words as possible. No big numbers without saying what they are ("I hate when you just put like giant random numbers").

## 2026-12-02: the logo is 4, [Babel Strip] with the strip cut to the brackets; share cards need to say what the site is

- Logo: Joe picked 4 from `.mockups/brand/round3.html`: the bracketed name with Babel's strip under it, starting and ending exactly at the brackets' ink. He likes it and its one-colour strip on the cards.
- Share cards (round 3, R1-R3) aren't there yet: "Each of the director's nominees, minute by minute. What does that mean? That's not clear." The cards don't yet make clear what the site is. Next: iterate on clarity.

## 2026-12-02: share cards: C1's question, with a layout that fills the card

- Of round 4 (`.mockups/brand/round4.html`), Joe likes C1 most: the headline is the question the page answers ("How much of this film is in English?"). It's "enticing and kind of explains what's going on a little bit, but still encourages people to click through." The cold read had recommended C5 (name, finding and a key); Joe prefers the question.
- C1's layout is off: a big empty gap under the question on the film card, and empty space left of the strips on the director and year cards. Next: C1's question with a layout that fills the card.

## 2026-12-02: share cards: Q2, a question that names the page

- Joe picked Q2 (`.mockups/brand/round5.html`): logo 4 in one colour on the page's still, tinted in its era colour; the question names the page ("How much of Inglourious Basterds is in English?"); under it the strip, or one strip per film on a director, genre or year page, at full width with each language in its own colour on a film; a one-line key and "Start → end" along the bottom.

## 2026-12-02: on the home page, a film opens its own page

- Joe: "for the homepage, when I hover over, I wanted to open that films page, not do the like on-screen effect. I'd rather just have them take it to the full film page." Picking a film on the home page goes to its film page instead of pinning it in the on-screen panel.
- Asked whether the pinned-minute panel and the wall's year and film zoom steps (reached only by pinning) go too: yes, remove both. The wall stays all 351 films, with its hover cards and the language spotlight.

## 2026-12-02: cut the guess hint; more links to film pages; the numbers page moves and says less

- The "Drag the bar, or use the arrow keys, then check." line under Guess first goes: Joe: "That thing fucking sucks."
- Joe wants more links to film pages wherever the site names a film.
- The numbers page is too wordy ("nominees not in English 21 best pictures were mostly in another language each sits in a ceremony that nominated... you're adding too much on here, overexplaining everything"), and so is its languages section. He'd like the data to transform and animate between views at the press of a button (on the nominees and on the numbers page), and the languages shown by era or decade, so a rise like Korean's, or Portuguese overtaking Italian, shows. Thinking out loud; mockups first.

## 2026-12-02: numbers page, round 1 verdicts

- Languages: keep the live chart, every language stacked across the eras, all visible at once. No Play button, and none of round 1's race, grid or small-line versions.
- Wording: one plain sentence per chart is fine ("21 Best Picture nominees were mostly in another language."), and saying where the data comes from is fine.
- The languages chart goes third on the numbers page.

## 2026-12-02: numbers page, round 3 verdicts

- The languages chart: B2, the live stacked bars split by decade (each era's colour, light for its first decade and full for its second).
- Saying less (C) is fine.
- IMDb's languages: D3 (what IMDb lists vs what you hear, four films, then the count for all 351) is fine, but Joe dislikes tables and finds it a weak chart: it moves way down the page.
- The dots that move between views (A) look better after round 3, but the move was too fast to follow: redo it with the motion rules.
- The dots' motion after the redo (three beats: old labels out, dots travel on a 1 s ease-in-out arc in a left-to-right wave, new labels settle): "that feels better".

## 2026-11-30 to 2026-12-01: verdicts made in the research repo, before the site had its own file

Moved word for word from `babel-strip/DECISIONS.md` on 2026-12-02, oldest first. The 2026-12-01 deploy hold is replaced by "launch now, before Nightingale's piece" (2026-12-02) above.

- **2026-11-30: The explorer site gets a palette of its own, strips included.** Asked whether the site keeps the blog post's pink strip on a light ground, takes its own palette or matches Bechdel Script Test's pink and black, Joe chose a fully own palette: the site's strips needn't match the post's charts. Bechdel's code, CI and tests are reused, not its look.
- **2026-11-30: The explorer site's repo is `JoeKarlsson/babel-strip-site`, private until launch.** Local preview only, no GitHub Pages; it goes public on Joe's go after Nightingale answers, so the explorer isn't visible before it's offered to them.
- **2026-11-30: Explorer site concepts to mock up: optical soundtrack, subtitle spotting list, departures board, editing bench.** Picked from ten concept ideas, over the interpreter's booth, the Tower, a language atlas, sheet music, a card catalog and a spectrogram. Brainstorm and mockups before any further plan decisions.
- **2026-11-30: Round 1 of the site mockups looked too alike; push the concepts further.** "These all look kind of the same." The four options (`.mockups/site/round1.html`) shared one layout (header, search box, a rectangle of 351 rows, a facts grid) and differed only in color and type. Round 2 builds each concept's own object into the layout itself.
- **2026-11-30: Go deeper on the caption track; make it readable and draw on Joe's saved inspiration.** Of round 2 (projection print, caption track, transit, trim bin), the caption track "is the most interesting one", and its home page works, but every film page was "incredibly hard to read" and the set "looks like a shitty site". Joe: "I have a ton of design inspiration in there, and it feels like you're utilizing none of it." Round 3 iterates on the caption track only, using `~/.claude/knowledge/website-inspiration.md` and the design library's palettes and type pairings.
- **2026-11-30: Round 3 was palette swaps; push the caption idea itself, and bring in the films.** "These just all feel like palette swaps... it's a film. Can't we have, like, film clips playing or like notable scenes." The caption track marking foreign speech stays ("the idea of like using a captions track to note foreign films is a good idea"), but white text on black boxes "sucks". Next round: variations that change how captions are used, not their colors, and film media once Joe decides what the site may show.
- **2026-11-30: Caption ideas to mock up: 2, 3, 7, 10, 12, 14, 15.** From fifteen caption ideas, Joe picked bilingual karaoke captions, a wall of language names in their own scripts, film stills with burned-in captions, a subtitle editor's timeline, broadcast safe areas, one long sideways reel of captions, and a DVD subtitle menu as navigation. He didn't answer which film media the site may show, so the mockups use TMDB stills locally (the way Bechdel Script Test shows posters) and the question stays open.
- **2026-11-30: Round 4 (seven caption ideas) "aren't really doing it": too abstract, too much text, and the point doesn't come through.** Joe liked the looks of the language wall, the karaoke captions, the broadcast safe areas ("the brutalist part"; it "shows the data well") and the sideways reel, but each was confusing or overwhelming. The wall and the karaoke don't show "these languages over time increasing". The karaoke's play bar "sucks". The subtitle editor has too much text and confuses. The reel isn't clear ("I can see this flopping pretty hard"). The DVD menu "doesn't really look like a DVD menu".
- **2026-11-30: The explorer's home page shows the trend in one picture, and any film is easy to look up.** Asked whether the home page's picture may make the rise in other languages visible (no words claiming it) before Nightingale answers, Joe said yes: "that's kind of the thesis I want to show." Finding a film and seeing exactly how much of it is in each language must be easy, not necessarily from the home page. Design order from here: the picture first (one row per film by year, other languages lit, English faded), then a look built from the parts Joe liked in round 4.
- **2026-11-30: Round 5 keeps its colors and layout; it needs much richer hovers, pictures, more brutalism, and a clearer key to the strips.** Joe likes the era colors, and the layout is "okay". But hovering should show "way more detail" and pictures; "it's still not super easy to understand what's going on with the table, like what the different strips are"; and he wants "more brutalism".
- **2026-11-30: Round 6 is "looking better"; the hovered film's row pops out.** Round 6 added hover cards with the film's still and that minute's caption burned in, a "how to read a row" key and heavier brutalism. Joe asked that hovering make the current film's row pop out, so it's easier to scrub through and see.
- **2026-11-30: The site's bar: artistic, editorial, respected, well designed, interactive.** Joe: "I want to make this feel like artistic editorial respected well-designed interactive. I want to utilize the web medium to its fullest extent to explore language and film." The goal line of the site's brief, above a plain data explorer.
- **2026-11-30: Round 7 borrows five moves from the research moodboard (`.mockups/site/moodboard.html`).** Joe picked R7 (Information is Beautiful's "Based on a True True Story?": click a moment for its timestamp, still and detail, with previous and next), R2 (Shirley Wu's Hamilton: a filter lights the matching moments and fades the rest), R6 (The Pudding's Gyllenhaal Experiment: guess first, then see the answer), R10 (Bret Victor's Ladder of Abstraction: one control from one film to one year to all 351) and R8 (The Pudding's pop lyrics piece: show the method running on one example). None of his saved sites (S1-S8) was picked for this round.
- **2026-11-30: Build from round 7 (`.mockups/site/index.html` and `r7-how.html`).** "That looks better. Let's keep building from this one." Next: a real footer, and the lifted row on the wall holds its film while the pointer stays inside it, so moving up or down a little doesn't switch films.
- **2026-11-30: Round 7 notes: the landing page is too wordy; redo its header from the inspiration first.** Joe: "It's very wordy, especially like the landing page. I want it to be more visual, especially in the header... Let's look to our inspiration again." Also: "Guess first" is fun but not loved, so it moves later on the page. "How to read a row" is "a little talky", and its colors confused him because each era band has its own color; so English becomes one white in every era (grounds keep the era colors) and the key shrinks to a line. The lifted row's line didn't sit under the mouse (it drew at twice its size on a Retina screen). The film page's language labels confuse: lines that don't point at anything, only some stretches named, no color code, and unclear whether the share is of the film. Those pages get more work after the header.
- **2026-11-30: Landing header: B, stills behind the type (`.mockups/site/headers.html`).** Joe: "I like B a lot": a giant "Babel Strip" with real nominee stills over and behind the letters, each with its subtitle burned in ("[speaking Korean]") and a highlighter title label. C (letters made of minutes) "has potential", but visitors wouldn't understand it: it showed about one minute in every 35, sampled across the films, while its caption claimed every square was a minute ("there's no way that's one minute per film"). A (title over the wall) wasn't picked.
- **2026-11-30: Landing first screen: B2 (`.mockups/site/clarity.html`).** A stranger shown header B cold was about 75% sure what the site was: no strip in sight, "heard minute by minute" vague, and only foreign films shown, so it looked foreign-only. B2 tested at 90%: each still sits on its film's whole strip, with the minute shown marked; an English film (Rocky) and a mixed one (The Godfather Part II) join the foreign ones; a plain line under the name says what was measured and what a strip is, with the key; and the wall's first rows rise into the bottom of the screen as "All 351 films, oldest first". Picked over B1 (the same without the wall).
- **2026-11-30: Every strip on the site responds, and the spotlight reaches everything.** Joe: a strip that "doesn't do anything" is confusing, so the first screen's strips scrub their stills and its rising rows hover and pin like the wall. Spotlighting a language (Deutsch) must show the same way in the lifted row, the hover card and every other strip, not only the wall. Hovering has to be precise on thin stretches: the card shows a close-up of 31 minutes, and the lifted row's line sits exactly under the pointer.
- **2026-11-30: After the design review: fix everything it found; spotlight buttons also name the language in English; the pinned panel doesn't stay over the first screen.** Joe: "fix everything the design review finds". Asked whether the spotlight buttons (日本語, 한국어…) should also show the English name: yes. Asked whether the pinned panel should stay open when scrolling back up over the first screen: no. Next: The Godfather Part II's film page, within the review's constraints (every named language reachable from the strip, readable names, nothing cut off at 320 px, "of the dialogue" next to the numbers) and Joe's complaints (labels that point at nothing, only some stretches named, no color per language).
- **2026-11-30: The film page should show far more of the data.** After the language-coloured strip and table: "Keep pushing it... we have a ton of data analysis we did on the blog post. I feel like we're just barely scratching the surface of what we can show there visually." The film page grows views built from each film's published data (voices, loudness, speech rate, the models' certainty and the judges' votes, script vs screen where there is one, listed vs heard languages, how the film sits among the nominees), shown as data, not as the post's argument.
- **2026-11-30: The film page's new views are hard to read.** Joe: "You just have like voice one, voice two. That doesn't really mean anything to people," and "listing things... a lot of data that is very hard to read." More data is wanted, but each view has to mean something to a stranger: plain labels (no "Voice 1"), a point a reader gets in one glance, fewer long lists.
- **2026-11-30: The mockup is good enough for V1; build the Astro site.** Joe approved the round-14 mockup (`.mockups/site/index.html`, the film page as rebuilt for readability, and `r7-how.html`) as the starting point: "It looks good enough for a V1. We'll keep iterating on it." The build starts in the private repo `JoeKarlsson/babel-strip-site`, from Bechdel Script Test's site, reading only the public dataset.
- **2026-12-01: The site lives at babel.joekarlsson.com, hosts its own film stills, and waits to deploy.** Joe: "let's host the images on our own site. We're gonna use babel.joekarlsson.com" (dictated as "babble.joecarlson.com"). The stills are copied from TMDB once and served from the site in the sizes each place needs, instead of hotlinked. Before launch: finish the stress test, add a sitemap, run the launch checklist and the reviewer agents. No deploy until Joe says go (after Nightingale). The local preview works the way his other sites' does: a background server on whatever port is free, found with `npm run dev:url`.
- **2026-12-01: Site stress test: launch without waiting for Nightingale, with every page in the plan, and judge it by visits at 30 days.** Asked when the site goes live, Joe picked "now, before they answer" over waiting for Nightingale's publication day; the pitch already told them the explorer and dataset are public. Asked what launches, he picked everything in the plan: Languages, a page per language, decade pages, Data and About, on top of V1 (home, 351 film pages, How it works, Privacy, 404). New pages get mockups first, per the site process. Success: 1,000+ visits in the first 30 days means build more; under 300 means maintenance only.
- **2026-12-01: Only the blog post waits for Nightingale; the site deploys once it's ready, which it isn't yet.** Joe: "I want you to wait to deploy the blog post, but the website you can launch", then, on seeing it: "the site is not ready to launch at all. I'm saying like we can eventually deploy it. Don't let that be a blocker for us working on it, but this site is not ready to go yet." Nightingale doesn't gate the site; Joe's say-so that it's ready does. No deploy, DNS or robots change until then.
- **2026-12-01: B2 stays for now, but Joe isn't in love with the site; he'll run his own design pass.** Shown B3 (header B's giant name, layered stills and scroll drift brought back, `.mockups/site/round15.html`): "B2 is okay. I'm like rethinking the whole thing." The strip under each first-screen still "doesn't add anything. It just feels confusing." He wants the site more interactive, "things to like move"; that waits for his design pass. Meanwhile: the footer's closing reel says only the film's name ("we're at the bottom of the page, we know what a Babel strip is by then"); every film as a list becomes its own index page; the TMDB credits come off the site; no separate About page, How it works covers it.
- **2026-12-01: The TMDB credit goes on the privacy page only.** After hearing that TMDB's terms ask for a credit, Joe (in the other site session): "You can put it on the privacy page, the TMDB credit." The footer stays clean.
- **2026-12-01: Host the site on GitHub Pages.** Joe: "I want it hosted on GitHub pages." No Cloudflare proxy in front.
- **2026-12-01: The first screen's stills lose their strips.** Joe, on seeing the header unchanged: the strip under each still "doesn't add anything. It just feels confusing." The strips and their "Its strip, the whole film" captions are gone; the stills, their timecodes and burned-in captions stay. The rest of the header waits for his design pass.
- **2026-12-04: The 404 lists six Best Picture winners as film cards (option A, `.mockups/404-films/a.html`).** Joe: "for Babel go with A". Under "No film here", "Best Picture winners with the most talk not in English": the two winners per era with the highest share not in English, picked at build time from the data, as the site's own cards with their strips, then the links. Picked over B (the six nominees with the highest share, mostly not in English, fewer titles a visitor knows) and C (nine winners as wide strips with no stills).
