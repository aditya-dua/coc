# Collage of Colors

A lightweight artist portfolio designed for ordinary shared hosting. It uses HTML, CSS, vanilla JavaScript, JSON, and a small PHP email handler—no WordPress, database, package manager, or build step.

## Pages

- `index.html` — homepage with a category-filterable portfolio
- `about.html` — artist story imported from the existing website
- `portfolio.html` — complete filterable portfolio
- `artwork.html` — individual artwork view selected through the `id` query parameter
- `contact.html` — general contact form
- `commission.html` — detailed commissioned-work request form
- `send-mail.php` — server-side form delivery

The artwork names, descriptions, and images were imported from the published posts on `collageofcolors.com`. Images are stored locally in `images/portfolio/artworks/`, so the replacement site does not depend on the old WordPress installation or its SSL certificate.

## Shared hosting deployment

1. Edit `config.php`:

   ```php
   $recipientEmail = 'your-real-email@example.com';
   $senderEmail = 'website@your-domain.com';
   ```

   The sender address should normally use the same domain as the website.

2. Upload the full contents of this repository to the hosting account's web root, commonly `public_html/`.
3. Ensure the hosting plan has PHP enabled and supports PHP's `mail()` function.
4. Renew or install the domain's SSL certificate in the hosting control panel.
5. Test both forms after deployment. Some hosts require creating the `$senderEmail` mailbox before PHP mail is accepted.

No database is required. Each form sends a plain-text email to the configured recipient.

## Portfolio content

The easiest way to manage content is the admin page at `/admin/` (for example `http://adityadua.com/coc/admin/`). It edits:

- `data/paintings.json` — the list of artworks (add, edit, replace photo, reorder, remove, mark Featured, Sold or Work in progress)
- `data/site.json` — artist text, email, WhatsApp number, location and social links

Uploaded photos go to `images/portfolio/` and are resized to at most 2000px and converted to WebP in the browser before upload.

### Admin access

The admin uses [Sveltia CMS](https://sveltiacms.app/) with GitHub as the backend. Every save is a commit to `main`, which runs the GitHub Pages workflow and publishes the change in a minute or two. The workflow runs `tools/prepare-site.js`, which stops the deploy if a data file is broken or a visible painting's photo is missing.

### Wall mockups

`/admin/mockup.html` (linked from the CMS: the **Wall mockup** button in the corner, the Paintings header and the Photo field) shows a painting framed on a wall in a real room photo and downloads the result as a JPG or PNG, for sharing on Instagram or WhatsApp or sending to a buyer. Upload a photo or pick a painting from the website, then choose:

- the room: 17 photos of living rooms, bedrooms, hallways and a study, each with an empty wall. Drag the painting to move it.
- the frame, shown as corner samples:
  - **Classic**: black, white, oak, walnut, teak, gold leaf, brushed gold, champagne, gilded walnut, baroque, acanthus, fluted gold, silver, rose gold and more.
  - **Antique & heritage**: antique gilt, Florentine gilt, Victorian walnut and gilt, heritage carved teak, temple gold, distressed silver, ebony and brass, antique black and gold, bronze crackle.
  - **Your own**: a custom colour (with finish and profile), or a photo of a real frame moulding, repeated around the painting.
- the frame width and an optional mat
- the real artwork width, so it's drawn to scale against the furniture
- the image shape: the whole room, 4:5, 1:1 or 9:16 story

The room photos are from Unsplash; see [`admin/rooms/CREDITS.md`](admin/rooms/CREDITS.md). The earlier version with drawn rooms and wall colours is still available at `/admin/mockup-simple.html`.

Everything runs in the browser. Photos are not uploaded and nothing is committed to the repository.

Both mockup pages ask you to sign in first. They reuse your CMS sign-in on this site, or accept a GitHub token, and only open for accounts that can edit this repository. The admin pages carry a `noindex` tag so search engines don't list them, and `robots.txt` at the domain root (in the `aditya-dua.github.io` repository, since crawlers only read it there) keeps the room photos and CMS config out of search. The admin pages themselves aren't blocked in `robots.txt`, because that would stop crawlers from seeing the `noindex` tag. GitHub Pages can't enforce logins on the server, so this keeps casual visitors out but the files are still public in the repository. For a hard lock, put the site behind Cloudflare Access.

### Work in progress

Turn on **Work in progress (hidden from website)** for a painting to keep it off the site. A WIP painting can be saved without a photo. When deploying, `tools/prepare-site.js` removes WIP paintings from the published `data/paintings.json` and leaves out photos used only by WIP paintings, so they can't be reached on the live site.

WIP paintings and their photos are still stored in this repository. Keep the repository **private** if unfinished work must not be seen. GitHub Pages from a private repository needs a paid GitHub plan (for example Pro); the website itself stays public.

Only GitHub users with **write access** to this repository can sign in:

1. Add the editor as a collaborator (repository **Settings → Collaborators**).
2. The editor creates a [fine-grained personal access token](https://github.com/settings/personal-access-tokens/new) with access to only this repository and **Contents: Read and write**.
3. On `/admin/`, choose **Sign In Using Access Token** and paste the token. It stays in that browser until signing out.

Removing the collaborator or revoking the token immediately removes access. To offer a "Sign in with GitHub" button instead, deploy [Sveltia CMS Authenticator](https://github.com/sveltia/sveltia-cms-auth) and add its URL as `base_url` (and `oauth` to `auth_methods`) in `admin/config.yml`.

### Data format

Each artwork in `data/paintings.json` has:

```json
{
  "id": "peacock-panchayat",
  "title": "Peacock Panchayat",
  "image": "images/portfolio/artworks/peacock-panchayat.jpg",
  "series": "Earth & Essence",
  "featured": true,
  "available": true,
  "draft": false,
  "medium": "Original artwork",
  "dimensions": "Details on request",
  "story": "The published artwork description.",
  "source": "https://collageofcolors.com/peacock-panchayat/"
}
```

The `series` value automatically creates the category filters on both the homepage and Portfolio page. The homepage "Best work" strip shows the first six paintings with `featured: true`, in list order. Cards link to `artwork.html?id=<id>`, which renders the full title, description, navigation, and related work. If `id` is blank, the site derives one from the title.

## Local preview

The site loads JSON, so use a local web server rather than opening the files directly:

```bash
npx serve .
```

PHP email delivery can only be tested in an environment with PHP and outbound mail configured.

## GitHub Pages preview

The included workflow deploys pushes from `main` and `aditya-dua-artist-portfolio` (including saves made in `/admin/`) to:

`https://aditya-dua.github.io/coc/`

GitHub Pages is static and cannot execute `send-mail.php`. On the Pages preview, both forms automatically fall back to opening the visitor's email application. On PHP-enabled shared hosting they continue to submit through `send-mail.php`.
