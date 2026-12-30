# Collage of Colors

A lightweight artist portfolio designed for ordinary shared hosting. It uses HTML, CSS, vanilla JavaScript, JSON, and a small PHP email handler—no WordPress, database, package manager, or build step.

## Pages

- `index.html` — homepage with a category-filterable portfolio
- `about.html` — artist story imported from the existing website
- `portfolio.html` — complete filterable portfolio
- `contact.html` — general contact form
- `commission.html` — detailed commissioned-work request form
- `send-mail.php` — server-side form delivery

The current portfolio images were imported from `collageofcolors.com` and stored locally in `images/portfolio/`. The replacement site does not depend on the old WordPress installation or its SSL certificate.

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
  "id": "pichwai-01",
  "title": "Pichwai I",
  "medium": "Original artwork",
  "dimensions": "Details on request",
  "series": "Pichwai Art",
  "available": true,
  "image": "images/portfolio/pichwai-01.jpg",
  "story": "A short description."
}
```

The `series` value automatically creates the category filters on both the homepage and Portfolio page.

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
