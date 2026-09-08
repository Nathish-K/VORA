"""
Android Device Client Module (Phase 13.3)
----------------------------------------
Sends structured device commands to the local Android HTTP server
running on the Redmi K50i device (e.g. at http://10.170.111.133:8080).

Responsibilities:
- Manage device connection settings and base URL.
- Translate interpreted command dictionaries into Android API payloads.
- Dispatch POST requests to /api/command with JSON payloads.
- Handle HTTP status codes, connection errors, and timeouts gracefully.
- Return standardized structured dictionaries without raising uncaught network exceptions.
"""

from __future__ import annotations

import logging
import os
from typing import Any, Dict, Optional

import requests
from dotenv import load_dotenv

load_dotenv(override=True)

logger = logging.getLogger(__name__)

# Default Android HTTP server endpoint
DEFAULT_ANDROID_BASE_URL: str = os.getenv(
    "ANDROID_BASE_URL", "http://192.168.137.207:8080"
)
DEFAULT_TIMEOUT_SECONDS: float = 15.0



class DeviceClient:
    """
    HTTP client for communicating with the Android VoiceForAll device server.
    """

    def __init__(
        self,
        base_url: Optional[str] = None,
        timeout: float = DEFAULT_TIMEOUT_SECONDS,
    ) -> None:
        self.base_url = (base_url or DEFAULT_ANDROID_BASE_URL).rstrip("/")
        self.timeout = timeout

    def send_command(self, command: Optional[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Dispatches a structured command payload to the Android /api/command endpoint.

        Args:
            command: Command dictionary (e.g. {"action": "open_app", "app": "spotify"}).

        Returns:
            Dict[str, Any]: Structured result containing:
                - success (bool): True if Android executed the command successfully.
                - status_code (Optional[int]): HTTP response status code.
                - error (Optional[str]): Error description if unsuccessful.
                - Additional fields returned by Android (e.g. app, status, package, device).
        """
        # Validate input
        if not command or not isinstance(command, dict):
            logger.warning("[DeviceClient] Attempted to send invalid or empty command payload.")
            return {
                "success": False,
                "status_code": None,
                "error": "Empty or invalid command payload",
            }

        # Filter out internal Python metadata (e.g. "type") before sending to Android
        payload = {
            k: v for k, v in command.items()
            if k not in ("type", "text")
        }

        if not payload.get("action"):
            logger.warning("[DeviceClient] Missing required 'action' in command payload: %s", command)
            return {
                "success": False,
                "status_code": None,
                "error": "Missing 'action' field in command payload",
            }

        endpoint = f"{self.base_url}/api/command"
        logger.info("[DeviceClient] Sending command to Android %s: %s", endpoint, payload)

        try:
            response = requests.post(
                endpoint,
                json=payload,
                headers={"Content-Type": "application/json"},
                timeout=self.timeout,
            )

            # Try to decode JSON payload
            try:
                response_json = response.json()
            except Exception:
                response_json = None

            if response.status_code == 200:
                result: Dict[str, Any] = {
                    "success": True,
                    "status_code": 200,
                }
                if isinstance(response_json, dict):
                    result.update(response_json)
                    # Respect explicit success flag if provided by Android
                    if "success" in response_json:
                        result["success"] = bool(response_json["success"])
                else:
                    result["data"] = response.text

                logger.info("[DeviceClient] Android command succeeded: %s", result)
                return result

            # HTTP Non-200 Error
            error_msg = None
            if isinstance(response_json, dict):
                error_msg = response_json.get("error") or response_json.get("message")
            if not error_msg:
                error_msg = f"Android device rejected command (HTTP {response.status_code})"

            logger.error(
                "[DeviceClient] Android device returned HTTP %d: %s",
                response.status_code,
                error_msg,
            )
            result = {
                "success": False,
                "status_code": response.status_code,
                "error": error_msg,
            }
            if isinstance(response_json, dict):
                for k, v in response_json.items():
                    if k not in result:
                        result[k] = v
            return result

        except requests.exceptions.Timeout:
            err_msg = f"Connection to Android device timed out ({self.timeout}s)"
            logger.error("[DeviceClient] %s at %s", err_msg, endpoint)
            return {
                "success": False,
                "status_code": None,
                "error": err_msg,
            }

        except requests.exceptions.ConnectionError:
            err_msg = f"Unable to connect to Android device at {self.base_url} (Connection refused / unreachable)"
            logger.error("[DeviceClient] %s", err_msg)
            return {
                "success": False,
                "status_code": None,
                "error": err_msg,
            }

        except requests.exceptions.RequestException as exc:
            err_msg = f"Android HTTP request error: {exc}"
            logger.error("[DeviceClient] %s", err_msg)
            return {
                "success": False,
                "status_code": None,
                "error": err_msg,
            }

        except Exception as exc:
            err_msg = f"Unexpected error during Android device communication: {exc}"
            logger.error("[DeviceClient] %s", err_msg)
            return {
                "success": False,
                "status_code": None,
                "error": err_msg,
            }

    def check_status(self) -> Dict[str, Any]:
        """
        Sends a GET request to the Android /api/status endpoint.

        Returns:
            Dict[str, Any]: Server status dictionary or error result.
        """
        endpoint = f"{self.base_url}/api/status"
        try:
            response = requests.get(endpoint, timeout=self.timeout)
            if response.status_code == 200:
                try:
                    data = response.json()
                    return {
                        "success": True,
                        "status_code": 200,
                        "data": data,
                    }
                except Exception:
                    return {
                        "success": True,
                        "status_code": 200,
                        "data": response.text,
                    }
            return {
                "success": False,
                "status_code": response.status_code,
                "error": f"Android /api/status returned HTTP {response.status_code}",
            }
        except requests.exceptions.Timeout:
            return {
                "success": False,
                "status_code": None,
                "error": f"Status check timed out ({self.timeout}s)",
            }
        except requests.exceptions.ConnectionError:
            return {
                "success": False,
                "status_code": None,
                "error": f"Android device unreachable at {self.base_url}",
            }
        except Exception as exc:
            return {
                "success": False,
                "status_code": None,
                "error": str(exc),
            }


def send_command(command: Dict[str, Any]) -> Dict[str, Any]:
    """
    Convenience function to send a command using a default DeviceClient instance.
    """
    client = DeviceClient()
    return client.send_command(command)
