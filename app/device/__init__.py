"""
Device Package (Level 6 / Phase 13.3)
------------------------------------
Provides HTTP device communication for dispatching interpreted commands
to the Android VoiceForAll HTTP server.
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
