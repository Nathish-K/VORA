"""
Unit Tests for Android DeviceClient (Phase 13.3)
-----------------------------------------------
Tests all HTTP command dispatches, status checks, error handling,
timeouts, and metadata stripping using mocked network responses.
"""

from unittest.mock import MagicMock, patch
import pytest
import requests
from app.device.device_client import DeviceClient


class TestDeviceClient:
    """Test suite for DeviceClient HTTP operations."""

    @pytest.fixture(autouse=True)
    def setup_client(self) -> None:
        self.client = DeviceClient(base_url="http://10.170.111.133:8080", timeout=2.0)

    # 1. Valid open_app command (Spotify)
    @patch("requests.post")
    def test_send_open_app_spotify_success(self, mock_post: MagicMock) -> None:
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "success": True,
            "action": "open_app",
            "app": "spotify",
            "status": "launched",
            "package": "com.spotify.music",
            "device": "Redmi K50i",
        }
        mock_post.return_value = mock_response

        res = self.client.send_command({"action": "open_app", "app": "spotify"})

        assert res["success"] is True
        assert res["status_code"] == 200
        assert res["action"] == "open_app"
        assert res["app"] == "spotify"
        assert res["package"] == "com.spotify.music"
        mock_post.assert_called_once_with(
            "http://10.170.111.133:8080/api/command",
            json={"action": "open_app", "app": "spotify"},
            headers={"Content-Type": "application/json"},
            timeout=2.0,
        )

    # 2. Valid flashlight_on command
    @patch("requests.post")
    def test_send_flashlight_on_success(self, mock_post: MagicMock) -> None:
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "success": True,
            "action": "flashlight_on",
            "status": "enabled",
        }
        mock_post.return_value = mock_response

        res = self.client.send_command({"action": "flashlight_on"})

        assert res["success"] is True
        assert res["status_code"] == 200
        assert res["action"] == "flashlight_on"

    # 3. Valid flashlight_off command
    @patch("requests.post")
    def test_send_flashlight_off_success(self, mock_post: MagicMock) -> None:
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {
            "success": True,
            "action": "flashlight_off",
            "status": "disabled",
        }
        mock_post.return_value = mock_response

        res = self.client.send_command({"action": "flashlight_off"})

        assert res["success"] is True
        assert res["status_code"] == 200
        assert res["action"] == "flashlight_off"

    # 4. CommandInterpreter metadata stripping ("type" excluded)
    @patch("requests.post")
    def test_send_command_strips_internal_metadata(self, mock_post: MagicMock) -> None:
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {"success": True, "action": "open_app", "app": "youtube"}
        mock_post.return_value = mock_response

        # Input with internal Python metadata
        cmd_with_metadata = {
            "type": "command",
            "action": "open_app",
            "app": "youtube",
            "text": "Open YouTube",
        }
        res = self.client.send_command(cmd_with_metadata)

        assert res["success"] is True
        # Verify that "type" and "text" were NOT sent in the HTTP body
        mock_post.assert_called_once_with(
            "http://10.170.111.133:8080/api/command",
            json={"action": "open_app", "app": "youtube"},
            headers={"Content-Type": "application/json"},
            timeout=2.0,
        )

    # 5. HTTP 400 error response handled cleanly
    @patch("requests.post")
    def test_http_400_error_response_handled_gracefully(self, mock_post: MagicMock) -> None:
        mock_response = MagicMock()
        mock_response.status_code = 400
        mock_response.json.return_value = {
            "success": False,
            "action": "dance",
            "error": "Unsupported action",
        }
        mock_post.return_value = mock_response

        res = self.client.send_command({"action": "dance"})

        assert res["success"] is False
        assert res["status_code"] == 400
        assert res["error"] == "Unsupported action"

    # 6. Connection error / device unreachable handled cleanly
    @patch("requests.post")
    def test_connection_error_handled_gracefully(self, mock_post: MagicMock) -> None:
        mock_post.side_effect = requests.exceptions.ConnectionError("Connection refused")

        res = self.client.send_command({"action": "open_app", "app": "spotify"})

        assert res["success"] is False
        assert res["status_code"] is None
        assert "Unable to connect" in res["error"]

    # 7. Timeout handled cleanly
    @patch("requests.post")
    def test_timeout_handled_gracefully(self, mock_post: MagicMock) -> None:
        mock_post.side_effect = requests.exceptions.Timeout("Read timed out")

        res = self.client.send_command({"action": "open_app", "app": "spotify"})

        assert res["success"] is False
        assert res["status_code"] is None
        assert "timed out" in res["error"]

    # 8. Non-JSON response handled safely
    @patch("requests.post")
    def test_non_json_response_handled(self, mock_post: MagicMock) -> None:
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.side_effect = ValueError("No JSON")
        mock_response.text = "OK"
        mock_post.return_value = mock_response

        res = self.client.send_command({"action": "flashlight_on"})

        assert res["success"] is True
        assert res["status_code"] == 200
        assert res["data"] == "OK"

    # 9. Empty or invalid command input
    def test_empty_or_invalid_command_input(self) -> None:
        res1 = self.client.send_command({})
        assert res1["success"] is False
        assert "Empty or invalid" in res1["error"]

        res2 = self.client.send_command(None)
        assert res2["success"] is False
        assert "Empty or invalid" in res2["error"]

        res3 = self.client.send_command({"app": "spotify"})  # missing 'action'
        assert res3["success"] is False
        assert "Missing 'action'" in res3["error"]

    # 10. check_status endpoint test
    @patch("requests.get")
    def test_check_status_success_and_failure(self, mock_get: MagicMock) -> None:
        # Success
        mock_response = MagicMock()
        mock_response.status_code = 200
        mock_response.json.return_value = {"status": "online", "device": "Redmi K50i"}
        mock_get.return_value = mock_response

        status_ok = self.client.check_status()
        assert status_ok["success"] is True
        assert status_ok["status_code"] == 200
        assert status_ok["data"]["device"] == "Redmi K50i"

        # Failure
        mock_get.side_effect = requests.exceptions.ConnectionError("Connection refused")
        status_err = self.client.check_status()
        assert status_err["success"] is False
        assert "unreachable" in status_err["error"]
