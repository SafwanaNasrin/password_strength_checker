
import re
import requests


def check_breach_range(prefix):

    if not re.fullmatch(r"[A-Fa-f0-9]{5}", prefix):
        raise ValueError("Invalid hash prefix")

    url = f"https://api.pwnedpasswords.com/range/{prefix.upper()}"

    headers = {
        "User-Agent": "PassGuard-Security",
        "Add-Padding": "true"
    }

    response = requests.get(
        url,
        headers=headers,
        timeout=10
    )

    response.raise_for_status()

    return response.text
