import { useEffect, useState, useRef } from "react";


function App() {
  const [token, setToken] = useState(localStorage.getItem("token"));

  const [songs, setSongs] = useState([]);
  const [currentSong, setCurrentSong] = useState(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [search, setSearch] = useState("");
  const [title, setTitle] = useState("");
  const [artist, setArtist] = useState("");
  const [file, setFile] = useState(null);
  const [cover, setCover] = useState(null);
  const audioRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [isShuffle, setIsShuffle] = useState(false);
  const [repeatMode, setRepeatMode] = useState("none");
  const [playbackRate, setPlaybackRate] = useState(1);
  const [volume, setVolume] = useState(1);
  const [likedSongs, setLikedSongs] = useState(() => {
    const saved = localStorage.getItem("likedSongs");
    return saved ? JSON.parse(saved) : [];
  });
  const [recentlyPlayed, setRecentlyPlayed] = useState([]);

  useEffect(() => {
    localStorage.setItem("likedSongs", JSON.stringify(likedSongs));
  }, [likedSongs]);

  // Fetch songs from backend
  useEffect(() => {
    if (!token) return;

    fetch("http://127.0.0.1:5000/songs/", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    })
      .then((res) => {
        if (!res.ok) {
          throw new Error("Unauthorized");
        }
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data)) {
          setSongs(data);
        } else {
          setSongs([]);
        }
      })
      .catch((err) => {
        console.error(err);
        setSongs([]);
      });
  }, [token]);


  useEffect(() => {
    if (audioRef.current && currentSong) {
      audioRef.current.load();
      audioRef.current.play();
      setIsPlaying(true);
    }
  }, [currentSong]);


  const filteredSongs = Array.isArray(songs)
    ? songs.filter(
      (song) =>
        song.title.toLowerCase().includes(search.toLowerCase()) ||
        song.artist.toLowerCase().includes(search.toLowerCase())
    )
    : [];


  const playSong = (song, index) => {
    setCurrentSong(song);
    setCurrentIndex(index);
    setRecentlyPlayed((prev) => {
      const updated = [song, ...prev.filter((s) => s.id !== song.id)];
      return updated.slice(0, 5);
    });
  };


  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();

    }
    setIsPlaying(!isPlaying);
  };


  const nextSong = () => {
    if (!songs.length)
      return;

    let nextIndex;
    if (isShuffle) {
      nextIndex = Math.floor(Math.random() * songs.length);
    } else {
      nextIndex = (currentIndex + 1) % songs.length;
    }
    setCurrentSong(songs[nextIndex]);
    setCurrentIndex(nextIndex);
  };

  const prevSong = () => {
    if (!songs.length) return;
    const prevIndex =
      (currentIndex - 1 + songs.length) % songs.length;
    setCurrentSong(songs[prevIndex]);
    setCurrentIndex(prevIndex);

  };


  const updateProgress = () => {
    const current = audioRef.current.currentTime;
    const total = audioRef.current.duration;
    setProgress(current);
    setDuration(total);
  };

  const handleSeek = (e) => {
    audioRef.current.currentTime = e.target.value;
    setProgress(e.target.value);
  };

  const handleEnded = () => {
    if (repeatMode === "one") audioRef.current.play();
    else if (repeatMode === "all") nextSong();
  };

  const handleUpload = async () => {
    if (!file || !cover || !title || !artist) {
      alert("Fill all fields");
      return;
    }

    const formData = new FormData();
    formData.append("title", title);
    formData.append("artist", artist);
    formData.append("file", file);
    formData.append("cover", cover);

    try {
      const uploadRes = await fetch("http://127.0.0.1:5000/songs/upload", {
        method: "POST",
        headers: {
          Authorization: `Bearer ${token}`,
        },
        body: formData,
      });

      const uploadData = await uploadRes.json();

      if (!uploadRes.ok) {
        console.error(uploadData);
        alert("Upload failed");
        return;
      }

      alert("Uploaded successfully!");


      const res = await fetch("http://127.0.0.1:5000/songs/", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const data = await res.json();
      setSongs(Array.isArray(data) ? data : []);

      
      setTitle("");
      setArtist("");
      setFile(null);
      setCover(null);

    } catch (error) {
      console.error("Upload error:", error);
      alert("Something went wrong");
    }
  };



  const handleDelete = async (id) => {
    const confirmDelete = window.confirm("Are you sure you want to delete this song?");
    if (!confirmDelete) return;

    await fetch(`http://127.0.0.1:5000/songs/${id}`, {
      method: "DELETE",
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });


    const res = await fetch("http://127.0.0.1:5000/songs/", {
      headers: {
        Authorization: `Bearer ${token}`,
      },
    });

    const data = await res.json();
    setSongs(data);

    if (currentSong && currentSong.id === id) setCurrentSong(null);
  };

  const formatTime = (time) => {
    if (!time) return "0:00";
    const minutes = Math.floor(time / 60);
    const seconds = Math.floor(time % 60).toString().padStart(2, "0");
    return `${minutes}:${seconds}`;
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken(null);
  };


  if (!token) {
    return (
      <div className="flex items-center justify-center h-screen bg-black text-white">
        <button
          onClick={async () => {
            const email = prompt("Enter email");
            const password = prompt("Enter password");

            const res = await fetch("http://127.0.0.1:5000/auth/login", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({ email, password }),
            });

            const data = await res.json();
            console.log(data);

            if (data.access_token) {
              localStorage.setItem("token", data.access_token);
              setToken(data.access_token);
            } else {
              alert("Login failed");
            }
          }}
          className="bg-green-500 px-6 py-3 rounded"
        >
          Login
        </button>
      </div>
    );
  }

  return (
    <div className="flex  h-screen bg-black text-white">
      {/* Sidebar */}

      <div className="w-60 bg-[#121212] p-6 flex flex-col justify-between">
        <div>
          <h1 className="text-2xl font-bold text-green-500 mb-10">Spotify Clone</h1>
          <div className="space-y-4 text-gray-300">
            <p className="hover:text-white cursor-pointer">🏠 Home</p>
            <p className="hover:text-white cursor-pointer">🔍 Search</p>
            <p className="hover:text-white cursor-pointer">📚 Your Library</p>
          </div>
        </div>

          <div className="flex flex-col gap-4">
          {token && (
            <button
              onClick={handleLogout}
              className="bg-red-500 px-3 py-1 rounded mb-5 text-sm cursor-pointer hover:bg-red-600 w-fit"
            >
              Logout
            </button>
          )}

        <div className="text-xs text-gray-500">Made with ❤️</div>
      </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 bg-gradient-to-b from-[#1f1f1f] to-black p-8 overflow-y-auto pb-32">
        {/* Upload */}
        <div className="mb-8 bg-[#181818] p-6 rounded-lg">
          <h3 className="text-xl mb-4 font-semibold">Upload Song</h3>
          <input
            type="text"
            placeholder="Title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="mb-3 w-full p-2 bg-[#282828] rounded"
          />
          <input
            type="text"
            placeholder="Artist"
            value={artist}
            onChange={(e) => setArtist(e.target.value)}
            className="mb-3 w-full p-2 bg-[#282828] rounded"
          />
          <input type="file" accept="audio/*" onChange={(e) => setFile(e.target.files[0])} className="mb-3 w-full" />
          <input type="file" accept="image/*" onChange={(e) => setCover(e.target.files[0])} className="mb-3 w-full" />
          <button
            onClick={handleUpload}
            className="bg-green-500 hover:bg-green-400 px-5 py-2 rounded-full text-black font-semibold cursor-pointer"
          >
            Upload
          </button>
        </div>

        {/* Search */}
        <input
          type="text"
          placeholder="Search..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="mb-8 w-full p-3 bg-[#282828] rounded"
        />

        {/* Liked Songs */}
        {likedSongs.length > 0 && (
          <div className="mb-10">
            <h2 className="text-xl font-semibold mb-4">❤️ Liked Songs</h2>
            <div className="grid grid-cols-5 gap-4">
              {songs
                .filter((song) => likedSongs.includes(song.id))
                .map((song, index) => (
                  <div
                    key={song.id}
                    onClick={() => playSong(song, index)}
                    className="bg-[#181818] p-4 rounded-lg hover:bg-[#282828] cursor-pointer"
                  >
                    <img
                      src={`http://127.0.0.1:5000${song.cover_url}`}
                      className="h-32 w-full object-cover rounded mb-2"
                      alt="cover"
                    />
                    <p className="text-sm font-semibold truncate">{song.title}</p>
                  </div>
                ))}
            </div>
          </div>
        )}

        {/* Recently Played */}
        {recentlyPlayed.length > 0 && (
          <div className="mb-10">
            <h2 className="text-xl font-semibold mb-4">🕒 Recently Played</h2>
            <div className="grid grid-cols-5 gap-4">
              {recentlyPlayed.map((song, index) => (
                <div
                  key={song.id}
                  onClick={() => playSong(song, index)}
                  className="bg-[#181818] p-4 rounded-lg hover:bg-[#282828] cursor-pointer"
                >
                  <img
                    src={`http://127.0.0.1:5000${song.cover_url}`}
                    className="h-32 w-full object-cover rounded mb-2"
                    alt="cover"
                  />
                  <p className="text-sm font-semibold truncate">{song.title}</p>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Songs Grid */}
        <div className="grid grid-cols-5 gap-4">
          {filteredSongs.map((song, index) => (
            <div
              key={song.id}
              className="bg-[#181818] p-4 rounded-lg hover:bg-[#282828] transition relative group"
            >
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  handleDelete(song.id);
                }}
                className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 bg-red-600 text-white text-xs px-2 py-1 rounded"
              >
                🗑
              </button>
              <div onClick={() => playSong(song, index)} className="cursor-pointer">
                <img
                  src={song.cover_url ? `http://127.0.0.1:5000${song.cover_url}` : "https://via.placeholder.com/300"}
                  alt="cover"
                  className="h-40 w-full object-cover rounded-xl mb-4"
                />
                <p className="font-semibold truncate">{song.title}</p>
                <p className="text-sm text-gray-400 truncate">{song.artist}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Player */}
      {currentSong && (
        <>
          <div
            className="fixed inset-0 -z-10 blur-3xl opacity-20"
            style={{
              backgroundImage: `url(http://127.0.0.1:5000${currentSong.cover_url})`,
              backgroundSize: "cover",
              backgroundPosition: "center",
            }}
          />
          <div className="fixed bottom-0 left-60 right-0 bg-[#181818] border-t border-gray-800 px-8 py-4">
            <audio
              ref={audioRef}
              src={`http://127.0.0.1:5000${currentSong.file_url}`}
              onTimeUpdate={updateProgress}
              onEnded={handleEnded}
            />
            {/* Player Controls */}
            <div className="grid grid-cols-3 items-center">
              {/* LEFT */}
              <div className="flex items-center gap-4">
                <img
                  src={currentSong.cover_url ? `http://127.0.0.1:5000${currentSong.cover_url}` : "https://via.placeholder.com/60"}
                  alt="cover"
                  className="h-14 w-14 rounded object-cover"
                />
                <div>
                  <p className="text-sm font-semibold">{currentSong.title}</p>
                  <p className="text-xs text-gray-400">{currentSong.artist}</p>
                </div>
                <button
                  onClick={() => {
                    if (likedSongs.includes(currentSong.id))
                      setLikedSongs(likedSongs.filter((id) => id !== currentSong.id));
                    else setLikedSongs([...likedSongs, currentSong.id]);
                  }}
                  className="ml-4 text-xl"
                >
                  {likedSongs.includes(currentSong.id) ? "❤️" : "🤍"}
                </button>
              </div>

              {/* CENTER */}
              <div className="flex flex-col items-center">
                <div className="flex items-center gap-8 mb-2">
                  <button onClick={() => setIsShuffle(!isShuffle)} className={isShuffle ? "text-green-500" : "text-gray-400"}>
                    🔀
                  </button>
                  <button onClick={prevSong}>⏮</button>
                  <button
                    onClick={togglePlay}
                    className="bg-white text-black rounded-full w-12 h-12 flex items-center justify-center text-lg shadow-lg"
                  >
                    {isPlaying ? "⏸" : "▶"}
                  </button>
                  <button onClick={nextSong}>⏭</button>
                  <button
                    onClick={() =>
                      setRepeatMode(repeatMode === "none" ? "all" : repeatMode === "all" ? "one" : "none")
                    }
                    className={repeatMode !== "none" ? "text-green-500" : "text-gray-400"}
                  >
                    {repeatMode === "one" ? "🔂" : "🔁"}
                  </button>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-xs text-gray-400">{formatTime(progress)}</span>
                  <input type="range" min="0" max={duration} value={progress} onChange={handleSeek} className="w-[380px]" />
                  <span className="text-xs text-gray-400">{formatTime(duration)}</span>
                </div>
              </div>

              {/* RIGHT */}
              <div className="flex flex-col items-end gap-4">
                <div className="flex items-center gap-2">
                  🔊
                  <input
                    type="range"
                    min="0"
                    max="1"
                    step="0.01"
                    value={volume}
                    onChange={(e) => {
                      const vol = parseFloat(e.target.value);
                      setVolume(vol);
                      audioRef.current.volume = vol;
                    }}
                    className="w-24"
                  />
                </div>
                <a href={`http://127.0.0.1:5000${currentSong.file_url}`} download className="text-gray-400 hover:text-white text-lg">
                  ⬇
                </a>
                <select
                  value={playbackRate}
                  onChange={(e) => {
                    const rate = parseFloat(e.target.value);
                    setPlaybackRate(rate);
                    audioRef.current.playbackRate = rate;
                  }}
                  className="bg-black border border-gray-600 text-sm px-2 py-1 rounded"
                >
                  <option value="0.5">0.5x</option>
                  <option value="1">1x</option>
                  <option value="1.5">1.5x</option>
                  <option value="2">2x</option>
                </select>

                <div className="text-xs text-gray-400 mt-3 max-h-24 overflow-y-auto w-40">
                  <p className="mb-2 font-semibold text-white">Up Next</p>
                  {songs.slice(currentIndex + 1, currentIndex + 4).map((song) => (
                    <p key={song.id} className="truncate hover:text-white cursor-pointer">
                      {song.title}
                    </p>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}

export default App;
