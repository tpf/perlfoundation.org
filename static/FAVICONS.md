This site's favicons live in `static/` and are served from the site root:
`favicon.ico`, `favicon-16x16.png`, `favicon-32x32.png`, `apple-touch-icon.png`,
`android-chrome-192x192.png`, `android-chrome-512x512.png` and
`site.webmanifest`. `layouts/partials/head.html` does not emit favicon `<link>`
tags yet, so browsers fall back to `/favicon.ico`; see "Missing favicon
`<link>` tags" in `docs/redesign-review-followups.md`.

Favicons can be regenerated from a [hi-definition Perl-Assets SVG
camel](https://github.com/metacpan/perl-assets/). It's recommended to upload the
source file to [favicon.io](https://favicon.io/favicon-converter/), download the
archive and unzip in the Hugo `static/` directory. It's usually not something that's
automated.

