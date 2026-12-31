# Anitha Studio

An editorial photography portfolio for Anitha Studio in Ambattur, Chennai. The site uses React, TypeScript, Vite, Tailwind CSS, Framer Motion, Lucide React, React Router, and Swiper. It runs as a static site.

## Run locally

Use Node.js 22.12+ or 24 LTS.

```sh
npm ci
npm run dev
npm run check
npm run build
npm run preview
```

Vite prints the local address when the server starts. The production build goes into `dist/`.

## Configure for launch

- Update the business, address, phone, social, and booking destinations in `src/config/studio.ts`.
- Confirm the lists of services, featured collections, and booking options with the studio. The booking occasion choices come from the same inventory as the galleries.
- Replace the provisional About copy and the sample studio and photographer photographs with approved material.
- Copy `.env.example` to `.env.local`, set `VITE_SITE_URL` to the public HTTPS origin, then rebuild. This enables absolute Open Graph image URLs and canonical links in the built HTML.
- Deploy `dist/` at the domain root. Configure the host to serve each directory's `index.html` for clean URLs and use `404.html` for unknown paths. Some hosts call this setting clean URLs or directory indexes. Test a direct visit to `/portfolio/wedding` and `/contact` after deploying.

The booking form validates the details and opens a prefilled WhatsApp draft addressed to the studio. Visitors review and send it from WhatsApp.

## Replace the temporary photography

Every bundled file prefixed `placeholder-` is synthetic sample imagery generated with ImageGen for this implementation. The files are kept locally and are separate from client originals. The website labels sample content in the portfolio, galleries, highlights, About page, and footer.

1. Put approved, web-sized photographs in the relevant folder under `public/images/`. The folders are `hero`, `wedding`, `engagement`, `pre-wedding`, `reception`, `birthday`, `baby`, `maternity`, `portraits`, `family`, `corporate`, and `studio`.
2. Update `src/config/galleries.ts`. Every occasion has a stable `id`, visible `name`, route `slug`, `cover`, and ordered `gallery`. Update `heroPhotos`, `highlights`, `featuredOccasions`, and `studioPhotos` as appropriate.
3. For each image, set the real pixel dimensions and describe the content in `alt`. Include optional `avif`, `small`, and `smallAvif` paths for AVIF and 480-pixel-wide versions. The `src` file can be WebP or JPEG. For wide covers and hero images, use `position` to tune the crop, such as `'65% center'`. Use `portraitPosition` to set a separate portrait-screen crop for hero slides. Allow enough negative space for hero copy and inspect both landscape and portrait framing.
4. Leave `placeholder: true` on any remaining samples. Once the inventory contains only client-approved images, the sample notices disappear automatically. Remove unused sample files after verifying the replacement paths.

Example gallery image configuration

```ts
{
  src: '/images/wedding/garlands.webp',
  avif: '/images/wedding/garlands.avif',
  small: '/images/wedding/garlands-480.webp',
  smallAvif: '/images/wedding/garlands-480.avif',
  width: 1600,
  height: 1067,
  alt: 'The couple exchanging jasmine garlands under the mandap',
}
```

The first hero image is preloaded in AVIF when configured. Gallery images load lazily and keep their configured dimensions. Use an sRGB export and remove unnecessary metadata before adding client files.


## Studio photo manager

Open `/admin/` to sign in. Use the sidebar to manage homepage slides and highlights, event galleries, studio photos, and website settings. From **Event Galleries**, create a draft with its photos or publish it. Once published, it appears on the public portfolio under its original, permanent slug. An empty cover uses the first gallery photo. Use the upload panel to select or drop a batch. Identical optimized uploads into the same section are reported as already present. Reorder with drag-and-drop or the arrow buttons.

The public demo uses fictional phone and WhatsApp numbers. WhatsApp links open the local booking form, which previews a message in the browser. Saved admin contact details stay private while `demoContactEnabled` is on in `src/config/studio.ts`. To turn this project into a real studio site, enter the studio's approved contact details in Website Settings and switch off that flag before deploying.

