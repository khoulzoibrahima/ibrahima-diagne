const state = {
  albums: [],
  s3BaseUrl: "",
  tracks: [],
  currentTrackId: null,
  playbackMode: "sequence"
};

const DATA_VERSION = "20261214-r2-archives";

const els = {
  featuredRail: document.querySelector("#featuredRail"),
  albumRail: document.querySelector("#albumRail"),
  trackList: document.querySelector("#trackList"),
  searchInput: document.querySelector("#searchInput"),
  searchResults: document.querySelector("#searchResults"),
  homeView: document.querySelector("#homeView"),
  albumView: document.querySelector("#albumView"),
  audio: document.querySelector("#globalAudio"),
  playerCover: document.querySelector("#playerCover"),
  playerTitle: document.querySelector("#playerTitle"),
  playerMeta: document.querySelector("#playerMeta"),
  playerLyrics: document.querySelector("#playerLyrics"),
  playerLyricsTitle: document.querySelector("#playerLyricsTitle"),
  playerLyricsContent: document.querySelector("#playerLyricsContent"),
  playerLyricsToggle: document.querySelector("#playerLyricsToggle"),
  playerLyricsClose: document.querySelector("#playerLyricsClose"),
  playerMode: document.querySelector("#playerMode"),
  playerPrevious: document.querySelector("#playerPrevious"),
  playerNext: document.querySelector("#playerNext"),
  playerToggle: document.querySelector("#playerToggle")
};

async function init() {
  try {
    const response = await fetch(`data/tracks.json?v=${DATA_VERSION}`);
    const data = await response.json();
    state.s3BaseUrl = data.s3BaseUrl.replace(/\/$/, "");
    state.albums = data.albums;
    state.tracks = flattenTracks(data.albums);

    renderFeatured();
    renderAlbums();
    renderTracks();
    renderSearchResults("");
    setupEvents();
    openViewFromUrl(false);
  } catch (error) {
    renderError();
  }
}

function flattenTracks(albums) {
  return albums.flatMap((album) =>
    album.tracks.map((track) => ({
      ...track,
      albumId: album.id,
      albumTitle: album.title,
      albumYear: album.year,
      albumDescription: album.description
    }))
  );
}

function setupEvents() {
  document.addEventListener("click", (event) => {
    const playButton = event.target.closest("[data-play-track]");
    if (playButton) {
      event.preventDefault();
      playTrack(playButton.dataset.playTrack);
      return;
    }

    const albumLink = event.target.closest("a[href*='album.html?id='], a[href^='?album=']");
    if (albumLink) {
      const url = new URL(albumLink.href, window.location.href);
      const albumId = url.searchParams.get("id") || url.searchParams.get("album");
      if (albumId) {
        event.preventDefault();
        showAlbum(albumId, true);
        return;
      }
    }

    const homeLink = event.target.closest("[data-show-home]");
    if (homeLink) {
      event.preventDefault();
      showHome(true);
      return;
    }

    const homeAnchor = event.target.closest("a[href^='#']");
    if (homeAnchor && !els.albumView.hidden) {
      event.preventDefault();
      const targetId = homeAnchor.getAttribute("href");
      showHome(true);
      requestAnimationFrame(() => document.querySelector(targetId)?.scrollIntoView());
      return;
    }

    const lyricsButton = event.target.closest("[data-toggle-lyrics]");
    if (lyricsButton) {
      const panel = document.querySelector(`#${CSS.escape(lyricsButton.dataset.toggleLyrics)}`);
      if (panel) {
        panel.hidden = !panel.hidden;
        lyricsButton.textContent = panel.hidden ? "Paroles" : "Masquer";
      }
      return;
    }

  });

  els.playerToggle.addEventListener("click", () => {
    if (!state.currentTrackId) {
      const firstTrack = state.tracks[0];
      if (firstTrack) playTrack(firstTrack.id);
      return;
    }

    if (els.audio.paused) {
      els.audio.play();
    } else {
      els.audio.pause();
    }
  });

  els.playerLyricsToggle.addEventListener("click", () => {
    els.playerLyrics.hidden = !els.playerLyrics.hidden;
    setLyricsButtonState(!els.playerLyrics.hidden);
  });

  els.playerLyricsClose.addEventListener("click", () => {
    els.playerLyrics.hidden = true;
    setLyricsButtonState(false);
  });

  els.playerPrevious.addEventListener("click", () => playAdjacentTrack(-1));
  els.playerNext.addEventListener("click", () => playAdjacentTrack(1));

  els.playerMode.addEventListener("click", () => {
    state.playbackMode = state.playbackMode === "sequence" ? "repeat-one" : "sequence";
    els.audio.loop = state.playbackMode === "repeat-one";
    const active = state.playbackMode === "repeat-one";
    els.playerMode.classList.toggle("is-active", active);
    els.playerMode.setAttribute("aria-pressed", String(active));
  });

  els.audio.addEventListener("play", () => {
    els.playerToggle.innerHTML = iconMarkup("pause");
    els.playerToggle.setAttribute("aria-label", "Pause");
  });

  els.audio.addEventListener("pause", () => {
    els.playerToggle.innerHTML = iconMarkup("play");
    els.playerToggle.setAttribute("aria-label", "Lecture");
  });

  els.audio.addEventListener("ended", () => {
    els.playerToggle.innerHTML = iconMarkup("play");
    if (state.playbackMode === "sequence") playAdjacentTrack(1);
  });

  els.searchInput.addEventListener("input", () => {
    renderSearchResults(els.searchInput.value.trim());
  });

  window.addEventListener("popstate", () => openViewFromUrl(false));
}

