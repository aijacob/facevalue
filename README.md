<p align="center">
  <a href="https://aijacob.github.io/facevalue/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="assets/logo-dark.svg">
      <img src="assets/logo.svg" width="400" alt="facevalue, a banknote portrait generator">
    </picture>
  </a>
</p>

<h3 align="center">Put your face on money.<br>Any photo, engraved in real vector lines, on a banknote of your own.</h3>

<p align="center">
  <a href="https://github.com/aijacob/facevalue/actions/workflows/ci.yml"><img src="https://github.com/aijacob/facevalue/actions/workflows/ci.yml/badge.svg?branch=main" alt="Test status"></a>
  <a href="https://aijacob.github.io/facevalue/"><img src="https://img.shields.io/badge/web_app-open-c79a35" alt="Open the web app"></a>
  <a href="#questions"><img src="https://img.shields.io/badge/photo-stays_on_your_device-14342a" alt="Your photo stays on your device"></a>
  <a href="https://www.npmjs.com/package/facevalue"><img src="https://img.shields.io/npm/v/facevalue?color=c79a35" alt="npm version"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-Apache_2.0-14342a" alt="Apache 2.0 licence"></a>
</p>

<h3 align="center"><a href="https://aijacob.github.io/facevalue/">Make yours in the browser</a></h3>

<p align="center">
  <a href="#six-banknote-designs">Designs</a> &nbsp;|&nbsp;
  <a href="#turn-your-github-profile-into-a-banknote">GitHub notes</a> &nbsp;|&nbsp;
  <a href="#photo-to-engraving-as-svg">Photo to SVG</a> &nbsp;|&nbsp;
  <a href="#command-line">Command line</a> &nbsp;|&nbsp;
  <a href="#how-it-works">How it works</a> &nbsp;|&nbsp;
  <a href="#questions">Questions</a>
</p>

![A series of fictional banknotes in six designs, with a poet and a cat engraved as the portraits](assets/notes.gif)

**facevalue is a free, open source banknote portrait generator.** It turns any photo into a currency-style engraving made of vector lines and sets it on a fictional note, with your name, your number and a guilloche ornament generated from them.

