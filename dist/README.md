# Adoro Multimedia site

This folder contains the site pages, styles, scripts, images and fonts. To preview it independently, install Node.js, then run from this folder:

```sh
npm start
```

Open http://localhost:3000. Set `PORT` to choose another port. The preview serves the `.php` routes as static HTML; it does not execute PHP or process form submissions.

For hosting, use this folder as the web document root. The site uses root-relative URLs, so hosting it in a subdirectory requires rewriting those URLs. Configure the web server to serve `.php` files as HTML or use PHP hosting. The preview server is intended for local use only.

Enquiry, contact, recruitment and certificate services require separately configured backend services. External social links, maps and embedded media require internet access. Source templates and regeneration tools remain in the parent project; the generated site does not need them to run.
