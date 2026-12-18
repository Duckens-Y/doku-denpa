"""Emit SQL for Wrangler d1 execute. Keep the output outside the repository."""
import json
from urllib.request import urlopen

source = "https://doku-denpa-wall.dappledbeak6.chatgpt.site/api/messages"
with urlopen(source, timeout=20) as response:
    rows = json.load(response)
statements = []
for row in rows:
    key, body = row["id"], row["body"]
    if type(key) is not int or not isinstance(body, str) or not 1 <= len(body) <= 280 or "\0" in body:
        raise ValueError("Unexpected legacy message")
    # Hex encoding keeps arbitrary text out of the SQL syntax.
    statements.append(
        f"INSERT INTO messages (legacy_id,body) VALUES ({key}, CAST(X'{body.encode().hex()}' AS TEXT)) "
        "ON CONFLICT(legacy_id) DO NOTHING;"
    )
print(*statements, sep="\n")
