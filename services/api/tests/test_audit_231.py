"""Regressions found in the December 2026 audit."""

import asyncio
import threading
from datetime import datetime, timedelta, timezone
from pathlib import Path

import pytest

from stark import automations, autopilot, brands, hub, reach, video
from stark.core.addressing import parse_address
from stark.core.db import Automation, ContentItem
from stark.core.events import EventBus
from stark.core.observability import redact_data
from stark.local_models import model_name
from stark.main import build_kernel
from stark.tools import social as st
from stark.tools.desktop import RUNS_CODE


@pytest.mark.parametrize("name", ["llama3.2:1b", "qwen2.5-coder:3b", "phi3.5", "someone/model-1.5:q4"])
def test_model_names_with_dots_can_be_downloaded(name):
    assert model_name(name) == name


@pytest.mark.parametrize("text,agent", [
    ("You, me and coffee: draft a post", None), ("Friday's post needs a picture", None),
    ("Friday morning post ideas please", None), ("Vision board ideas for spring", None),
    ("Friday check our mentions", "friday"), ("Hey Vision is the queue empty?", "vision"),
])
def test_ordinary_words_are_not_names(text, agent):
    assert parse_address(text)[0] == agent


def test_redaction_keeps_the_data_usable():
    out = redact_data({"text": 'say "my token: abcdefghij" now', "api_key": "example-example", "n": 5, "l": ["sk-" + "a" * 30]})
    assert "abcdefghij" not in out["text"] and out["api_key"] == "[REDACTED]" and out["n"] == 5 and out["l"] == ["[REDACTED]"]


async def test_events_from_worker_threads_wake_the_loop():
    bus = EventBus()
    q = bus.subscribe()
    waiting = asyncio.create_task(q.get())
    await asyncio.sleep(0)
    threading.Thread(target=bus.publish, args=("x", {"a": 1})).start()
    assert '"x"' in await asyncio.wait_for(waiting, 2)


async def test_own_feeds_reach_the_feed_reader(settings, monkeypatch):
    k = build_kernel(settings, {})
    k.autopilot = autopilot.Autopilot(k, None, settings)
    seen = []

    async def rss(client, url):
        seen.append(url)
        return [{"title": "New", "url": "https://blog.example.com/new"}]

    monkeypatch.setattr(k.autopilot.research, "rss", rss)
    assert (await reach.fetch_feed_items(k, "https://blog.example.com/feed"))[0]["title"] == "New"
    assert seen == ["https://blog.example.com/feed"]


def test_an_edit_is_not_a_second_publish():
    ev = {"type": "content.updated", "ts": "t", "data": {"id": "cnt_1", "status": "published"}}
    assert hub.webhook_payload(ev)["event"] == "post.published"
    ev["data"]["prev_status"] = "published"
    assert hub.webhook_payload(ev) is None


def test_retry_advice_is_honest():
    assert "safe" in st.retry_advice("bluesky") and "twice" in st.retry_advice("facebook")
    assert st._RATE_LIMITED.search("HTTP 429") and not st._RATE_LIMITED.search("post 1429001 refused")


def test_schedule_made_after_its_time_starts_tomorrow(settings):
    k = build_kernel(settings, {})
    eng = automations.Engine(k, None, settings)
    now = datetime.now().astimezone().replace(hour=15, minute=0)
    a = {"trigger": {"type": "schedule", "every": "day", "time": "09:30"}, "last_run_at": None, "created_at": now.isoformat()}
    assert not eng.due(a, now + timedelta(minutes=1))
    assert eng.due(a, (now + timedelta(days=1)).replace(hour=9, minute=30))


def test_renamed_and_deleted_brands(settings):
    k = build_kernel(settings, {})
    b = brands.save(k, {"name": "Acme"})
    with k.db.session() as s:
        s.add(Automation(id="aut_1", name="x", trigger={"type": "webhook"}, conditions=[], actions=[], brand="Acme", enabled=True))
        s.add(ContentItem(id="cnt_1", platform="bluesky", text="t", brand="Acme", created_by="user"))
    brands.save(k, {"name": "Acme Two"}, b["id"])
    with k.db.session() as s:
        assert s.get(Automation, "aut_1").brand == s.get(ContentItem, "cnt_1").brand == "Acme Two"
    brands.delete(k, b["id"])
    with k.db.session() as s:
        assert not s.get(Automation, "aut_1").enabled


