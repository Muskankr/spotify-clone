from flask import Blueprint, request, jsonify, send_from_directory, current_app
from extensions import db
from models import Song
import os
from flask_jwt_extended import jwt_required, get_jwt_identity


songs_bp = Blueprint("songs", __name__)

# 🎵 Upload Song
@songs_bp.route("/upload", methods=["POST"])
@jwt_required()
def upload_song():

    file = request.files.get("file")
    title = request.form.get("title")
    artist = request.form.get("artist")
    cover = request.files.get("cover")

    if not file:
        return jsonify({"error": "No file uploaded"}), 400

    if not title or not artist:
        return jsonify({"error": "Title and Artist required"}), 400

    upload_folder = current_app.config["UPLOAD_FOLDER"]
    os.makedirs(upload_folder, exist_ok=True)

    # ✅ Save audio
    file_path = os.path.join(upload_folder, file.filename)
    file.save(file_path)

    # ✅ Save cover (if exists)
    cover_filename = None
    if cover:
        cover_filename = cover.filename
        cover_path = os.path.join(upload_folder, cover_filename)
        cover.save(cover_path)

    new_song = Song(
        title=title,
        artist=artist,
        file_path=file.filename,
        cover_path=cover_filename
    )

    db.session.add(new_song)
    db.session.commit()

    return jsonify({"message": "Song uploaded successfully"}), 201


# 🎵 Get All Songs
@songs_bp.route("/", methods=["GET"])
@jwt_required()
def get_songs():

    songs = Song.query.all()

    result = []
    for song in songs:
        result.append({
            "id": song.id,
            "title": song.title,
            "artist": song.artist,
            "file_url": f"/songs/stream/{song.file_path}",
            "cover_url": f"/songs/stream/{song.cover_path}" if song.cover_path else None
        })

    return jsonify(result)


# 🎵 Stream Song
@songs_bp.route("/stream/<filename>", methods=["GET"])
def stream_song(filename):
    upload_folder = current_app.config["UPLOAD_FOLDER"]
    return send_from_directory(upload_folder, filename)


# 🎵 Delete Song
@songs_bp.route("/<int:id>", methods=["DELETE"])
@jwt_required()
def delete_song(id):

    song = Song.query.get(id)

    if not song:
        return jsonify({"error": "Song not found"}), 404

    upload_folder = current_app.config["UPLOAD_FOLDER"]

    # delete audio
    audio_path = os.path.join(upload_folder, song.file_path)
    if os.path.exists(audio_path):
        os.remove(audio_path)

    # delete cover
    if song.cover_path:
        cover_path = os.path.join(upload_folder, song.cover_path)
        if os.path.exists(cover_path):
            os.remove(cover_path)

    db.session.delete(song)
    db.session.commit()

    return jsonify({"message": "Song deleted successfully"}), 200