function renderFeatured() {
  const featured = state.tracks.slice(0, 2);
  els.featuredRail.innerHTML = featured.map(renderFeaturedCard).join("") || renderEmptyState("Aucun son disponible.");
}

function renderFeaturedCard(track) {
  return `
    <a class="playlist-card featured-card" href="?album=${encodeURIComponent(track.albumId)}">
      <div class="playlist-cover" style="${albumPalette(track.albumYear)}">
        <span>Archives</span>
        <strong>${escapeHtml(track.albumYear)}</strong>
      </div>
      <div class="featured-copy">
        <p>${escapeHtml(track.albumTitle)}</p>
        <h3>${escapeHtml(track.title)}</h3>
        <span>Ibrahima Diagne</span>
      </div>
      <button class="featured-play" data-play-track="${escapeHtml(track.id)}" type="button" aria-label="Écouter ${escapeHtml(track.title)}">${iconMarkup("play")}</button>
    </a>
  `;
}

function renderAlbums() {
  els.albumRail.innerHTML = state.albums.map((album) => `
    <a class="playlist-card" href="?album=${encodeURIComponent(album.id)}">
      <div class="playlist-cover" style="${albumPalette(album.year)}">
        <span>Archives</span>
        <strong>${escapeHtml(album.year)}</strong>
      </div>
      <h3>${escapeHtml(album.title)}</h3>
      <p>${album.tracks.length ? `${album.tracks.length} son${album.tracks.length > 1 ? "s" : ""}` : "Archives"}</p>
    </a>
  `).join("");
}

function renderTracks() {
  els.trackList.innerHTML = state.tracks.slice(0, 8).map(renderTrackRow).join("") || renderEmptyState("Aucun son disponible.");
}

function renderSearchResults(query) {
  if (!query) {
    els.searchResults.innerHTML = "";
    return;
  }

  const normalizedQuery = query.toLowerCase();
  const results = state.tracks.filter((track) => {
    const searchable = `${track.title} ${track.albumTitle} ${track.albumYear}`.toLowerCase();
    return searchable.includes(normalizedQuery);
  });

  els.searchResults.innerHTML = results.map(renderTrackRow).join("") || renderEmptyState("Aucun résultat trouvé.");
}

function renderTrackRow(track) {
  return `
    <a class="track-row" href="?album=${encodeURIComponent(track.albumId)}">
      <span class="track-thumb" style="${albumPalette(track.albumYear)}"></span>
      <span class="track-title">
        <h3>${escapeHtml(track.title)}</h3>
        <p>${escapeHtml(track.albumTitle)}</p>
      </span>
      <button class="play-mini" data-play-track="${escapeHtml(track.id)}" type="button" aria-label="Écouter ${escapeHtml(track.title)}">${iconMarkup("play")}</button>
    </a>
  `;
}

function showAlbum(albumId, updateHistory) {
  const album = state.albums.find((item) => item.id === albumId);
  if (!album) return;

  els.albumView.innerHTML = `
    <header class="dynamic-album-header">
      <button class="back-button" data-show-home type="button">← Retour aux albums</button>
      <div class="dynamic-album-heading">
        <span class="dynamic-album-cover" style="${albumPalette(album.year)}">${escapeHtml(album.year)}</span>
        <div>
          <p class="page-kicker">Album · ${album.tracks.length} titre${album.tracks.length > 1 ? "s" : ""}</p>
          <h1>${escapeHtml(album.title)}</h1>
          <p>${escapeHtml(album.description || "Archives musicales d’Ibrahima Diagne.")}</p>
        </div>
      </div>
    </header>
    <div class="dynamic-track-list">
      ${album.tracks.map((track, index) => renderAlbumTrack(track, album, index)).join("")}
    </div>
  `;
  els.homeView.hidden = true;
  els.albumView.hidden = false;
  document.title = `${album.title} | Ibrahima Diagne`;
  window.scrollTo({ top: 0, behavior: "smooth" });

  if (updateHistory) {
    history.pushState({ albumId }, "", `?album=${encodeURIComponent(albumId)}`);
  }
}

