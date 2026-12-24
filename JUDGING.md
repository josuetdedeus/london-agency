# Judging log

Each round, one reviewer who has not seen the reasoning scores the site harshly and names its five worst faults with evidence. We fix the worst first. Scores are recorded as given.

The photographs could not be loaded on the build machine. Every reviewer so far has seen flat stand-ins of the same shape and average colour, so scores for photography are not really known yet.

## Measurements before round one, 24 December 2026

- axe-core, WCAG 2.2 AA and best practice, 17 pages at two widths, with menus and the assistant open: no faults left.
- Lighthouse, mobile and desktop, four pages: performance 100, accessibility 96 to 100 before the last fixes. Largest paint 1.2 to 1.5 seconds on simulated mobile, layout shift 0. **These are flattering**, because the photographs did not load. They need repeating on a normal connection.
- Official conformance check: pass, with the real model request skipped.
- Tests: 32 unit and 10 browser tests pass.

## Round 1: a design-award juror, 24 December 2026

| | Design | Usability | Creativity | Content | Total |
| --- | --- | --- | --- | --- | --- |
| London | 6.9 | 6.3 | 6.2 | 7.9 | **6.7** |
| The West | 7.2 | 6.0 | 7.1 | 7.8 | **6.9** |

"Neither is Site of the Day today. Both are solid Honourable Mention territory." The West came out ahead, narrowly.

**London, and what we did**
1. Every house page used the same template. Each house now has its own order and size of pictures, one of four covers, and one drawing made from a single exact fact in its record.
2. The assistant met "someone who cannot climb stairs, with £9 million" with "20 houses fit". It now understands that sentence and returns the one house that fits. When it understands nothing it says so and lists nothing.
3. A timid opening. The title now runs across the photograph at more than twice the size.
4. Dead space and a price list too early. The pictures come first and the list later.
5. Careless small type. Plan names move clear of the door swings, room sizes leave the plan on a phone, and the phone header is one solid row.

**The West, and what we did**
1. "Which ranches are open to cars all winter?" returned all ten. It returns the right four, with the road note for each.
2. The ridge at the foot of the page cut through the text. The ground below it is solid, the page darkens above it, and the part you have walked is lit.
3. Headlines ran into small print. Every large line has been set again by hand.
4. The timber model was far from its room list. It stays beside the list, the camera moves to the room you choose, and the room's photograph opens on the model.
5. Repeated layouts and empty black. Each house has its own picture order, and the plain pages start higher.

## Round 2: a challenge judge, 24 December 2026

| Usefulness of the agent | Originality | Craft and design | Correctness and safety | Clear in three minutes | Overall |
| --- | --- | --- | --- | --- | --- |
| 4.8 | 7.0 | 7.8 | 6.3 | 5.2 | **6.1** |

The judge tried to break it. Confirmation held, the bridge gave another site three reads and nothing else, and injected text did no harm.

1. **A viewing was requested for the wrong person.** Without a key, the assistant read a name and a day out of its own example. It now takes them only from what the visitor wrote, over several messages, and it understands "next Thursday".
2. **A privacy claim was false.** The reasons given to the assistant repeated what the visitor had ticked. It now gets the same fixed facts for a house whatever was ticked, and a test holds that. The record of what has left the page now survives a reload.
3. **It answered the wrong question.** "Which is cheaper?", "the second one", a misspelt name and a question about drawbacks all went astray. They work now, and it says so when it cannot follow.
4. **It failed the questions the site itself suggests.** Every suggested question on every page is now a test.
5. **The first minute read as a brochure.** Both home pages now open on a live brief: write on one side, read what the assistant hears on the other.

Two more things came from this round. `/agents/` lets anyone put the shared questions through the real bridge and watch two private ones be refused. Each house has a diary with a note for each season, and the home pages change theirs every day, so there is something new on a second visit.
