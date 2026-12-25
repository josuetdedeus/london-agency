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

## Round 3: a buyer with old money, 24 December 2026

| Trust | Beauty and calm | Information | Ease on a phone | Assistant | Overall |
| --- | --- | --- | --- | --- | --- |
| 5 | 7 | 5 | 6 | 3 | **5** |

London 5, The West 6. The photographs could not be loaded, so beauty was judged without them. This is a lower score than the round before, and it was earned.

1. **The plans did not work as houses.** Bedrooms opened into bedrooms, a dining room had no way to the kitchen, and records disagreed with drawings. All twenty plans were checked room by room and corrected. Stairs are now drawn and modelled clear of the doors that open onto them.
2. **The assistant answered a different question.** "How much does it cost to heat?" got the asking price. Questions with one right line in the record now get that line or "The record does not say". It stays on the house whose page is open.
3. **The facts of a first call were missing.** Every house now has a page for the solicitor, or the lawyer in the West: tax, energy or minerals, drainage, internet, rights or grazing terms, when it last sold, and why it is for sale. What is not known says so.
4. **The day planner sent people out in the dark, over closed roads.** It now works out sunset for each place and day, adds the snowmobile where the road is closed to cars, slows winter roads, and warns. The viewing form says the same before anything is confirmed.
5. **The privacy warning interrupted ordinary questions.** It now appears only when an outside AI is connected. Without one, a line under the chat says that nothing was sent.

Asked which houses were worth a call, the buyer chose Marsh Rectory and The Old Place. On phones the house pages are shorter, and nothing covers the notice that the house is a demonstration.

## Round 4: a copy editor, 24 December 2026

| London copy | West copy | Interface words | Documents | Overall |
| --- | --- | --- | --- | --- |
| 6 | 6.5 | 6 | 7.5 | **6.5** |

The editor read every record in full and sent 225 line edits. Nearly all are in.

1. **A joke at the end of the line, about 85 times.** Every speaker had the same dry wit, from the owner to the surveyor. Most are gone. No survey or agency line jokes now.
2. **The record contradicted itself.** The Tide House was said to touch the river, and its plan shows a terrace between them. Fourteen such faults were put right.
3. **Facts a specialist would laugh at.** Ivy does not turn red, so Sallow Hall now has Boston ivy, which does. Swallows do not nest outside bedroom windows. Inner London does not allow wood smoke.
4. **The brief page said the opposite of what it meant.** "Four houses fit everything you ruled out" now reads "Four houses pass everything you asked for".
5. **Money in words.** Records now use £ and $ throughout. Diary notes about May are no longer dated April. Western houses have an asking price, and English ones a guide price.

The West's opening line, "The road ends. The land goes on.", was called a poster slogan. It now says "Ten houses at the end of the road."

## An outside review with the real photographs, 24 December 2026

The first look at the site with the photographs loaded. No scores were given. The plans, models, writing and the two identities were called very good. Nine faults, all worked on:

1. **A picture of somebody else's painting** opened The Narrow House. It is gone, and so is a second picture with a painting in it.
2. **The openings were too dark.** Shade had turned the lower half of every first picture black. London now prints nothing over a picture. The West keeps shade to the bottom third of four dark pictures, behind the name.
3. **London's first screen was black.** The door now has its own half of the page, whole and unshaded, and the headline stands beside it.
4. **The rider in The West was covered.** The headline is one line across the horse's legs. The hat, the head and the sun are clear.
5. **Pale words on snow.** Those names moved onto the dark page.
6. **Pightle Farm opened on a plain field.** It opens on its timber frame. The field is small.
7. **Small type in The West was too small.** Captions are 16 pixels at 1440, and price and acreage about 30.
8. **On a phone the office tab covered London's text.** The foot of the window is now a bar with its own space.
9. **Sage Flat's first picture shows the park's barn.** Its caption says so.

The same faults were then looked for elsewhere: names over pictures on the West index, home page, menu and next-house links, and small lettering on plans, maps and drawings.

## Round 5: hostile security, accessibility and speed, 24 December 2026

| Security and privacy | Accessibility | Speed | Overall |
| --- | --- | --- | --- |
| 8 | 7 | 7 | **8** |

The reviewer attacked a copy of the site with false routers, foreign pages, script in every field and a hostile model. The brief never left the page.

