# Portfolio

Personal portfolio site built with [Astro](https://astro.build), deployed on Vercel.

## Editing content

Everything shown on the site lives in `src/data/site.ts`. Edit it, commit, and push; Vercel redeploys automatically.

- Project images: put them in `public/projects/` and set `image: "/projects/your-image.jpg"`

- Quotes: edit `quotes`. The first sits under the intro; add a second and it appears after the projects.
- Gallery (`/gallery`): put photos in `public/gallery/` and set `src: "/gallery/your-photo.jpg"` on an entry in `gallery`.
- Header graphic: the placeholder lettering is in `src/layouts/Base.astro` (`.card`). To use your own image, replace the `card-title` and `card-tag` spans with `<img src="/header.png" alt="daphne yiwen shu" />`.

## Running locally

```sh
npm install
npm run dev
```
