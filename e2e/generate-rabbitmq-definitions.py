#!/usr/bin/env python3
"""Render isolated RabbitMQ definitions without changing the broker repository."""
import base64
import hashlib
import json
import os
from pathlib import Path

template = Path("/input/definitions.template.json")
output = Path("/runtime/definitions.json")
username = os.environ["E2E_RABBITMQ_USERNAME"]
password = os.environ["E2E_RABBITMQ_PASSWORD"]
salt = os.urandom(4)
digest = hashlib.sha256(salt + password.encode("utf-8")).digest()
data = json.loads(template.read_text(encoding="utf-8"))
users = data.get("users", [])
if not users:
    raise SystemExit("RabbitMQ definitions template has no user")
users[0]["name"] = username
users[0]["password_hash"] = base64.b64encode(salt + digest).decode("ascii")
data["permissions"] = [
    {**permission, "user": username} for permission in data.get("permissions", [])
]
output.parent.mkdir(parents=True, exist_ok=True)
output.write_text(json.dumps(data, indent=2) + "\n", encoding="utf-8")
print(f"Rendered isolated RabbitMQ definitions to {output}")
