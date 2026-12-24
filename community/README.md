# House records, for any agency

This folder lets another estate agency do what Droveway does with its own listings. It holds a small record format and one script. The script reads a listings file and writes a website whose assistant answers from the records, says when a record is silent, and lets other sites' assistants ask questions too.

## Make a site from a listings file

You need Node 22 or later, and git for the first step.

```bash
npm run setup
```

```bash
node community/make-site.mjs community/example-listings.csv --name "Harbour & Fell" --out my-site
```

```bash
npm start -- --site my-site
```

The first command fetches the official Agentic Web tools once. The folder it makes is plain files, so any static host can serve it. The assistant works without an AI key: a small set of rules reads the records on the visitor's device. [example-site](example-site) is what these commands made, and `npm start` shows it being questioned by a buyer's site. We ran the official conformance check on the example and it passed.

## The listings file

Use a spreadsheet saved as CSV, or JSON. These columns have a meaning. Only the name, place and price are required.

| Column | What to put in it |
|---|---|
| Name, Place, Price, Currency | The currency is three letters, such as GBP or USD. |
| Bedrooms, Summary, Status, Link | Status might be For sale or Under offer. It is repeated wherever the property is named. |
| Has | Features, separated by semicolons. A buyer's private brief is matched against these. |
| Worth knowing | Drawbacks, separated by semicolons. |
| Source, Checked | Who says so, and the month it was checked, such as 2026-10. |
| Photo, Photo alt, Photo by, Photo credit | One https address, what it shows, who took it, and a link to them. |

Any other column becomes a fact with its heading as the label, so nothing in your file is lost. An empty cell stays empty. The assistant then says "The record does not say".

For more than one source per property, more pictures or longer records, write JSON. The full format is in [house-record.schema.json](house-record.schema.json). Every fact has a label, a value and a source, and should have a date.

## Three rules worth keeping

1. **A fact without a source is marked as unsourced.** The script writes "Source not given" on the page, where buyers can see it.
2. **Drawbacks are part of the record.** The assistant is told to give one whenever it recommends a property. If the list is empty, the page tells buyers that nothing is recorded and that they should ask.
3. **The private brief stays private.** A buyer's ceiling and refusals are read by the page in their own browser. The assistant is given the names that fit. A clever reader could still guess a range from those names, so the page never claims otherwise.

## What it does not do

It does not take enquiries, payments or bookings. The generated assistant needs the visitor's own AI key. The records, the comparison and the private brief work without one.
