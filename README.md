# epistegraph-site

[epistegraph.com](https://epistegraph.com), the website of [Epistegraph](https://github.com/lprsrts/epistegraph): one page, without a build step.

| Path | What it is |
| --- | --- |
| `index.html` | the page. The screens in it are text, taken from the app in both of its looks and in three widths |
| `images/name-sky-*.png`, `images/e-sky-*.png` | the wide graph with the name in it, and the e for phones |
| `images/name-*.png`, `images/icon.png` | the name at the foot of the page, and the icon of the tab |
| `images/question-*.png` | the graph of an earlier search for the question that the page shows |
| `images/screen-*.png` | two screens of the app, for the README of Epistegraph |
| `images/share.png` | the picture that is shown when the page is shared |
| `images/passages/` | the printed passages in the screens, each in both looks, and those in the examples |
| `404.html`, `robots.txt`, `sitemap.xml` | the page for a wrong address, and what search engines read |
| `_headers` | how long browsers keep the pictures, and what they may do with the page |

A push to `main` puts the page on Cloudflare with `.github/workflows/deploy.yml`, as the Worker `epistegraph` of `wrangler.jsonc`, which also names the domain. It needs two secrets in the environment `cloudflare-deploy`: `CLOUDFLARE_API_TOKEN` (a token that may edit Workers scripts, and the routes and DNS of the domain) and `CLOUDFLARE_ACCOUNT_ID`.

## The passages

The pictures in `images/passages`, and the text of the same passages in `index.html`, are from [Basic Analysis I](https://www.jirka.org/ra/) by Jiří Lebl, version 6.3. They were cut out and recoloured. They are under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/), like the book.

The examples show passages of other sources:

- [Simple English Wikipedia](https://simple.wikipedia.org), under CC BY-SA 4.0. Each passage links its article.
- [The Rust Programming Language](https://github.com/rust-lang/book) by Steve Klabnik and Carol Nichols, under MIT or Apache 2.0.
- *A Dynamical Theory of the Electromagnetic Field* by James Clerk Maxwell, 1865, in the public domain. The pictures were cut out of a scan and recoloured.
- The code of [Epistegraph](https://github.com/lprsrts/epistegraph), under MIT.
