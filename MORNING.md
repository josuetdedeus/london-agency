# Good morning

**To start:** double-click `Start site.bat`. It needs Node 22 or later and installs nothing. The pull request is [here](https://github.com/josuetdedeus/london-agency/pull/1).

**Your review of `745d1cc` is done, all five points.**
1. Film: a desktop window never goes below 2560. Lost frames count only after two seconds of steady play. It takes two bad clips in a row to step down, good clips bring it back, and nothing is stored.
2. The dark shade belongs to the bar and leaves with it. The ending film has none, so the bar there is off-white.
3. The opening has shade behind the words, the controls and the bar. The rest is at full brightness.
4. The letter has your three lines. Change them in `data/brand/note.json`, then run `npm run pages`. The history is on About this site only.
5. Photographs ask for a larger file. See the note below on how to measure them.

**Four clips play at 2560 even on a fast desk,** because their 4K files are over the 35 Mbit/s rule: the sunrise (43), the park (41), the misty valley (42) and the lake at the ending (65). The other two in the opening, the horses and the rest play at 3840. If you want those four in 4K too, raise `HEAVY` in `scripts/templates/parts.mjs`, or send lighter clips.

**Measuring photographs.** Chrome gives `naturalWidth` in page pixels for these pictures, so at a density of 1.25 it reads 20 percent low when the file is right. Read `w=` in `currentSrc` instead. By that measure the fifteen were just large enough, with nothing to spare. They now have at least 15 percent to spare. One picture is short because its original is: the first one of Lodgepole Camp, 1,450 pixels across after its crop, is enlarged by 30 percent where it fills the window.

**Please look at these.** This machine cannot reach Pexels or Unsplash, so I worked with drawn stand-ins.
1. The opening: is the sunrise bright enough now, and does the headline still read over it?
2. The top of the split, the horses and the ending with the bar away.
3. In the console, `document.querySelectorAll("video")` and each `videoWidth`, after five or six cuts. Expect 3840 or 2560.
4. The mansion houses run from second 2 to 9, to stay clear of people. Check for number plates.
5. The four history sources on About this site. I could not open the pages.

**For you to choose**
1. The letter, in `data/brand/note.json`.
2. The name. Change `settings.json`, then run `npm run build`.
3. Your handwriting. Save it as `data/brand/handwriting.svg` or `.png`, then run `npm run pages`.
