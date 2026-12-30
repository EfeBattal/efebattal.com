# efebattal.com

A plain HTML, CSS and JavaScript site. There is no build step: what is in this folder is what gets served.

## See it locally

```sh
npm start        # then open http://localhost:8000
```

Opening `index.html` by double-clicking it shows the text, but browsers block JavaScript modules on `file://`, so the robot and the darts stay blank.

## Test it

```sh
npm test         # needs Node 22 or later, installs nothing
```

One test checks that every file the page links to exists. It fails until `resume/Efe_Battal_Resume.pdf` is there.

## Where things are

| Path | What it holds |
| --- | --- |
| `index.html` | All the words |
| `css/style.css` | All the styling; the colours are at the top |
| `js/route.js` | The shortest route (Held-Karp) |
| `js/lawn.js` | The robot and the lawn |
| `js/scoring.js` | Dartboard scoring |
| `js/darts.js` | The dartboard and throwing |
| `js/news.js` | Reads and checks `data/news.json` |
| `data/news.json` | The three stories |
| `resume/` | The résumé PDF |

## Change the news

Edit `data/news.json`: a `date` and three `stories`, each with a `title`, `source` and `url`. If the file is missing or incomplete, the page keeps the stories written into `index.html`.

The typefaces are Libre Caslon Text and Libre Caslon Display, under the licences in `fonts/`.
