
from flask import Flask, render_template, jsonify, Response
from pathlib import Path
import requests
import re
import mimetypes

from breach_checker import check_breach_range

# Fix Windows MIME type issue
mimetypes.init()
mimetypes.add_type("text/css", ".css")
mimetypes.add_type("application/javascript", ".js")

app = Flask(__name__)

BASE_DIR = Path(__file__).resolve().parent


@app.route("/")
def home():
    return render_template("index.html")


@app.route("/api/common-passwords")
def common_passwords():

    file_path = BASE_DIR / "common_passwords.txt"

    if not file_path.exists():
        return jsonify({
            "error": "Password list unavailable"
        }), 503

    passwords = file_path.read_text(
        encoding="utf-8",
        errors="replace"
    ).splitlines()

    return jsonify(passwords)


@app.route("/api/breach/<prefix>")
def breach(prefix):

    if not re.fullmatch(r"[A-Fa-f0-9]{5}", prefix):
        return jsonify({
            "error": "Invalid hash prefix"
        }), 400

    try:

        result = check_breach_range(prefix)

        return Response(
            result,
            mimetype="text/plain"
        )

    except requests.RequestException:

        return jsonify({
            "error": "Breach service unavailable"
        }), 503


@app.after_request
def security_headers(response):

    response.headers["X-Content-Type-Options"] = "nosniff"

    response.headers["X-Frame-Options"] = "DENY"

    response.headers["Referrer-Policy"] = "no-referrer"

    response.headers["Cache-Control"] = "no-store"

    response.headers["Content-Security-Policy"] = (
        "default-src 'self'; "
        "script-src 'self'; "
        "style-src 'self'; "
        "connect-src 'self'; "
        "frame-ancestors 'none'; "
        "form-action 'none'; "
        "base-uri 'none'"
    )

    return response


if __name__ == "__main__":

    app.run(
        host="127.0.0.1",
        port=5000,
        debug=False
    )

