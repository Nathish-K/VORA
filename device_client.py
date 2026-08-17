"""
Device Client Wrapper (Root-level convenience module)
----------------------------------------------------
Re-exports DeviceClient and send_command from app.device.device_client.
Includes interactive testing CLI for sending commands directly to the Android device.
"""

from app.device.device_client import (
    DEFAULT_ANDROID_BASE_URL,
    DEFAULT_TIMEOUT_SECONDS,
    DeviceClient,
    send_command,
)

__all__ = [
    "DeviceClient",
    "send_command",
    "DEFAULT_ANDROID_BASE_URL",
    "DEFAULT_TIMEOUT_SECONDS",
]


if __name__ == "__main__":
    import json
    import sys

    client = DeviceClient()
    print("=" * 60)
    print("      VOICE FOR ALL -- ANDROID DEVICE CLIENT TEST")
    print("=" * 60)
    print(f"Target Base URL: {client.base_url}\n")

    print("[1] Testing /api/status...")
    status = client.check_status()
    print(f"Status Result: {json.dumps(status, indent=2)}\n")

    print("[2] Enter action to test (e.g. 'open_app', 'flashlight_on', 'flashlight_off'):")
    try:
        action = input("Action [default: flashlight_on]: ").strip() or "flashlight_on"
        cmd = {"action": action}
        if action == "open_app":
            app_name = input("App name [default: spotify]: ").strip() or "spotify"
            cmd["app"] = app_name

        print(f"\nSending payload: {json.dumps(cmd)}")
        resp = client.send_command(cmd)
        print(f"Response:\n{json.dumps(resp, indent=2)}")
    except (KeyboardInterrupt, EOFError):
        print("\nExiting.")
        sys.exit(0)
