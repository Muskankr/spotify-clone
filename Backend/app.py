from flask import Flask, send_from_directory
from extensions import db, jwt, bcrypt
from flask_cors import CORS
import os
from datetime import timedelta


def create_app():
    app = Flask(__name__)

    app.config["SQLALCHEMY_DATABASE_URI"] = "sqlite:///spotify.db"
    app.config["SQLALCHEMY_TRACK_MODIFICATIONS"] = False
    app.config["JWT_SECRET_KEY"] = "your_secret_key_here"
    app.config["JWT_ACCESS_TOKEN_EXPIRES"] = timedelta(days=7)

    UPLOAD_FOLDER = "uploads"
    app.config["UPLOAD_FOLDER"] = UPLOAD_FOLDER

    if not os.path.exists(UPLOAD_FOLDER):
        os.makedirs(UPLOAD_FOLDER)

    CORS(app)
    db.init_app(app)
    jwt.init_app(app)
    bcrypt.init_app(app)



    from routes.auth import auth_bp
    from routes.songs import songs_bp
    from routes.playlists import playlists_bp

    app.register_blueprint(auth_bp, url_prefix="/auth")
    app.register_blueprint(songs_bp, url_prefix="/songs")
    app.register_blueprint(playlists_bp, url_prefix="/playlists")

    @app.route("/uploads/<filename>")
    def uploaded_file(filename):
        return send_from_directory(app.config["UPLOAD_FOLDER"], filename)

    return app


app = create_app()

if __name__ == "__main__":
    with app.app_context():
        db.create_all()
    app.run(debug=True)
