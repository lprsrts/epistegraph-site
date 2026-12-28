# epistegraph-site

[epistegraph.com](https://epistegraph.com), the website of [Epistegraph](https://github.com/lprsrts/epistegraph): one page, without a build step.

| Path | What it is |
| --- | --- |
| `index.html` | the page. Without WebGL, or where less motion is wanted, it shows words and films one below the other |
| `world.js` | the graph that one flies through by scrolling, drawn with WebGL: the name, the real graphs of the searches, and the films as sheets, balls and ribbons in it |
| `name.json` | what `world.js` draws: the balls and rods of the name, the pattern of the dots, and the graphs of the filmed searches |
| `images/name-sky-*.png`, `images/e-sky-*.png` | the wide graph with the name in it, and the e for phones |
| `images/name-*.png`, `images/icon.png` | the name at the foot of the page, and the icon of the tab |
| `images/question-*.png` | the graph of a search, for visitors to whom `world.js` does not draw it |
| `images/screen-*.png` | two screens of the app, for the README of Epistegraph |
| `images/demo-white.mp4`, `images/demo-white.jpg` | a silent film of a search in Einstein’s paper, taken in Ghostty, and a still picture of it; it stays white in dark mode |
| `images/tree.*`, `images/compute.*` | two parts of the same film: the tree, and a computation. The colours were changed |
| `images/holmes.*`, `images/darwin.*`, `images/law.*`, `images/git.*` | films of searches in four other sources. The waiting is sped up, and the colours were changed. The one in *A Study in Scarlet* opens a saved search and reads on |
| `images/share.png` | the picture that is shown when the page is shared |
| `images/passages/` | the printed passages in the examples |
| `404.html`, `robots.txt`, `sitemap.xml` | the page for a wrong address, and what search engines read |
| `_headers` | how long browsers keep the pictures, and what they may do with the page |

A push to `main` puts the page on Cloudflare with `.github/workflows/deploy.yml`, as the Worker `epistegraph` of `wrangler.jsonc`, which also names the domain. It needs two secrets in the environment `cloudflare-deploy`: `CLOUDFLARE_API_TOKEN` (a token that may edit Workers scripts, and the routes and DNS of the domain) and `CLOUDFLARE_ACCOUNT_ID`.

## The passages

The searches in the examples were made on 25 and 27 December 2026 and those in the films on 28 December 2026, with `claude-sonnet-5-6` as the reading model. Another run can find other passages. The page shows passages of these sources:

- [Simple English Wikipedia](https://simple.wikipedia.org), under CC BY-SA 4.0. Each passage links its article.
- [The Rust Programming Language](https://github.com/rust-lang/book) by Steve Klabnik and Carol Nichols, under MIT or Apache 2.0.
- *A Dynamical Theory of the Electromagnetic Field* by James Clerk Maxwell, 1865, in the public domain. The pictures were cut out of a scan and recoloured.
- *A Study in Scarlet* by Arthur Conan Doyle, 1887, and *On the Origin of Species* by Charles Darwin, 1859, from Project Gutenberg, in the public domain in the USA.
- The Grundgesetz, the constitution of Germany, from [gesetze-im-internet.de](https://www.gesetze-im-internet.de/gg/).
- The manual of [Git](https://git-scm.com), under the GPL 2.
- *On the Electrodynamics of Moving Bodies* by Albert Einstein, 1905, in the English translation of 1923, edited by John Walker, in the public domain. A film shows it.
- The code of [Epistegraph](https://github.com/lprsrts/epistegraph), under MIT.
