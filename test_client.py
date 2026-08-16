"""
Voice for All - Phase 11 Local HTTP Test Client
------------------------------------------------
Sends a GET request to the local HTTP test server at /api/status
and prints the structured response to verify laptop-to-server connectivity.
"""

import json
import urllib.request
import urllib.error
import socket
import sys


def get_local_ip() -> str:
    s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
    try:
        s.connect(("10.170.111.133", 80))
        ip = s.getsockname()[0]
    except Exception:
        try:
            s.connect(("8.8.8.8", 80))
            ip = s.getsockname()[0]
        except Exception:
            ip = "10.170.111.1"
    finally:
        s.close()
    return ip


TARGET_HOST = get_local_ip()
TARGET_PORT = 8000
TARGET_URL = f"http://{TARGET_HOST}:{TARGET_PORT}/api/status"


def test_status_endpoint(url: str = TARGET_URL) -> None:
    print("========================================")
    print("       VOICE FOR ALL CLIENT TEST        ")
    print("========================================")
    print(f"\nTarget URL: {url}\n")

    req = urllib.request.Request(
        url,
        headers={"User-Agent": "VoiceForAll-TestClient/1.0"}
    )

    try:
        with urllib.request.urlopen(req, timeout=10) as response:
            status_code = response.status
            body = response.read().decode("utf-8")
            
            try:
                parsed_json = json.loads(body)
                formatted_json = json.dumps(parsed_json, indent=4)
            except json.JSONDecodeError:
                formatted_json = body

            print(f"HTTP Status : {status_code}")
            print(f"Connection  : SUCCESS\n")
            print("Response:")
            print(formatted_json)
            print("\n========================================\n")
            return

    except urllib.error.HTTPError as e:
        print(f"HTTP Status : {e.code}")
        print(f"Connection  : FAILED (HTTP Error)")
        print(f"Details     : {e.reason}")
    except urllib.error.URLError as e:
        print(f"Connection  : FAILED (Network / URL Error)")
        print(f"Details     : {e.reason}")
        print("\nTroubleshooting tips:")
        print("1. Ensure `python test_server.py` is running.")
        print(f"2. Check if the laptop IP is currently {TARGET_HOST}.")
        print("3. Check Windows Firewall rules for port 8000.")
    except Exception as e:
        print(f"Connection  : FAILED (Unexpected error: {e})")

    print("\n========================================\n")
    sys.exit(1)


if __name__ == "__main__":
    test_status_endpoint()
