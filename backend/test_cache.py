"""Cache tests run without database writes. Set TEST_REDIS_URL for a live Redis check."""
import os
import unittest
from unittest.mock import patch
from uuid import uuid4

from fastapi import Depends, FastAPI
from fastapi.testclient import TestClient
import redis

import cache


class CacheTests(unittest.TestCase):
    def setUp(self):
        self.values = {}
        self.calls = 0
        self.user = {"id": "one", "role": "STATION_MANAGER", "assigned_stations": ["a"]}

        def store(key, value, nx=False):
            if not nx or key not in self.values:
                self.values[key] = value

        self.redis = unittest.mock.Mock()
        self.redis.get.side_effect = self.values.get
        self.redis.set.side_effect = store
        self.redis.setex.side_effect = lambda k, ttl, v: store(k, v)
        self.client_patch = patch.object(cache, "_get_client", return_value=self.redis)
        self.client_patch.start()
        self.addCleanup(self.client_patch.stop)
        self.addCleanup(setattr, cache, "_pending_invalidation", False)
        app = FastAPI()
        app.middleware("http")(cache.invalidate_after_write)

        def account():
            return self.user

        @app.get("/report")
        @cache.cached_read(5)
        def report(station: str, _user: dict = Depends(account)):
            self.calls += 1
            return {"calls": self.calls}

        @app.patch("/shifts")
        def change():
            return {"saved": True}

        self.client = TestClient(app)

    def read(self, station="a"):
        return self.client.get("/report", params={"station": station}).json()["calls"]

    def test_identity_station_and_filter_isolation(self):
        self.assertEqual(self.read(), self.read())
        self.assertEqual(self.read("b"), 2)
        self.user["id"] = "two"
        self.assertEqual(self.read(), 3)
        self.user["assigned_stations"] = ["a", "b"]
        self.assertEqual(self.read(), 4)
        self.user["role"] = "DEALER_OWNER"
        self.assertEqual(self.read(), 5)
        self.user["dealer_id"] = "other"
        self.assertEqual(self.read(), 6)
        self.assertEqual(self.redis.setex.call_args.args[1], 5)

    def test_write_invalidates_all_filters(self):
        self.read()
        self.read("b")
        self.client.patch("/shifts").raise_for_status()
        self.assertEqual(self.read(), 3)
        self.assertEqual(self.read("b"), 4)

    def test_cache_down_during_write(self):
        self.read()
        self.redis.set.side_effect = redis.ConnectionError()
        self.client.patch("/shifts").raise_for_status()
        self.assertEqual(self.read(), 2)
        self.redis.set.side_effect = lambda k, v: self.values.update({k: v})
        self.assertEqual(self.read(), 3)
        self.assertEqual(self.read(), 3)

    def test_disabled_or_unavailable(self):
        with patch.object(cache, "_get_client", return_value=None):
            self.assertNotEqual(self.read(), self.read())
        self.redis.get.side_effect = redis.TimeoutError()
        self.assertNotEqual(self.read(), self.read())

    @unittest.skipUnless(os.getenv("TEST_REDIS_URL"), "no test Redis configured")
    def test_live_redis(self):
        db = redis.from_url(os.environ["TEST_REDIS_URL"], decode_responses=True)
        with patch.object(cache, "_get_client", return_value=db), patch.dict(
            os.environ, CACHE_NAMESPACE="test-" + uuid4().hex
        ):
            try:
                cache.cache_set("station_name:a", "Central", ttl_seconds=60)
                cache.cache_set("other:a", [])
                self.assertEqual(cache.cache_get("station_name:a"), "Central")
                self.assertTrue(0 < db.ttl(cache._named_key(db, "station_name:a")) <= 60)
                cache.cache_delete_prefix("station_name:")
                self.assertIsNone(cache.cache_get("station_name:a"))
                self.assertEqual(cache.cache_get("other:a"), [])
                self.assertEqual(self.read(), self.read())
                self.client.patch("/shifts").raise_for_status()
                self.assertIsNone(cache.cache_get("other:a"))
                self.assertEqual(self.read(), 2)
            finally:
                for key in db.scan_iter(cache._prefix() + ":*"):
                    db.delete(key)
                db.close()
