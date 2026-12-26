# Eric Chiu: portfolio site

[![Deploy](https://github.com/inQuitiVe/inQuitiVe.github.io/actions/workflows/pages.yml/badge.svg)](https://github.com/inQuitiVe/inQuitiVe.github.io/actions/workflows/pages.yml)

[![A 33-second walk through the site: open a project, follow its line from stop to stop, then jump to one stage and scan the projects there](media/site-tour.webp)](https://inquitive.github.io/)

*Each line is a project and each stop is a design stage. Follow one line end to end, or jump to one stop and scan every project there.*

A portfolio that shows chip projects as a walk through the chip design flow, from architecture to tape-out.

**Visit: [inquitive.github.io](https://inquitive.github.io/)** or go straight to the [text version](https://inquitive.github.io/portfolio.html).

## How it is built

| Part | Work | Where |
|---|---|---|
| 3D version | A city on a chip, drawn with three.js, with one stop for each of the seven design stages plus automation, built-in self-test (BIST) and FPGA | `site/index.html`, `site/src/` |
| Text version | The same content as a plain page. Browsers without WebGL2 or import maps are sent here | `site/portfolio.html` |
| Content | One file feeds both versions | `site/data.js` |
| Tests | Unit tests for content and logic, browser tests at desktop and phone sizes | `tests/` |

The site has no framework and no build step. The files in `site/` are what the browser gets.

## Verification

| What is tested | Runs | Command |
|---|---|---|
| Content, links to local files, layout and movement logic | On every push to `main`, before deployment | `npm run test:unit` |
| Both pages in Chromium, including a first load of at most 1.5 MB | Locally, because the 3D view needs a GPU | `npm run test:e2e` |

## Run it

Viewing the site needs only Python 3:

```bash
python3 -m http.server 8124 --bind 127.0.0.1 --directory site
```

Then open <http://127.0.0.1:8124/>. The tests also need Node.js 22:

```bash
npm ci
npm run test:unit
npx playwright install chromium   # first time only
npm run test:e2e                  # about 12 minutes
```

Set `CHIPFLOW_GL=swiftshader` to run the browser tests without a GPU, which is much slower. Set `CHIPFLOW_PORT` to use another port.

## Update it

- **Text, projects and links:** edit `site/data.js`. The unit tests check many of its facts, so update them together.
- **Résumé:** replace `site/assets/resume.pdf`.
- **Loading and link-preview images:** run `node scripts/render-stills.mjs`.
- **Demo film:** run `node scripts/record-demo.mjs`, or add `--wide` for the shape shown above. It needs ffmpeg.
- **Deploy:** push to `main`. GitHub Actions runs the unit tests and then publishes `site/`.

## Credits

[three.js](https://threejs.org/) (MIT) and [IBM Plex](https://github.com/IBM/plex) (SIL Open Font License) are included in `site/vendor/` with their licenses. Papers and reports in `site/assets/docs/` belong to their authors and publishers.
