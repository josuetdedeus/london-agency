# Good morning

**To start:** double-click `Start site.bat`. It needs Node 22 or later and installs nothing. The pull request is [here](https://github.com/josuetdedeus/london-agency/pull/1).

**Finished.** Both designs and all twenty houses, each with plans, a timber model, a dated record, drawbacks and yearly costs. The private brief, live on both home pages. Comparison, day planner, kept houses, and the record of what has left the page. The assistant, which also works without a key. *Second Reading*, a small buyer's site that questions ours. A kit for other agencies in `community/`.

**Your three reviews are done.** After the third: Lodgepole Camp opens on the lake with your crop, Dark Timber has its upper floor, Lantern House has a slate door, The Tide House says what its first picture is, and the western headline takes three lines on a phone. I read every other caption and introduction against its description, and corrected nine captions and two introductions.

| Newest reviewer | Score | Before |
|---|---|---|
| Design juror, London | 7.0 | 7.2 |
| Design juror, The West | 7.3 | 7.5 |
| Challenge judge | 7.6 | 6.1 |
| Wealthy buyer | 6.7 | 5 |
| Copy editor | 5.8 | 6.5 |
| Security | 7 | 8 |
| Accessibility and speed | 7 | |

The newest design juror was told to be harsher. The security tester found seven faults, two of them breaking what the site promises about the private brief. All are fixed and tested. Every score came before the fixes that followed it, and nobody has scored the site as it is now. The log is in `JUDGING.md`.

**The stronger design: The West,** narrowly. Its large type and empty space are harder to mistake for another agency's site. London reads better on a long page.

**Still unproven**
1. **A real AI model.** None has answered a question here, because there was no key. The official check passed without that step. Connect your key and try "What is wrong with Lantern House?", then "Match my private brief".
2. **The photographs, on this machine.** It cannot load them. Look at Lodgepole Camp's opening, at Dark Timber's model beside its picture, and at captions generally, since I had only the written descriptions.
3. **Windows itself.** `Start site.bat` was read and its command was run on Linux. The double-click was not tried.
4. **A few attacks.** The security tester did not reach direct attacks on the bridge, viewing requests or hostile spreadsheets in the kit. `JUDGING.md` has the full list.
5. **The music is a draft,** made by code: a slow guitar, wind and a stove. To replace it, put another file at `site/sound/west.m4a`.

**Three decisions for you**
1. The name. **Droveway** is in place: the green road for walking cattle to market, which both countries had. **Harthold** and **Fallowmere** are the runners-up. All three were clear in a web search, and none has had a trademark check.
2. Which design to lead with, or whether to keep both. Set `"show"` in `settings.json`.
3. Whether visitors should see a second type and colour setting. I switched it off after a juror said it looked undecided. Set `otherTypeAndColour` to `true` to bring it back.