1. **The Tab key wandered out of the assistant** into the page behind it. It now stays until Escape. On a phone the page behind cannot be reached at all.
2. **A dishonest model could say a viewing was booked after the visitor went back.** The page now writes its own line in the chat: nothing was recorded.
3. **The names of the houses that fit are still a clue.** This is a real limit, and the site already says so.
4. **Half a megabyte of assistant arrives with every page.** Fetching it only on demand was tried, and it failed the official check, which needs a running assistant on a page nobody has touched. It still loads last, and at once if somebody reaches for it.
5. **"Two million bricks" set off the privacy warning.** Counts of things no longer do.

Contrast of words over a truly white photograph could not be measured. After the outside review, no words sit over one.

## Round 6: a second design juror, from scratch, 24 December 2026

| | Design 40% | Usability 30% | Creativity 20% | Content 10% | Total |
| --- | --- | --- | --- | --- | --- |
| London | 7.2 | 6.9 | 7.3 | 8.3 | **7.2** |
| The West | 7.5 | 7.1 | 7.5 | 8.4 | **7.5** |

Told to be harsher than the first juror and to start on a large desktop and a tablet. The first juror gave 6.7 and 6.9. Pictures were drawn stand-ins with each photograph's real layout and tone.

1. **A drawing painted over a repair bill.** On The Tide House the water covered the line about £60,000 to £80,000. The water now stops at the foot of its own drawing.
2. **Pictures as dark as the page.** In London, any photograph this dark is now tipped on to a leaf of the pale paper, on the home page too. In The West it is laid on a field of snow, with the house's history beside it.
3. **Every house page was the same long form.** Pages are up to 3 screens shorter at 1920. The solicitor's page folds away. The diary stands beside the neighbourhood, and the questions beside the viewing form. The chapter that matters most now comes first: a hard drawback, the land, or the rooms.
4. **Dead space.** Gaps on The West's home page are about a third smaller. Narrow pictures have words or a second picture beside them.
5. **London's header let headings slide behind it.** It is solid now, with a hairline, and the wide titles have room above them.
6. **The private brief dropped its own idea.** The full page is now the same open book. What the assistant hears is in sentences, with the exact text one click away. The West counts in dollars and lists its own houses first.
7. **Names and pictures never met.** Wide pictures on The West's home page are kept to 60% of the window's height, so the name is in view with them.
8. **Plain side pages.** London's contents page has a picture that follows the pointer. The missing page and the empty kept page have a drawing each. On the home page the picture follows the line you are reading, so it works on a tablet.

## Round 7: a second challenge judge, 24 December 2026

| Agent usefulness | Innovation | Trust and safety | Spec and engineering | Design and polish | Community value | Overall |
| --- | --- | --- | --- | --- | --- | --- |
| 6.2 | 7.6 | 7.8 | 8.4 | 8.9 | 6.8 | **7.6** |

The first challenge judge gave 6.1. This one had not seen that report, and asked about 100 questions with no AI key.

1. **"What is my budget?" got a house record.** It now says "I was not told", with a link to every word it was given. The button beside the brief on both home pages asks that very question.
2. **Negatives were read backwards.** "Which ranch doesn't have bears?" listed nine ranches with bears. One helper now reads no, not, without and doesn't for every filter. The answer is The Old Place.
3. **"The record does not say", when it did.** Grizzlies, caretakers and noise are found now. Small talk, the photographs, the site itself and nonsense have their own plain answers.
4. **A form drawn by the assistant skipped the privacy check.** Every message now passes one check on its way out, and the check knows more ways of saying a private thing.
5. **A model with a key did not know which house was open.** It has a read-only action for that.
6. **A change of mind broke a viewing request.** "Actually Sunday" was taken as a name. Details can now arrive in any order, be changed or be dropped, and a planned day can be changed too.
7. **Three houses were called quiet against their own records.** The Tide House, Lantern House and Sage Flat have lost that word. A price typed as 4 500 000 or "four million" is now read, and one that cannot be read is refused in words.
8. **Sharing was a demonstration to itself.** There is now a second site on its own address, Second Reading, that works for the buyer. It reads any house through the bridge, lists what the record leaves out, puts questions to Droveway's assistant after a yes, and is refused the private brief on screen. The community kit now answers without a key, and the site it makes is one of the two agencies that Second Reading asks.

