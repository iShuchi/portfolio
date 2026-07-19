# Shuchi Saxena — Robotics Engineer Portfolio

A bold, minimal one-page portfolio inspired by the *Jonny Czar Portfolio 2024*
layout. Built as a fully static site (HTML + CSS + vanilla JS) so it can be
hosted **for free on GitHub Pages** with zero build step.

```
Portfolio/
├── index.html               ← landing page: hero (name / role / achievements) + Get In Touch
├── pages/
│   ├── projects.html        ← Projects page
│   ├── internships.html     ← Internships & experience page
│   ├── about.html           ← About + publication + skills
│   └── contact.html         ← Contact page
├── css/
│   └── styles.css           ← dark theme, orange accent, all styling
├── js/
│   └── script.js            ← nav scroll, mobile menu, scroll-reveal animations
├── assets/
│   ├── shuchi.png           ← favicon + social-share image
│   ├── shuchi-full.jpeg     ← full portrait (used on the About page)
│   ├── shuchi-final.png     ← source photo cutout (full body, uncropped)
│   └── shuchi-final-cutout.png ← hero crop of shuchi-final.png (head to thigh)
├── resources/
│   └── Shuchi-Saxena-CV.pdf
├── .nojekyll                ← tells GitHub Pages to serve files as-is
└── README.md
```

It's a **multi-page** site — each nav item (Projects, Internships, About, Contact)
is its own `.html` file in `pages/` that opens in the same tab. The **Get In Touch**
button scrolls down to the contact block on the current page.

`index.html` stays at the root and must keep that name: GitHub Pages serves it
automatically as the site's landing page. Pages in `pages/` reach shared files one
level up — `../css/styles.css`, `../js/script.js`, `../assets/…`.

## ✏️ How to edit your content

| What | Where |
|------|-------|
| Name / role / achievements | `.hero__*` blocks in **`index.html`** |
| Projects | **`pages/projects.html`** — copy an `<article class="project">` block to add more |
| Internships | **`pages/internships.html`** — copy a `<li class="timeline__item">` block |
| About / publication / skills | **`pages/about.html`** |
| Contact links | the `.contact__links` block (present on every page) — already set to your real LinkedIn, GitHub, phone & email |

**Colours:** change `--accent`, `--accent-2` and `--gradient` at the top of
`css/styles.css`. **Theme:** the `:root` variables (`--bg`, `--ink`, …) control the
dark look — swap them to go light again.

> ⚠️ If you add or rename a nav item, update it in **all five** HTML files so the
> menu stays consistent.

## 🚀 Hosting on GitHub Pages

1. **Create a repository** on GitHub (e.g. `portfolio` or, for a personal site,
   name it `<your-username>.github.io`).

2. **Push these files** to the repo. From this folder:
   ```bash
   git init
   git add .
   git commit -m "Initial portfolio"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<repo>.git
   git push -u origin main
   ```

3. **Enable Pages:** on GitHub go to **Settings → Pages →** under *Build and
   deployment* set **Source = Deploy from a branch**, **Branch = `main` / `/ (root)`**,
   then **Save**.

4. Wait ~1 minute. Your site goes live at:
   - `https://<your-username>.github.io/<repo>/`  (project repo), or
   - `https://<your-username>.github.io/`  (if the repo is `<username>.github.io`).

## 👀 Preview locally

Just open `index.html` in a browser, or run a tiny server:

```bash
python3 -m http.server 8000
# then visit http://localhost:8000
```

---

Made with care. Swap in your real projects and ship it. 🤖
