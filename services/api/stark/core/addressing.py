"""Detect which agent a command addresses ("Friday, run diagnostics", "Hey JARVIS ...")."""

from __future__ import annotations

import re

ALIASES = {
    "vision": ["vision", "وژن", "ویژن"],
    "wanda": ["wanda", "وانڈا", "وینڈا"],
    "jarvis": ["jarvis", "j.a.r.v.i.s.", "j.a.r.v.i.s", "j a r v i s"],
    "friday": ["friday", "f.r.i.d.a.y.", "f.r.i.d.a.y"],
    "edith": ["edith", "e.d.i.t.h.", "e.d.i.t.h"],
    "ultron": ["ultron"],
    "jocasta": ["jocasta", "jocaster"],
    "dum_e": ["dum-e", "dum-e.", "d.u.m.-e.", "d.u.m.-e", "dumb-e", "dummy", "dum e", "dumbie"],
    "u": ["u"],
}
_PREFIX = re.compile(r"^\s*(?P<hello>(?:hey|ok|okay|hi|yo|ارے|سنو)(?=[\s,،]|$))?\s*[,،]?\s*", re.I)
# "Friday" and "Vision" are ordinary words too: followed by one of these (and with no greeting) they are not a name.
_ORDINARY = {
    "friday": {"morning", "afternoon", "evening", "night", "post", "posts", "recap", "sale", "is", "was", "at", "and",
               "or", "to", "deal", "deals", "special", "vibes", "mood"},
    "vision": {"board", "boards", "statement", "statements", "is", "was", "and", "or", "for", "of", "test", "care"},
}


def parse_address(text: str) -> tuple[str | None, str]:
    """Return (agent_id, remaining_text). Requires the name to lead the utterance."""
    hello = _PREFIX.match(text)
    greeted = bool(hello and hello.group("hello"))
    stripped = _PREFIX.sub("", text, count=1)
    lower = stripped.lower()
    best: tuple[str, int] | None = None
    for agent_id, names in ALIASES.items():
        for name in names:
            if not lower.startswith(name):
                continue
            rest = stripped[len(name):]
            # the name must end at a word boundary; the bare "u" additionally needs a separator
            if rest and (rest[0].isalnum() or re.match(r"['’]\w", rest)):  # "Friday's post" talks about a day
                continue
            word = re.match(r"\s+(\w+)", rest)
            if not greeted and word and word.group(1).lower() in _ORDINARY.get(agent_id, ()):
                continue
            if agent_id == "u" and not re.match(r"^\s*[,:]", rest):
                continue
            if best is None or len(name) > best[1]:
                best = (agent_id, len(name))
    if best is None:
        return None, text.strip()
    remaining = stripped[best[1]:].lstrip(" ,،:;.!-").strip()
    return best[0], remaining or text.strip()