def _opts(**kw):
    return {"preset": "original", "format": "mp4", **kw}


INFO = {"duration": 10.0, "width": 640, "height": 360, "audio": True}


def test_watermark_text_and_logo_with_captions(tmp_path: Path):
    (tmp_path / "logo.png").write_bytes(b"x")
    src = tmp_path / "a.mp4"
    cmd = video.build_command("ffmpeg", src, tmp_path / "o.mp4", INFO, _opts(watermark_text="Nexonic's 10:30 [x]"), None)
    assert "text='Nexonic’s 1030 x'" in cmd[cmd.index("-vf") + 1]
    cmd = video.build_command("ffmpeg", src, tmp_path / "o.mp4", INFO,
                              _opts(watermark_image="logo.png", captions="track"), "c.srt")
    maps = [cmd[i + 1] for i, x in enumerate(cmd) if x == "-map"]
    assert maps == ["[v]", "0:a:0?", "2:0"]


def test_joined_clips_keep_their_sound_next_to_a_silent_one(tmp_path: Path):
    cmd, _ = video.build_merge_command("ffmpeg", [tmp_path / "a.mp4", tmp_path / "b.mp4"],
                                       [INFO, {**INFO, "audio": False}], tmp_path / "o.mp4", _opts())
    assert "anullsrc" in cmd[cmd.index("-filter_complex") + 1] and "-an" not in cmd


def test_two_line_captions_stay_one_event():
    ass = video.ass_from_segments([{"start": 0, "end": 1, "text": "one\ntwo"}], None, "fade", (1080, 1920))
    assert ass.rstrip().endswith("one\\Ntwo")


def test_merged_downloads_ignore_removed_parts(tmp_path: Path, monkeypatch):
    from stark import media_downloader as md

    class FakeYdl:
        def __init__(self, opts):
            self.hook = opts["progress_hooks"][0]

        def __enter__(self):
            return self

        def __exit__(self, *a):
            return False

        def extract_info(self, url, download=True):
            for part in ("clip.f137.mp4", "clip.f140.m4a"):
                (tmp_path / part).write_bytes(b"x")
                self.hook({"status": "finished", "filename": str(tmp_path / part), "info_dict": {}})
                (tmp_path / part).unlink()
            (tmp_path / "clip.mp4").write_bytes(b"done")
            return {"title": "Clip", "requested_downloads": [{"filepath": str(tmp_path / "clip.mp4")}]}

    monkeypatch.setattr(md, "yt_dlp", type("Y", (), {"YoutubeDL": FakeYdl}))
    monkeypatch.setattr(md, "validate_proxy_settings", lambda o=None: None)
    d = md.MediaDownloader(tmp_path)
    d._queue_running = False
    job = d._new_job("https://example.com/v")
    d._run_download_sync(job["id"])
    assert job["status"] == "done" and job["files"] == ["clip.mp4"], job["error"]


def test_programs_are_never_opened():
    assert {".command", ".bat", ".exe", ".sh", ".app"} <= RUNS_CODE


async def test_duplicates_count_from_the_day_they_went_out(settings):
    k = build_kernel(settings, {})
    old = datetime.now(timezone.utc) - timedelta(days=40)
    with k.db.session() as s:
        s.add(ContentItem(id="cnt_old", platform="bluesky", text="Guide", status="published", simulated=False,
                          published_at=old, external_id="x", created_by="user"))
        s.add(ContentItem(id="cnt_new", platform="bluesky", text="Guide", status="draft", created_by="user"))
    settings.bluesky_handle, settings.bluesky_app_password = "a.example", "abcd-abcd-abcd-abcd"
    social = st.Social(settings)

    async def publish(item, on_part):
        return {"external_id": "at://1", "url": "https://bsky.app/x"}

    monkey = social.adapters["bluesky"]
    monkey.publish = publish
    res = await st.publish_item(k, social, settings, "cnt_new", approved_fp=None, actor="user")
    assert res.ok, res.summary
