"""Run from backend with python -m unittest test_notifications. No network writes."""
import unittest
from types import SimpleNamespace
from unittest.mock import patch
from fastapi import HTTPException
from routers import notifications as api


class NotificationTests(unittest.TestCase):
    def setUp(self):
        self.user = dict(id="a", role="STATION_MANAGER", created_at="2026-01-02T00:00:00Z")
        self.rows = [
            dict(id=nid, station_id=station, created_at=f"2026-01-0{day}T00:00:00Z",
                 type="SYSTEM_ALERT", title=nid, message=nid, recipient_roles=[role],
                 status="READ", read_at="old-shared-timestamp")
            for nid, station, day, role in [
                ("old", "one", 1, "STATION_MANAGER"),
                ("same", "one", 2, "STATION_MANAGER"),
                ("new", "one", 3, "STATION_MANAGER"),
                ("second", "two", 3, "STATION_MANAGER"),
                ("unassigned", "three", 3, "STATION_MANAGER"),
                ("dealer", "one", 3, "DEALER_OWNER"),
                ("notif-01", "one", 3, "STATION_MANAGER"),
            ]
        ]
        self.reads = set()
        scope = patch.object(api, "get_authorized_station_ids", return_value={"one", "two"})
        scope.start()
        self.addCleanup(scope.stop)
        db = patch.object(api, "supabase", SimpleNamespace(table=self.table))
        db.start()
        self.addCleanup(db.stop)

    def table(self, name):
        if name == "notification_reads":
            def upsert(rows, **kwargs):
                self.reads.update((r["user_id"], r["notification_id"]) for r in rows)
                return SimpleNamespace(execute=lambda: None)
            return SimpleNamespace(upsert=upsert)
        self.assertEqual(name, "notifications")
        rows = self.rows.copy()
        query = SimpleNamespace()
        def keep(test):
            rows[:] = [r for r in rows if test(r)]
            return query
        def match(key, val):
            if key == "notification_reads.user_id":
                query.uid = val
                return query
            return keep(lambda r: r[key] == val)
        query.select = query.order = query.range = query.limit = lambda *args, **kw: query
        query.eq = match
        query.contains = lambda k, v: keep(lambda r: v[0] in r[k])
        query.in_ = lambda k, v: keep(lambda r: r[k] in v)
        query.not_ = SimpleNamespace(in_=lambda k, v: keep(lambda r: r[k] not in v))
        query.gt = lambda k, v: keep(lambda r: r[k] > v)
        query.execute = lambda: SimpleNamespace(data=[
            dict(r, notification_reads=[{"read_at": "now"}] if (query.uid, r["id"]) in self.reads else [])
            for r in rows
        ])
        return query

    def test_scope_and_cutoff(self):
        self.assertEqual([r["id"] for r in api.visible_notifications(self.user)], ["new", "second"])
        self.assertEqual(api.visible_notifications(dict(self.user, created_at=None)), [])
        self.assertEqual(api.visible_notifications(dict(self.user, created_at="2026-01-04T00:00:00Z")), [])
        for nid in ("old", "same", "unassigned", "dealer", "notif-01"):
            with self.assertRaises(HTTPException):
                api.mark_as_read(nid, self.user)
        with self.assertRaises(HTTPException):
            api.mark_all_as_read("three", self.user)
        self.assertFalse(self.reads)

    def test_personal_read_and_mark_all(self):
        other = dict(self.user, id="b")
        self.assertEqual(api.get_unread_count(None, self.user)["unreadCount"], 2)
        api.mark_as_read("new", self.user)
        api.mark_as_read("new", self.user)
        self.assertEqual(api.get_notification_by_id("new", self.user)["status"], "READ")
        self.assertEqual(api.get_notification_by_id("new", other)["status"], "UNREAD")
        self.assertEqual(api.get_unread_count(None, other)["unreadCount"], 2)
        api.mark_all_as_read("two", other)
        self.assertEqual(api.get_unread_count("two", other)["unreadCount"], 0)
        self.assertEqual(api.get_unread_count("one", other)["unreadCount"], 1)
        self.assertEqual(api.get_unread_count("two", self.user)["unreadCount"], 1)
        api.mark_all_as_read(None, self.user)
        self.assertEqual(api.get_unread_count(None, self.user)["unreadCount"], 0)
        self.assertEqual(api.get_unread_count(None, other)["unreadCount"], 1)

