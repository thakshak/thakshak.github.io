# Thakshak Gudimetla — Personal Portfolio (`thakshak.github.io`)

Dark silicon & glowing computer-parts themed static portfolio showcasing
distributed systems engineering (AWS, Microsoft, Goldman Sachs) and open-source
projects from [github.com/thakshak](https://github.com/thakshak).

## Local Preview

```bash
python3 -m http.server 8080
```

Then open `http://localhost:8080`.

## Publish to GitHub Pages (`https://thakshak.github.io`)

1. Create a new **public** empty repository named **`thakshak.github.io`** at https://github.com/new (do not initialize with README).
2. From inside this `portfolio/` folder, connect the remote and push:

```bash
git remote add origin https://github.com/thakshak/thakshak.github.io.git
git push -u origin main
```

GitHub Pages will automatically build and publish the site at
`https://thakshak.github.io` within ~1–2 minutes.