function renderAlbumTrack(track, album, index) {
  const lyrics = Array.isArray(track.lyrics) ? track.lyrics.filter(Boolean) : [];
  const hasLyrics = lyrics.length && !lyrics.every((line) => /en cours/i.test(line));
  const lyricsId = `lyrics-${album.id}-${index}`;

  return `
    <article class="dynamic-track-row">
      <span class="track-number">${String(index + 1).padStart(2, "0")}</span>
      <span class="track-title">
        <h3>${escapeHtml(track.title)}</h3>
        <p>${escapeHtml(album.title)}</p>
      </span>
      ${hasLyrics ? `<button class="text-action" data-toggle-lyrics="${lyricsId}" type="button">Paroles</button>` : ""}
      <button class="play-mini" data-play-track="${escapeHtml(track.id)}" type="button" aria-label="Écouter ${escapeHtml(track.title)}">${iconMarkup("play")}</button>
      ${hasLyrics ? `<div id="${lyricsId}" class="inline-lyrics" hidden>${lyrics.map((line) => `<p>${escapeHtml(line)}</p>`).join("")}</div>` : ""}
    </article>
  `;
}

function showHome(updateHistory) {
  els.albumView.hidden = true;
  els.homeView.hidden = false;
  document.title = "Ibrahima Diagne Werekane Serigne Bethio Thioune | Archives";
  window.scrollTo({ top: 0, behavior: "smooth" });
  if (updateHistory) history.pushState({}, "", window.location.pathname);
}

function openViewFromUrl(updateHistory) {
  const albumId = new URLSearchParams(window.location.search).get("album");
  if (albumId) showAlbum(albumId, updateHistory);
  else showHome(updateHistory);
}

function playTrack(trackId) {
  const track = state.tracks.find((item) => item.id === trackId);
  if (!track) return;

  const src = `${state.s3BaseUrl}/${track.audio}`;
  state.currentTrackId = track.id;
  els.playerTitle.textContent = track.title;
  els.playerMeta.textContent = track.albumTitle;
  els.playerCover.setAttribute("style", albumPalette(track.albumYear));
  updatePlayerLyrics(track);

  if (els.audio.src !== src) {
    els.audio.src = src;
  }
  els.audio.loop = state.playbackMode === "repeat-one";

  els.audio.play().catch(() => {
    els.playerMeta.textContent = "Lecture indisponible pour le moment";
  });
}

function playAdjacentTrack(direction) {
  const current = state.tracks.find((track) => track.id === state.currentTrackId);
  if (!current) {
    const firstTrack = state.tracks[0];
    if (firstTrack) playTrack(firstTrack.id);
    return;
  }

  const albumTracks = state.tracks.filter((track) => track.albumId === current.albumId);
  const currentIndex = albumTracks.findIndex((track) => track.id === current.id);
  if (currentIndex < 0 || !albumTracks.length) return;

  const nextIndex = (currentIndex + direction + albumTracks.length) % albumTracks.length;
  const nextTrack = albumTracks[nextIndex];
  playTrack(nextTrack.id);
}

function updatePlayerLyrics(track) {
  const lyrics = Array.isArray(track.lyrics)
    ? track.lyrics.map((line) => String(line).trim()).filter(Boolean)
    : [];
  const hasLyrics = lyrics.length > 0 && !lyrics.every((line) => /en cours de transcription/i.test(line));

  if (!hasLyrics) {
    els.playerLyrics.hidden = true;
    els.playerLyricsToggle.hidden = true;
    setLyricsButtonState(false);
    els.playerLyricsTitle.textContent = "";
    els.playerLyricsContent.innerHTML = "";
    return;
  }

  els.playerLyricsTitle.textContent = track.title;
  els.playerLyricsContent.innerHTML = lyrics
    .map((line) => `<p>${escapeHtml(line)}</p>`)
    .join("");
  els.playerLyricsToggle.hidden = false;
  els.playerLyrics.hidden = false;
  setLyricsButtonState(true);
  els.playerLyricsContent.scrollTop = 0;
}

function setLyricsButtonState(active) {
  els.playerLyricsToggle.classList.toggle("is-active", active);
  els.playerLyricsToggle.setAttribute("aria-pressed", String(active));
}

function iconMarkup(name) {
  if (name === "pause") {
    return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14M16 5v14"/></svg>';
  }
  return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m7 4 13 8-13 8V4Z"/></svg>';
}

function renderError() {
  const message = renderEmptyState("Le catalogue musical est momentanément indisponible.");
  els.featuredRail.innerHTML = message;
  els.albumRail.innerHTML = message;
  els.trackList.innerHTML = message;
}

function renderEmptyState(message) {
  return `<p class="empty-state">${escapeHtml(message)}</p>`;
}

function albumPalette(year) {
  const palettes = [
    ["#c89b2c", "#171817"],
    ["#202322", "#f4f1e8"],
    ["#174d5b", "#f4f1e8"],
    ["#8e1732", "#f4f1e8"],
    ["#4d5364", "#f4f1e8"],
    ["#b3263f", "#f4f1e8"]
  ];
  const [a, b] = palettes[Number(year) % palettes.length];
  return `--a:${a};--b:${b};`;
}

function escapeHtml(value) {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

init();
