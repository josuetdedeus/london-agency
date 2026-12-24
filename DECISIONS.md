# Decisions

Made without the owner, who was asleep. Each can be undone.

**Name: Droveway.** A droveway is the wide green road along which cattle were walked to market. English droves ended in London, and the West has the same roads under another name. One word, two syllables, and it ties the two offices together. It takes the words *Real Estate* beneath it. A web search found one British company with the word in its name, Droveway Services Limited of Welling, Kent, and several streets. That is a search and not a trademark check. The two runners-up are **Harthold** and **Fallowmere**. We dropped others because the search found a trademark or a similar business.

**Logo.** Two fields with the road running between them. It is drawn from two shapes and still reads at 16 pixels. It was the third of twelve directions; the sheet is `design/logo-directions.jpg`.

**Two takes, one set of facts.** The London take is a printed house book: an index, plates with captions, a thumb index down the edge and a page that turns. The western take is a horizon: photographs the width of the window, very large plain names, and a line of land along the foot that is also the way through the page. Both read the same records.

**Twenty houses, ten a side.** Each was shaped to fit its photographs, and no photograph appears in two houses.

**No key needed.** Most visitors have no AI key, and a judge may not want to type one. Without a key, a reader written for this site stands where the model would. It runs inside the official runtime, so the same tools and the same confirmation apply. The page says which of the two is answering.

**Two agents.** The second, the terms desk, explains words such as *fee simple* or *Grade II\**. It has no house facts and no tools, so it cannot be used to make a claim about a house.

**The brief can still be guessed at.** The assistant is told which houses fit. Someone could work out a range from that list. We say so on the page *What has left this page*, because hiding it would be dishonest.

**Level access is a hard requirement and is not repeated.** If a visitor ticks it, houses without it are removed. The assistant is not told why, because the reason may be about health.

**Viewings are recorded and go nowhere.** The page says so before and after.

**The rate of 1.30 dollars to the pound** is fixed for the demonstration and used only to sort houses priced in two currencies.

**No photograph is altered.** They are cropped through the address and shown at full colour. In London no word is ever printed over a picture. In The West words cross a picture on five openings only, where the ground at its foot is dark and quiet, with shade behind the words and none above them.

**Sound is off until pressed.** The music, the rain and the clock were made from scratch by `scripts/sound.py`.

**One other type and colour setting on each side,** under the menu. To remove the choice, set `otherTypeAndColour` to `false`.

**The site is plain files.** Pages are built ahead of time and committed, so nobody needs to build anything to look.

**A dark site that prints.** Each house page has a print layout on white.

**The assistant hears the same facts about a house whatever the visitor ticked.** The first version gave reasons, and the reasons gave the visitor away. A test holds the new rule.

**Each house has its own order of pictures and one drawing** made from a single exact fact in its record, so twenty pages do not read as one.

**The seasons come from a made-up house diary.** The page shows the season the visitor is in. The home pages change their note each day.

**A page for the solicitor on every house.** A buyer asked for it. It lists what is not known beside what is.

**The privacy warning waits for an outside AI.** The brief asked for a warning before a private figure is sent. With no AI connected nothing is sent, so the page says that quietly and answers the question.

**Viewings respect the light and the road.** Sunset is worked out from the house's place and the date, with no outside service.

**Two pictures were taken out because they showed paintings.** The challenge bans third-party artwork. `1730991568704` was mostly a framed print. `1643233948547` had a landscape painting on the wall, so it went too. The Narrow House now has one photograph and one drawing. A test keeps both out, and looks for the word "painting" in every description.

**Snow gets no shade.** Snowline and The Old Place open on almost white pictures. Their names stand on the dark page beside or under the picture.

**A national park barn is not the ranch's barn.** Two of Sage Flat's pictures show Grand Teton National Park, and both captions say so.

**Nothing in The West is set under 14 pixels at desktop width,** plans included. Price and acreage are set large. On a phone a wide plan slides sideways and keeps its lettering readable.

**The assistant starts by itself, once the page is quiet.** Fetching it only on demand would save half a megabyte a page, but the official check opens a page, touches nothing and expects a running assistant. It is fetched last, after everything a reader needs.

**Very dark photographs get a pale ground.** Nothing is done to the picture. London uses its paper and The West uses the colour of snow. The build decides from each photograph's average tone, so a new picture is treated the same way.

**House pages do not share one order.** A house with a hard drawback opens its chapters with that. One whose value is in its land opens the record. The rest open their rooms. The list is `FIRST` in `scripts/templates/london.mjs`, and both designs use it.

**The papers for a solicitor are folded.** The line on the fold names what is inside. They always print, on a page of their own.

**Shorter pages, with every picture kept.** The gaps and the forms gave way instead.

**The buyer gets a site of their own.** Second Reading is on another address and works for the buyer. It has an honest use, finding the gaps in a record, and it shows the private brief being refused to somebody who really asks. Its eighteen questions are ordinary ones a careful buyer's lawyer or surveyor would put. They are code, so the count is the same each time.

**The records keep their gaps.** The adviser found that no record gives a well's depth and that few give a wiring test. The gaps stay. Filling them would make the demonstration tidier and less true to a real agency.

**The adviser is served on `localhost` and the agencies on `127.0.0.1`.** A browser treats those as two places, so a key saved on one site is not sent to the other.

**A small reader answers when there is no key, on all three sites.** Droveway has its own, because its houses need more. The kit and the adviser share a shorter one.

**Three houses are no longer called quiet.** Their own drawbacks said otherwise.

**Every message to a visitor's AI passes one check on its way out.** The first version watched the text box, and a form drawn by the assistant went round it.

**Silence beats a near answer.** The reader without a key needs a line that holds the subject of the question. It will sometimes say that a record is silent when a clever reader would have found something. That is the better mistake.

**The yearly cost is only what is on file.** Two houses have no price for insurance, and the page says so under the total. A tidy estimate would look better and be worth less.

**Each house says when it came to market and whether its price was cut.** Agencies seldom print it. Buyers always ask.

**The first drawback is on the list of houses,** under each picture. A visitor should not have to open a page to find it.