The judge also asked for the second setting of type and colour to go. It stays for now. It is one small link in the menu, and `settings.json` turns it off.

## Round 8: a second buyer with old money, 24 December 2026

| Trust | Taste | Usefulness | Houses as houses | The West | Overall |
| --- | --- | --- | --- | --- | --- |
| 7.1 | 7.8 | 5.6 | 7.3 | 6.4 | **6.7** |

The first buyer gave 5. This one tested the records as a man who has bought land before, and used the assistant without a key.

1. **It answered the question next door.** Asked about public access at a ranch, it read out the winter road. A line now has to hold the subject of the question. If none does, the answer is "The record does not say". If the subject is there and the figure is not, it says that first.
2. **Second Reading ticked questions nobody had answered.** "Not known" is no longer an answer, and a question in two parts is half answered by one of them.
3. **The brief asked for reasons and did nothing with them.** The form now says that they are for your own notes. Level access has moved to the list of things that rule a house out, because it always did.
4. **The comparison said "Nothing the other lacks".** That line has gone. It now sets the lawyer's papers side by side: tenure, tax, heating, repairs due, last sale and why it is for sale.
5. **The day planner sent people to a ranch after dark.** It refuses, names the house to leave out, and gives a start that would work if there is one.
6. **Figures a buyer would not believe.** Three asking prices came down. A log lodge with three bedrooms says so. Hard Winter Ranch gained its hay, herd, hunting, public access and what the manager means to do.

The buyer asked for one thing: what each house costs to keep for a year, in one figure. Every house now has it, with each bill, its source, the repairs due, and what is left out. The assistant can add it up, compare it and rank by it.

## Round 9: a second copy editor, 24 December 2026

| Voice | Accuracy and consistency | Interface words | Assistant's prose | Documents | Overall |
| --- | --- | --- | --- | --- | --- |
| 6.3 | 5.7 | 6.6 | 4.4 | 6.1 | **5.8** |

The first copy editor gave 6.5. This one read all twenty records and put more than 100 questions to the assistant without a key.

1. **"How much is the insurance?" got the asking price.** Bills by name are now read from the yearly bills. The sixty questions printed on house pages have their lines chosen by hand, and a test checks every one. The thread is kept after a house is named, a list can be narrowed, houses can be swapped in a planned day, and "book" is understood.
2. **Second Reading called a record silent when it was not.** It now knows that a neighbour's consent is a planning matter, and reads the insurance bill.
3. **The site said untrue things about itself.** The brief page claimed a warning that comes only with an outside AI. That sentence, and five in the documents, now say what happens.
4. **Records that disagreed with themselves.** Twenty-two visits to clear the snow, and not nineteen. Four houses have the garden they claimed, and Hard Winter Ranch no longer claims one. Pightle Farm and Lame Horse Camp are no longer called quiet. Viewings are never offered from a public holiday.
5. **One manner in every house.** Most of the things "you can hear", nine of the lists of three and five of the sellers' punch lines are gone.

We made about fifty of the smaller corrections. The history of each house and its diary now show their month.

## A second outside review with the real photographs, 24 December 2026

Made from the version before Round 9. No scores were given. Five faults, worst first:

1. **Names in The West crossed the lit windows, the water and the rider.** Every house there now shows its picture whole, with the name on the dark page below it. The home page does the same.
2. **Lodgepole Camp opened on what looked like a public building.** It opens on its great room. The other picture is out.
3. **The introductions shared one shape.** Fifteen have been rewritten. Two end on a hushed line and eighteen on a fact. A test checks it.
4. **The pages were too long.** On average a house page is 23 per cent shorter at 1440 on both sides. On a phone it is 33 per cent shorter in London and 25 per cent in The West. The Tide House on a phone went from 15,011 pixels to 9,764.
5. **A newcomer could not tell what was new.** Both home pages now open with the private brief in one sentence, and a test holds it against what the assistant is given.

## Round 10: a harsher design juror, from scratch, 24 December 2026

Seen on a small laptop, a tablet held sideways and a phone 360 pixels wide, with stand-ins drawn from each real picture's layout.