The GitHub Pages build uses bundled sample photographs and routes. It runs without a server. Use Netlify for the live gallery catalog, uploads, and staff sign-in. In GitHub Pages settings, select **GitHub Actions** as the publishing source to run the `Deploy demo to GitHub Pages` workflow.

In the Netlify admin, open **Homepage Manager** to preview each section and save its visibility. Hiding a section keeps its photos and settings. The About page stays available when **Our approach** is hidden on the homepage. **Selected Photographs** and **Our approach** start hidden in the GitHub Pages demo. In the CMS, existing sites keep their saved Selected Photographs preference, and Our approach remains visible until an administrator hides it.

Use **Homepage Manager → Enquiry section → Manage banner photo** to set a dedicated booking photograph. An empty slot continues to use a featured photograph. Use **Studio Details** to edit the public name, logo, address, and social links.

Use **Website Settings** to replace the logo, edit the studio's public contact information and About copy, and set the homepage slideshow timing. Logo uploads and replacements save when their upload completes. Use **Save settings** to publish the text and slideshow settings. The **Studio & Team Photos** link opens the About page photo manager.

**Homepage Media** controls featured image order, captions, and links to published collections. Visitors can use the photograph previews or swipe between images. Automatic transitions respect the system's reduced-motion preference.

**Films and Reels** accepts studio-approved, browser-playable HTTPS MP4 or WebM URLs. Add an optional HTTPS poster image, choose a format, and preview before publishing. Use a provider that supports video seeking and keep approved copies on that provider. The public navigation and homepage film entry appear after the first publication. Films play on request.

**Find photographs** matches words against published event names, descriptions, photograph alt text, and staff-supplied tags. Edit tags from **Event Galleries → Edit → Search tags**. Search returns up to 36 photo matches and has no paid service dependency. GitHub Pages uses the bundled sample catalog.

**Private Galleries** uses the Netlify deployment. Mark a gallery **Private**, upload its photographs through the admin, then create a link valid for 1 to 720 hours. Share the link privately. Creating another link replaces the prior one, and **Revoke** ends access for both the original link and sessions opened with it. There is one active link per gallery. Anyone holding that link can use it until expiry or revocation. Recipients can download the optimized files stored by the site. Use newly uploaded files for confidential work. Files and copies that were previously distributed publicly remain outside the gallery's access controls.

Anitha AI and the photography planner are on hold. The site has no AI requests, credentials, usage charges, or biometric collection. The optional film feature uses the studio's chosen video host and may incur that host's bandwidth charges. The website continues to use the existing Netlify hosting and storage plan.

The browser converts JPEG, PNG, WebP, and AVIF uploads to web-sized WebP and removes embedded metadata. The API checks the image and the administrator role before accepting uploads. Netlify Blobs stores the photographs and catalog across deploys. Existing photo blobs and the original catalog are read in place. The first edit copies the existing section manifest and default event metadata into the versioned catalog atomically. Existing routes, covers, photos, and explicit empty sections are preserved. The earlier catalog is retained. Production checks should read existing data only. Use isolated local storage for test uploads and deletes.

### Add or transfer administrator access

1. In the project's Netlify **Identity** dashboard, keep registration set to **Invite only** and invite the administrator's email.
2. Select the invited user in **Identity → Users** and assign the `admin` role in their settings. The recipient sets a password using the email invitation, then signs in at `/admin/`.
3. When handing the site to the client, invite their email and assign the same role. After they can sign in, remove the temporary administrator's `admin` role or delete their Identity account.

### Deploy changes to the photo manager

Deploy with Netlify CLI or a connected Git build so the files in `netlify/functions/` are bundled with the site. From the project folder, run `npm ci`, `npm run build`, then `npx netlify-cli deploy --prod --site <project-id> --dir dist --functions netlify/functions`. The Netlify project must have Identity enabled. Use `npx netlify-cli dev` for local development with the platform integrations. For a public launch, update the current review-only search header in `netlify.toml`.

