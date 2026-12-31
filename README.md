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

All artwork metadata and artist text live in `data/paintings.json`.

Each artwork has:

```json
{
  "id": "peacock-panchayat",
  "title": "Peacock Panchayat",
  "medium": "Original artwork",
  "dimensions": "Details on request",
  "series": "Earth & Essence",
  "available": true,
  "image": "images/portfolio/artworks/peacock-panchayat.jpg",
  "story": "The published artwork description.",
  "source": "https://collageofcolors.com/peacock-panchayat/"
}
```

The `series` value automatically creates the category filters on both the homepage and Portfolio page. Cards link to `artwork.html?id=<id>`, which renders the full title, description, navigation, and related work.

## Local preview

The site loads JSON, so use a local web server rather than opening the files directly:

```bash
npx serve .
```

PHP email delivery can only be tested in an environment with PHP and outbound mail configured.

## GitHub Pages preview

The included workflow deploys pushes from `main` and `aditya-dua-artist-portfolio` to:

`https://aditya-dua.github.io/coc/`

GitHub Pages is static and cannot execute `send-mail.php`. On the Pages preview, both forms automatically fall back to opening the visitor's email application. On PHP-enabled shared hosting they continue to submit through `send-mail.php`.