| | Design | Usability | Creativity | Content | Total | Last juror |
| --- | --- | --- | --- | --- | --- | --- |
| London | 7.0 | 6.6 | 7.0 | 8.3 | **7.0** | 7.2 |
| The West | 7.4 | 6.8 | 7.3 | 8.4 | **7.3** | 7.5 |

The juror called London an Honourable Mention and The West just under the line for a Site of the Day. The faults, worst first, with what was done:

1. **The drawing on each house page never appeared on some laptops.** It waited clipped to nothing, and the browser did not always count that as visible. The page now watches the section around it. A browser test scrolls four pages at four sizes, and we checked nine sizes by hand.
2. **On a phone the brief gave no answer in sight.** The answer was four screens below the first question. A bar at the foot now carries the count and goes to the houses.
3. **The model left the window when a room was chosen in London.** It stays in view, as it already did in The West.
4. **The motion was one slow fade.** Pictures now settle in half a second. The effort went into two moments: the brief on the London home page opens like a book, and the western skyline draws itself from west to east.
5. **The brief said sixteen houses and showed six.** The other ten are listed under the six, and the sum adds up.
6. **The line of land in The West ran across the text.** Below the opening picture it now sits inside the bar.
7. **The western home page and working pages were loose at the edges.** The words stand on the foot of the picture, the main button is on a phone's first screen, and messages and lists keep to the margin.

The private brief is now in large type in the western menu. The second type and colour setting has been switched off, because it read as a decision not yet made. Printed apostrophes are used throughout.

We did not take out "Demo, not for sale" from the assistant's answers. It is there on purpose.

## A third outside review with the real photographs, 25 December 2026

All 21 opening crops were looked at with the real pictures. Seventeen were right. Five faults, all fixed:

1. **Lodgepole Camp opened on a white modern room with an art print.** It is out. The lake is back, with the reviewer's exact crop at every width.
2. **Dark Timber was "all on one floor" under a picture with two.** It has a small upper floor at the east end, in the plan, the model, the rooms, the access line and the introduction.
3. **Lantern House has a dark slate door, and the words said green.** The introduction, caption and description are corrected, and the assistant reads from those.
4. **The Tide House's first picture was said to look to the City.** The caption says that it is the river and the Shard from high above.
5. **The western headline left one word alone on a phone.** It now takes three lines from 320 to 430 pixels.

Every other caption and introduction was then read against its picture's description. Nine more captions claimed something that the description does not show, such as candlelight, a creek or flowers from the garden. They now say what is there. Two introductions had the same fault, at Sallow Hall and Fallow Court.

## Round 11: a hostile security tester, 25 December 2026

Scores: privacy of the brief 7.5, the assistant's resistance 7.5, the bridge and other sites 7, hosting and the local server 7, robustness 5. Overall 7. The tester first gave 7.5, then checked the report against the saved output, withdrew several claims and added two faults.

Five requests to a model with a full brief in place held no ceiling, reasons or notes. Invented tools, extra arguments, planted scripts and `javascript:` links all failed.

Seven faults, each fixed. All have a test:

1. **A link in the chat such as `//other.test/p/` was fetched from the other computer** and its words shown inside our page. No script could run, but our page filled a planted form with the visitor's real brief. It needed a dishonest model and one click. The browser now treats the link as an ordinary address on this site.
2. **"Wiped from this browser" could be untrue.** A second open tab kept its own copy, and the next tick there saved it again. A wipe now reaches every tab.
3. **The missing page could be framed by another site.** The rule now covers every address except the bridge, which is meant to be framed.
4. **One damaged value in the browser's storage stopped the whole page,** and so did blocked storage. Now the visitor loses their notes and nothing else.
5. **A sum written with spaces, such as 7 200 000, was sent without a warning.** It is now caught, as are sums with dots or apostrophes.
6. **The local server gave out its header file** when the request was written with an encoded slash, and could be made to redirect to an odd address.
7. **The kit told the assistant which of the visitor's wishes each property met.** It now gives the same list whatever the visitor wished for.

Known and left: the warning also stops at public prices, and cannot catch a note put in other words or a sum split over two messages.

Not tested: a viewing request from start to finish under attack, direct attacks on the bridge, hostile spreadsheets in the kit, a hostile server behind the buyer's site, what printing or a shared address might reveal, very long or right-to-left text, and working offline.
