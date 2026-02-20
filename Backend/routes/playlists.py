from flask import Blueprint, jsonify

playlists_bp = Blueprint("playlists", __name__)

@playlists_bp.route("/", methods=["GET"])
def get_playlists():
    return jsonify({"message": "Playlists route working"})
