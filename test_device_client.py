"""
Standalone Test Runner for DeviceClient (Phase 13.3)
---------------------------------------------------
Runs unit tests with mocked HTTP responses and outputs a formatted report.
"""

import sys
from unittest.mock import MagicMock, patch
import requests
from app.device.device_client import DeviceClient


def run_standalone_tests() -> int:
    client = DeviceClient(base_url="http://10.170.111.133:8080", timeout=2.0)
    passed = 0
    failed = 0

    print("==================================================")
    print("VOICE FOR ALL -- DEVICE CLIENT UNIT TESTS")
    print("==================================================")

    # Test 1: Open App Spotify
    with patch("requests.post") as mock_post:
        mock_post.return_value.status_code = 200
        mock_post.return_value.json.return_value = {"success": True, "action": "open_app", "app": "spotify", "package": "com.spotify.music"}
        res = client.send_command({"action": "open_app", "app": "spotify"})
        if res.get("success") and res.get("app") == "spotify":
            print("[PASS] Open Spotify command")
            passed += 1
        else:
            print(f"[FAIL] Open Spotify command: {res}")
            failed += 1

    # Test 2: Flashlight ON
    with patch("requests.post") as mock_post:
        mock_post.return_value.status_code = 200
        mock_post.return_value.json.return_value = {"success": True, "action": "flashlight_on"}
        res = client.send_command({"action": "flashlight_on"})
        if res.get("success") and res.get("action") == "flashlight_on":
            print("[PASS] Flashlight ON command")
            passed += 1
        else:
            print(f"[FAIL] Flashlight ON command: {res}")
            failed += 1

    # Test 3: Flashlight OFF
    with patch("requests.post") as mock_post:
        mock_post.return_value.status_code = 200
        mock_post.return_value.json.return_value = {"success": True, "action": "flashlight_off"}
        res = client.send_command({"action": "flashlight_off"})
        if res.get("success") and res.get("action") == "flashlight_off":
            print("[PASS] Flashlight OFF command")
            passed += 1
        else:
            print(f"[FAIL] Flashlight OFF command: {res}")
            failed += 1

    # Test 4: Stripping internal metadata
    with patch("requests.post") as mock_post:
        mock_post.return_value.status_code = 200
        mock_post.return_value.json.return_value = {"success": True, "action": "open_app", "app": "youtube"}
        client.send_command({"type": "command", "action": "open_app", "app": "youtube", "text": "Open YouTube"})
        call_json = mock_post.call_args[1]["json"]
        if "type" not in call_json and "text" not in call_json and call_json.get("action") == "open_app":
            print("[PASS] Internal metadata stripping")
            passed += 1
        else:
            print(f"[FAIL] Metadata stripping: sent {call_json}")
            failed += 1

    # Test 5: HTTP 400 error
    with patch("requests.post") as mock_post:
        mock_post.return_value.status_code = 400
        mock_post.return_value.json.return_value = {"success": False, "error": "Unsupported action"}
        res = client.send_command({"action": "dance"})
        if not res.get("success") and res.get("status_code") == 400:
            print("[PASS] HTTP 400 error handled")
            passed += 1
        else:
            print(f"[FAIL] HTTP 400 error: {res}")
            failed += 1

    # Test 6: Connection error
    with patch("requests.post") as mock_post:
        mock_post.side_effect = requests.exceptions.ConnectionError("Connection refused")
        res = client.send_command({"action": "open_app", "app": "spotify"})
        if not res.get("success") and "Unable to connect" in res.get("error", ""):
            print("[PASS] Connection error handled")
            passed += 1
        else:
            print(f"[FAIL] Connection error: {res}")
            failed += 1

    # Test 7: Timeout error
    with patch("requests.post") as mock_post:
        mock_post.side_effect = requests.exceptions.Timeout("Read timed out")
        res = client.send_command({"action": "open_app", "app": "spotify"})
        if not res.get("success") and "timed out" in res.get("error", ""):
            print("[PASS] Timeout error handled")
            passed += 1
        else:
            print(f"[FAIL] Timeout error: {res}")
            failed += 1

    # Test 8: Empty/invalid input
    res_empty = client.send_command({})
    if not res_empty.get("success"):
        print("[PASS] Empty command payload rejected")
        passed += 1
    else:
        print(f"[FAIL] Empty command: {res_empty}")
        failed += 1

    # Test 9: Status endpoint
    with patch("requests.get") as mock_get:
        mock_get.return_value.status_code = 200
        mock_get.return_value.json.return_value = {"status": "online", "device": "Redmi K50i"}
        status_res = client.check_status()
        if status_res.get("success") and status_res["data"]["device"] == "Redmi K50i":
            print("[PASS] Device status check")
            passed += 1
        else:
            print(f"[FAIL] Status check: {status_res}")
            failed += 1

    print("\n------------------------------------------")
    print("RESULT")
    print("------------------------------------------")
    print(f"Passed: {passed}")
    print(f"Failed: {failed}\n")

    if failed == 0:
        print("ALL TESTS PASSED")
    else:
        print(f"TESTS FAILED: {failed} failed")
    print("==================================================")

    return 0 if failed == 0 else 1


if __name__ == "__main__":
    sys.exit(run_standalone_tests())
