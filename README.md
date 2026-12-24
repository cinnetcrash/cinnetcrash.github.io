# cinnetcrash.github.io

Source for **[cinnetcrash.github.io](https://cinnetcrash.github.io/)**, the personal
site of Dr. Gültekin Ünal (microbial genomics and bioinformatics, Technical University
of Denmark).

Static, single page, English and Turkish, no build step.

```
index.html        page structure and the fixed text (Turkish in data-tr attributes)
assets/site.css   styles
assets/site.js    content lists (experience, publications, projects, software, videos),
                  the genome-map navigation, language switch, video player
images/           portrait
404.html          shown for the removed training pages
content/about.html  redirect kept for old links
```

## Editing

All lists live at the top of `assets/site.js` as `[English, Turkish]` pairs. To add a
publication, a project or a YouTube video, add one entry there and push to `main`;
GitHub Pages redeploys in about a minute. Opening `index.html` in a browser is an
accurate preview.

The bioinformatics training modules that used to live here were removed in December
2026; they remain in the git history.
