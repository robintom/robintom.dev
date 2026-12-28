# Robin Tom's Blog

A minimal developer blog built with Hugo.

## Quick Start

### Prerequisites

Install Hugo (extended version not required):

```bash
# macOS
brew install hugo

# Windows (scoop)
scoop install hugo

# Windows (choco)
choco install hugo

# Linux (snap)
snap install hugo
```

### Development

```bash
# Start dev server with drafts
hugo server -D

# Site available at http://localhost:1313
# Auto-reloads on file changes
```

### Create New Post

```bash
hugo new posts/my-new-post.md
```

Edit the file in `content/posts/my-new-post.md`. Set `draft: false` when ready to publish.

### Build for Production

```bash
hugo --minify
```

Output goes to `public/` directory.

## Deploy to Cloudflare Pages

1. Push this repo to GitHub
2. Go to [Cloudflare Pages](https://pages.cloudflare.com/)
3. Create new project → Connect to Git → Select your repo
4. Build settings:
   - **Build command**: `hugo --minify`
   - **Build output directory**: `public`
   - **Environment variable**: `HUGO_VERSION` = `0.140.0`
5. Deploy!

Every push to `main` will auto-deploy.

## Project Structure

```
├── content/            # Posts, TILs and the About page (markdown)
├── layouts/
│   ├── index.html              # Home: headline, story buttons, branch
│   ├── _default/section.html   # /posts/ and /til/
│   ├── _default/single.html    # A post or a TIL
│   ├── _default/list.html      # Topic pages
│   ├── page/single.html        # About
│   └── partials/               # Head, header, footer, lists, robin loader
├── assets/css/         # base, home, lists, article (joined by Hugo)
├── assets/js/          # Joined by Hugo into two files
│   ├── core, sky, site         # Every page: theme, clock, copy buttons, filter
│   └── everything else         # The robin: home, Posts, TIL and About only
├── assets/robin/       # The 3D models
├── static/             # Images and cache headers
└── hugo.toml           # Configuration
```

## Customization

- **Intro, email, GitHub, footer**: `[params]` in `hugo.toml`
- **Colors**: the first lines of `assets/css/base.css`
- **Line under Posts and TIL**: `intro` in each `_index.md`
- **About page**: `content/about.md`
- **Headline**: `layouts/index.html`. The robin stands on certain letters, so if you change the words, update `perches` in `assets/js/home.js` too.

New posts and TILs show up on the branch and in the lists by themselves. A topic filter appears once a list has six entries.

## The robin and the clock

The robin follows the visitor's own clock: it stretches at dawn, slows down in the evening, and sleeps from 10 pm to 5 am when the page is dark. It snows from 15 December to 5 January.

To see another hour, add `?time=night&snow=on` to an address. `time` can be `dawn`, `day`, `evening` or `night`, and `snow` can be `on` or `off`.
