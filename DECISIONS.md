# Decisions

These were made without asking the owner, at the owner's request. Each can be undone.

## Name and look

**Drove, with Homes small beneath it.** Cattle were walked to London along drove roads, and north to Montana a century and more later. The name is a working one and sits in `settings.json`. We have not checked it against trademark registers.

**The mark is an arch made of two doors.** One house is in town and one is far from it, with the road between. On its side it is a D. It is also the window that opens the film. Five other directions are in `design/logos.html`.

**One site, ten pairs.** Each pair shares one thing that both records say, such as water, a library or a road that closes. London and England are always on the left. The list is `data/pairs.json`.

**Six pairs on the home page and ten on the Houses page.** Ten full-width moments made the home page longer than anyone would scroll.

**One grade over everything.** Clips from sixteen people have to feel like one place. It is a few percent of colour and contrast in CSS, and the files are untouched.

**Film at the top of three houses only:** Sage Flat, Cottonwood Fork and Small Hours. Those clips are true to the house. The Tide House had the Thames clip until we saw that it shows the Houses of Parliament, which is not Rotherhithe.

**The three facts of a house sit with its one sentence,** on green beside a picture. The brief put them after the pictures, where they left most of a screen empty.

**The split says three things.** London and The West, then a library and a horse, then rain and a fire. That is the idea of the site without a sentence to explain it.

**The film opens on a row of London mansion houses.** The wet street at night showed road signs, a trade mark and number plates, so it is gone from the whole site.

**The green grade is half what it was, and warm clips have none.** The shade behind white words is now a neutral dark, because a green one turned gold to olive.

**Dark Timber shows its whole picture.** In a wide window the photograph stands at full height on the right and melts into a soft copy of its own edge, with the name on the soft part. Cropped to the window, it lost the porch.

**The library title never leaves the screen.** On a desk it travels with the pictures and is whole at each end. On a phone it stands still above them.

**The evening sky ends the home page only.** On other pages it was half of what there was to see. They end with the name and the links.

**A house opens in full light.** Only its name has a shade behind it, dark enough for white words over a pure white picture. A dark photograph gets less.

**Two of the ten pairs on the Houses page meet edge to edge,** with their words across them. The other pictures there are lower than they were, so the page is shorter.

**One pair goes past sideways.** The library and the view move from side to side while the page is held still, so the pairs do not all have one shape. With less motion switched on, it stands still.

**The list says "London and England".** The brief asked for London. Four of the ten are in Norfolk, Suffolk, Oxfordshire and Rutland, and a buyer would call them that. The menu and the home page still say London.

**The bar at the foot of a phone steps aside** while the page is read, and returns on the way back up, at the top and at the end.

**Find your house always shows houses.** If nothing fits, it shows the nearest three and says what each one misses. Each house that fits says which wishes it meets.

**The Narrow House shows its timber model among its pictures.** It has one photograph, because two others had paintings in them and the challenge bans third-party artwork.

**The parts of a house are closed until opened.** Without JavaScript they are all open, and they all print.

**The sound follows the side.** Rain for a house in town, a slow guitar for one in the West, a little of both on the home page. It is off until pressed.

**Keeping a list of houses went.** It needed a page, a button on every house and a sentence to explain it. Comparing two houses and planning a day are still there. Ask does both.

**The rate of 1.30 dollars to the pound** is fixed for the demonstration and used only to weigh houses priced in two currencies.

## The records

**The records keep their gaps.** No record gives a well's depth and few give a wiring test. The gaps stay, because real records have them.

**The yearly cost is only what is on file.** Two houses have no price for insurance, and the page says so under the total.

**A national park barn is not the ranch's barn.** Two of Sage Flat's pictures show Grand Teton National Park, and both captions say so.

**Lodgepole Camp's first picture is always one fixed part of the photograph.** It leaves out flagpoles, a path, a fence and a sign. The crop is the `rect` in `data/photos.json`.

## The assistant

**No key needed.** Most visitors have no AI key. Without one, a reader written for this site stands where the model would, inside the official runtime, so the same tools and the same confirmation apply. The panel says which of the two is answering.

**It says once that this is a demonstration.** The first message says so, and answers do not repeat it. A question about what we suggest, or what a sum will buy, searches all twenty houses and shows a picture of each one it names. It says it again when somebody wants to buy, asks if a house is real or asks for a viewing. The records it reads still carry the label.

**Two agents.** The second explains words such as *fee simple* or *Grade II\**. It has no house facts and no tools, so it cannot be used to make a claim about a house.

**The assistant starts by itself, once the page is quiet.** The official check opens a page, touches nothing and expects a running assistant. It is fetched last, after everything a reader needs.

**Silence beats a near answer.** The reader without a key needs a line that holds the subject of the question. It will sometimes say that a record is silent when a clever reader would have found something.

**Viewings respect the light and the road.** Sunset is worked out from the house's place and the date, with no outside service.

## Privacy

**The answers can still be guessed at.** The assistant is told which houses fit, and someone could work out a range from that.

**Level access is a hard requirement and is not repeated.** If a visitor ticks it, houses without it are removed. The assistant is not told why, because the reason may be about health.

**The assistant hears the same facts about a house whatever the visitor ticked.** The first version gave reasons, and the reasons gave the visitor away. A test holds the rule.

**The privacy warning waits for an outside AI.** With no AI connected nothing is sent, so the panel says that quietly and answers the question.

**Every message to a visitor's AI passes one check on its way out,** typed or filled in on a form.

## Second Reading

**The buyer gets a site of their own.** It is on another address and works for the buyer. It finds the gaps in a record, and it shows a visitor's private answers being refused to somebody who really asks. It keeps its own plain, typed look, because it is meant to be somebody else's site.

**It is served on `localhost` and the agencies on `127.0.0.1`.** A browser treats those as two places, so a key saved on one site is not sent to the other.
