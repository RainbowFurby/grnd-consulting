# Homepage film

The opening of the homepage is a sequence of still frames rendered in Blender and drawn to match the
scroll position (see "Opening film" in `script.js`). The frames live in `film/desk` (90, 1600×900) and
`film/phone` (72, 800×1200). `film/desk-drift` and `film/phone-drift` (96 each) loop at the top of the page
so the papers keep drifting until someone scrolls; frame 0 of each loop matches frame 0 of its film.

- `film.py` builds the whole scene in code: bill book, pages, scanner, lights and camera.
- `pages.png` holds the six printed documents; `marks.png` says which words get highlighted by the scanner.

To render again (Python 3.13, `pip install bpy pillow`; roughly half an hour for phones, an hour or more for desktop):

    python film.py port 800 1200 20 out-phone 72
    python film.py land 1600 900 20 out-desk 90
    python pack.py out-phone ../../film/phone
    python pack.py out-desk ../../film/desk 72

For the drifting loops, add `loop` at the end and use 96 frames:

    python film.py port 800 1200 20 out-phone-drift 96 loop
    python film.py land 1600 900 20 out-desk-drift 96 loop
    python pack.py out-phone-drift ../../film/phone-drift 72
    python pack.py out-desk-drift ../../film/desk-drift 72

Sharp screens load the `-large` folders instead: the same four renders at 2240×1260 (desk) and 1080×1620 (phone)
with 12 samples, packed at quality 60 into `film/desk-large`, `film/desk-drift-large`, `film/phone-large` and
`film/phone-drift-large`. A stopped render carries on where it left off.

Add frame numbers at the end of a `film.py` command to try a few frames first, for example `0,45,89`.
If the number of frames or their size changes, update `FILMS` in `script.js`.
