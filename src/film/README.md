# Homepage film

The opening of the homepage is a sequence of still frames rendered in Blender and drawn to match the
scroll position (see "Opening film" in `script.js`). The frames live in `film/desk` (90, 1600×900) and
`film/phone` (72, 800×1200).

- `film.py` builds the whole scene in code: bill book, pages, scanner, lights and camera.
- `pages.png` holds the six printed documents; `marks.png` says which words get highlighted by the scanner.

To render again (Python 3.13, `pip install bpy pillow`; roughly half an hour for phones, an hour or more for desktop):

    python film.py port 800 1200 20 out-phone 72
    python film.py land 1600 900 20 out-desk 90
    python pack.py out-phone ../../film/phone
    python pack.py out-desk ../../film/desk

Add frame numbers at the end of a `film.py` command to try a few frames first, for example `0,45,89`.
If the number of frames or their size changes, update `FILMS` in `script.js`.