- **Private.** It runs in your browser and the photo is never uploaded.
- **Sharp at any size.** Save as SVG or PNG, or print a sheet of A4.
- **No AI.** It is geometry, so the same photo and words always give the same note.
- **Three ways to use it.** [Web app](https://aijacob.github.io/facevalue/), command line and JavaScript library.

## Six banknote designs

![All six banknote designs: Treasury, Midnight, Upright, Town, Bond and Poster](assets/six.png)

| Design | What it looks like |
| --- | --- |
| **Treasury** | Woven border, big line-cut number, medallion portrait |
| **Upright** | Tall and modern, with the face on a colour fade |
| **Bond** | An old share certificate, balanced around the middle |
| **Midnight** | Pale lines on a dark sheet, with the face cut in light instead of shadow |
| **Town** | Small-town emergency money: rays, blackletter and a woodblock face |
| **Poster** | Flat colour, a number too big for the paper and rings that interfere |

Each one comes in ten inks. The web app shows your face on all six at once, so you can pick one or press "Surprise me".

## Turn your GitHub profile into a banknote

Type a GitHub username in the web app, or link straight to it:

```
https://aijacob.github.io/facevalue/?u=octocat&note=poster&ink=rose
```

The note uses that person's picture, name and total stars.

<details>
<summary><b>Keep one up to date in your profile README</b></summary>

Add this workflow to the repository named after you, as `.github/workflows/facevalue.yml`:

```yaml
name: facevalue
on:
  schedule: [{ cron: '17 5 * * 1' }]
  workflow_dispatch:
permissions:
  contents: write
jobs:
  note:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: npx --yes facevalue@1 --github ${{ github.repository_owner }} --out facevalue.svg
        env:
          GITHUB_TOKEN: ${{ github.token }}
      - run: |
          git config user.name "github-actions[bot]"
          git config user.email "41898282+github-actions[bot]@users.noreply.github.com"
          git add facevalue.svg
          git diff --cached --quiet || (git commit -m "Update my face value" && git push)
```

Then put `![My face value](facevalue.svg)` in your README.

</details>

## Photo to engraving, as SVG

![A photo of a bust, the same picture as a line engraving, and a close-up where each line swells and thins](assets/lines.png)

Tick "Just the engraving" to leave the note out. You get filled vector shapes that open in Illustrator, Figma and Inkscape. Good for labels, packaging, T-shirts, posters and laser engraving.

## Command line

Needs Node 20.12 or newer.

```bash
npx facevalue photo.jpg --name "Ada" --value 500 --unit stars
npx facevalue --github octocat --note midnight --ink cobalt
npx facevalue photo.jpg --all
npx facevalue photo.jpg --engraving --lines 200
```

<details>
<summary><b>All options</b></summary>

| Option | What it does |
| --- | --- |
| `--name` `--value` `--unit` `--motto` `--title` | What the note says |
| `--github USER` | Use a GitHub picture, name and star count |
| `--note` | `treasury`, `upright`, `bond`, `midnight`, `town` or `poster` |
| `--all` | Save the face on every note at once |
| `--ink` | `moss`, `cobalt`, `oxblood`, `saffron`, `violet`, `graphite`, `lagoon`, `rose`, `olive` or `sepia` |
| `--shape` | `oval`, `full`, or `cutout` for photos with a plain background |
| `--x` `--y` `--zoom` | Which part of the photo to keep |
| `--lines` `--weight` `--bend` | How fine, how heavy and how curved the lines are |
| `--engraving` `--color` | Only the picture, in any colour |
| `--out` | Where to save |

It reads JPG and PNG. The web app reads anything your browser can open.

</details>

<details>
<summary><b>Use it from JavaScript</b></summary>

```bash
npm install facevalue
```

```js
import { readFile, writeFile } from 'node:fs/promises';
import { note, engravingSvg } from 'facevalue';
import { decode } from 'facevalue/decode';

const photo = decode(await readFile('photo.jpg'));   // or ImageData in a browser
await writeFile('note.svg', note(photo, { name: 'Ada', value: 500, unit: 'stars', design: 'bond', ink: 'violet' }));
await writeFile('ada.svg', engravingSvg(photo, { shape: 'full', lines: 180, color: '#222' }));
```

</details>

## How it works

1. **Tone.** The photo becomes a map of light and dark, with local contrast raised so hair and eyes keep their detail.
2. **Bend.** Near-parallel lines are laid over it. A blurred copy of the photo pushes each one up or down, so they curve as if the face stood out of the paper.
3. **Swell.** Each line thickens where the photo is dark and breaks into dashes and dots in the light. Two more sets of lines cross it in the shadows.
4. **Guilloche.** The name, number and unit seed the ornament, drawn from interlaced sine curves, the same family of shapes a geometric lathe cuts.

## Questions

**Which photos work best?**
Portraits lit from one side, with the face filling most of the frame. Flat light from the front leaves few shadows to engrave. Pets, statues and objects work too.

**Is my photo uploaded anywhere?**
No. The only outside request is to GitHub, and only if you type a GitHub username.

**Is it free to use?**
Yes, under the Apache 2.0 licence, with no account, watermark or limit.

**Why did "Cut out" give me an oval?**
Cutting out needs a plain backdrop that differs from the subject. On anything else it uses the oval.

**Does it work with names in Arabic, Hindi or Chinese?**
Yes. Those letters use the viewer's own fonts, while Latin letters are stored as outlines.

**Can it copy real money?**
No. The designs are original, copy no real currency, and every note says it is not legal tender. Please don't use it to imitate real notes, check your country's rules before printing, and ask people before you print their face.

## Licence

[Apache 2.0](LICENSE), made by [Athul Iyju Jacob](https://athuliyjujacob.com). Pictures and fonts are listed in [CREDITS.md](CREDITS.md).

**Using facevalue in your own project?** If you share it or something built on it, keep the [NOTICE](https://github.com/aijacob/facevalue/blob/main/NOTICE) file with it, as the licence asks. A visible credit is optional and always welcome:

```md
[![Made with facevalue](https://img.shields.io/badge/made_with-facevalue-14342a)](https://github.com/aijacob/facevalue)
```

If your face looks good on money, a star helps other people find this.
