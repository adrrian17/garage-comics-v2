# Author profile and photo (Admin)

An Author has a public page with a name, role, bio, links and a photo. An Admin is also an Author, so `/admin/perfil` edits their own page. The photo has its own panel above the text form: choosing a file crops it to a square in the browser, saves it, and the page shows it in place of the initials.

## Sub-features

- `photo-upload`: the `Foto de perfil` file picker. After a valid image the toast `Guardamos tu foto.` shows and the preview becomes the photo.
- `photo-remove`: `Quitar foto`, shown only while there is a photo. The toast `Quitamos tu foto.` shows and the initials come back.
- `photo-invalid`: a file the browser cannot read as an image shows the toast `No pudimos leer esa imagen. Prueba con un archivo PNG, JPG o WebP.`
- `public-page`: `/autores/<slug>` shows the photo, or the initials when there is none. The page lists only Authors with comics on sale, but the page itself opens for any slug.
- `profile-text`: `Guardar perfil` saves the name, role, bio and links; the toast `Guardamos tu perfil.` confirms it.

## How to get to it (user POV)

Sign in as the Admin, then `Mi perfil` under `Mi cuenta` in the sidebar, or `/admin/perfil`. `Ver mi página pública` opens the public page.

## Driving it with agent-browser

Preconditions:

- Signed in with `$V login`.
- A small image on disk, such as `/tmp/verify-garage-comics/photo.png`. Make a non-image file for `photo-invalid`, such as a text file named `nota.png`.

- **Open.** `$V ab open https://garage-comics.localhost/admin/perfil`, wait for hydration (SKILL.md, Drive) and `$V ab wait --text "Foto de perfil"`. Run `$V shot author-profile before`. With no photo, the panel shows the initials and no `Quitar foto` button.
- **Unsaved text survives.** Type `Verify <run id>` into `Sobre ti` and do not save. Do the upload next, then check `Sobre ti` still holds it.
- **Upload.** `$V ab upload "#photo" /tmp/verify-garage-comics/photo.png` (the file input has the id `photo`). Wait for `Guardamos tu foto.`, run `$V settle` and `$V shot author-profile uploaded`. `Quitar foto` now shows.
- **Stored row.** `$V sql "select slug, photo_updated_at from author_profile"` shows a number for the Admin's row.
- **Public page.** Open `Ver mi página pública`. The header shows an `img` with `src` `/fotos/<slug>?v=<number>` and no initials. `$V ab open https://garage-comics.localhost/fotos/<slug>` answers a JPEG with `cache-control: public, max-age=86400`.
- **Replace.** Open `/admin/perfil` again and wait for hydration. Upload a different image. `photo_updated_at` grows and the `v=` number changes.
- **Remove.** Click `Quitar foto`, wait for `Quitamos tu foto.` and `$V settle`. `photo_updated_at` is null, the button is gone and `/fotos/<slug>` answers 404.
- **Invalid.** Upload `nota.png`; the toast reads `No pudimos leer esa imagen. Prueba con un archivo PNG, JPG o WebP.` and the row does not change.

## Gotchas

- The Admin's profile exists only after the first visit to `/admin/perfil`; reload if the page asks for it.
- `/autores` lists only Authors who sell comics, and locally none do. Check the photo on `/autores/<slug>`; the list needs a comic on sale ([storefront](storefront.md)).
- The URL holds the slug, never the user id. The R2 key `authors/<user id>/photo` must not appear in any page or response.
- A click or a file choice before hydration is lost with no error.
- Drop the test photo from the Admin's profile when the run ends, so later runs start clean.
