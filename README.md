# Gregory Diamond Photography: the website

The home base for the code of https://www.gregorydiamondphotography.com : eleven series of photographs on one zoomable wall. It is written so that a person, or any AI assistant, can open it and know what to do.

> ## Not switched over yet
> **Changing this repository does not change the live site.** The live site still runs from the `site/` folder of [stinkmoon/ten-years-zoom](https://github.com/stinkmoon/ten-years-zoom/tree/main/site), branch `main`, and that is the one true copy until the switch, which Greg approved on December 27, 2026 and which is under way. Make website changes there until then. What is here is an exact copy, plus these guides. See [docs/STATUS.md](docs/STATUS.md).

## Where to go

| You want to | Open |
|---|---|
| Work on the site as an AI assistant | [AGENTS.md](AGENTS.md), always first |
| Know what is done, open, or waiting | [docs/STATUS.md](docs/STATUS.md) |
| Know what Greg decided, and what looks odd on purpose | [docs/DECISIONS.md](docs/DECISIONS.md) |
| Understand hosting, publishing and undo | [docs/HOW-IT-RUNS.md](docs/HOW-IT-RUNS.md) |
| Change how something looks | [DESIGN.md](DESIGN.md) |
| Find something in the code | [docs/CODE-MAP.md](docs/CODE-MAP.md) |

## Greg: how to start an AI on this

Copy this into the assistant, and put your request at the end. Any assistant can read this repository. To change something, it must be connected to your GitHub account.

```
Work on my website. Open the GitHub repository stinkmoon/Website-rebuild and read AGENTS.md first, then the files it tells you to read. Follow its rules. Tell me in a few plain sentences what you understood before you change anything. Show me the result before anything goes live.

What I want:
```

## See the site on a computer

In this folder, run `python3 -m http.server 8000`, then open http://localhost:8000/site/ in a browser. Double-clicking `index.html` doesn't work.

Photographs and texts © Gregory Diamond. All rights reserved.
