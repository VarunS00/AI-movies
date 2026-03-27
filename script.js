// ⭐ Your TMDB API key ⭐
const API_KEY = "f2ea07b6b755b57fbfcc6efcd37d6408";
const IMG = "https://image.tmdb.org/t/p/w500";

// Starter movies
const starterTitles = [
    "Spider-Man: Into the Spider-Verse",
    "Inception",
    "La La Land",
    "Paddington 2",
    "Get Out",
    "Interstellar",
    "Knives Out",
    "Inside Out",
    "Mad Max: Fury Road",
    "Coco"
];

let starterMovies = [];
let favorites = JSON.parse(localStorage.getItem("favorites") || "[]");

// Fetch movie data from TMDB
async function fetchMovie(title) {
    const url = `https://api.themoviedb.org/3/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(title)}`;
    const res = await fetch(url);
    const data = await res.json();
    if (!data.results.length) return null;

    const m = data.results[0];
    return {
        id: m.id,
        title: m.title,
        poster: m.poster_path ? IMG + m.poster_path : "https://via.placeholder.com/300x450?text=No+Image"
    };
}

// Load starter movies
async function loadStarter() {
    const list = document.getElementById("movie-list");

    for (let title of starterTitles) {
        const m = await fetchMovie(title);
        starterMovies.push(m);

        list.innerHTML += `
            <label class="card">
                <img src="${m.poster}">
                <input type="checkbox" value="${m.id}">
                <strong>${m.title}</strong>
            </label>
        `;
    }
}

loadStarter();

// Fetch recommendations from TMDB
async function fetchRecs(id) {
    const url = `https://api.themoviedb.org/3/movie/${id}/recommendations?api_key=${API_KEY}`;
    const res = await fetch(url);
    const data = await res.json();

    return data.results.slice(0, 10).map(m => ({
        id: m.id,
        title: m.title,
        poster: m.poster_path ? IMG + m.poster_path : "https://via.placeholder.com/300x450?text=No+Image"
    }));
}

// ⭐ FAVORITE / UNFAVORITE TOGGLE ⭐
function toggleFavorite(movie) {
    const exists = favorites.find(f => f.id === movie.id);

    if (exists) {
        favorites = favorites.filter(f => f.id !== movie.id);
    } else {
        favorites.push(movie);
    }

    localStorage.setItem("favorites", JSON.stringify(favorites));
    renderFavorites();
    updateFavoriteButtons();
}

// Render favorites
function renderFavorites() {
    const favDiv = document.getElementById("favorites");
    favDiv.innerHTML = "";

    favorites.forEach(m => {
        favDiv.innerHTML += `
            <div class="card">
                <img src="${m.poster}">
                <strong>${m.title}</strong>
                <button class="small-btn" onclick='toggleFavorite(${JSON.stringify(m)})'>💔 Unfavorite</button>
            </div>
        `;
    });
}

renderFavorites();

// Update all favorite buttons
function updateFavoriteButtons() {
    const buttons = document.querySelectorAll(".favorite-btn");

    buttons.forEach(btn => {
        const id = parseInt(btn.getAttribute("data-id"));
        const isFav = favorites.some(f => f.id === id);

        btn.textContent = isFav ? "💔 Unfavorite" : "❤️ Favorite";
    });
}

// Main recommendation button
document.getElementById("recommend-btn").onclick = async () => {
    const checked = [...document.querySelectorAll("input[type=checkbox]:checked")];
    const likedIds = checked.map(c => parseInt(c.value));

    const results = document.getElementById("results");
    results.innerHTML = "<p>Loading...</p>";

    let recMap = new Map();

    // Add favorites to influence recommendations
    const allIds = [...likedIds, ...favorites.map(f => f.id)];

    for (let id of allIds) {
        const recs = await fetchRecs(id);
        recs.forEach(r => recMap.set(r.id, r));
    }

    results.innerHTML = "";

    [...recMap.values()].slice(0, 20).forEach(m => {
        results.innerHTML += `
            <div class="card">
                <img src="${m.poster}">
                <strong>${m.title}</strong>
                <button class="small-btn favorite-btn" data-id="${m.id}" onclick='toggleFavorite(${JSON.stringify(m)})'>❤️ Favorite</button>
                <button class="small-btn" onclick="moreLikeThis(${m.id})">More Like This</button>
            </div>
        `;
    });

    updateFavoriteButtons();
};

// More Like This button
async function moreLikeThis(id) {
    const results = document.getElementById("results");
    results.innerHTML = "<p>Loading...</p>";

    const recs = await fetchRecs(id);

    results.innerHTML = "";
    recs.forEach(m => {
        results.innerHTML += `
            <div class="card">
                <img src="${m.poster}">
                <strong>${m.title}</strong>
                <button class="small-btn favorite-btn" data-id="${m.id}" onclick='toggleFavorite(${JSON.stringify(m)})'>❤️ Favorite</button>
                <button class="small-btn" onclick="moreLikeThis(${m.id})">More Like This</button>
            </div>
        `;
    });

    updateFavoriteButtons();
}

// ⭐ LIVE SEARCH ⭐
async function searchTMDB(query) {
    if (!query.trim()) return [];

    const url = `https://api.themoviedb.org/3/search/movie?api_key=${API_KEY}&query=${encodeURIComponent(query)}`;
    const res = await fetch(url);
    const data = await res.json();

    return data.results.slice(0, 12).map(m => ({
        id: m.id,
        title: m.title,
        poster: m.poster_path ? IMG + m.poster_path : "https://via.placeholder.com/300x450?text=No+Image"
    }));
}

async function renderSearchResults(query) {
    const container = document.getElementById("search-results");
    container.innerHTML = "";

    const results = await searchTMDB(query);

    results.forEach(m => {
        container.innerHTML += `
            <div class="search-card" onclick="addSearchMovie(${m.id}, '${m.title.replace(/'/g, "\\'")}', '${m.poster}')">
                <img src="${m.poster}">
                <strong>${m.title}</strong>
            </div>
        `;
    });
}

function addSearchMovie(id, title, poster) {
    const results = document.getElementById("results");

    results.innerHTML += `
        <div class="card">
            <img src="${poster}">
            <strong>${title}</strong>
            <button class="small-btn favorite-btn" data-id="${id}" onclick='toggleFavorite(${JSON.stringify({id, title, poster})})'>❤️ Favorite</button>
            <button class="small-btn" onclick="moreLikeThis(${id})">More Like This</button>
        </div>
    `;

    updateFavoriteButtons();
}

document.getElementById("search-input").addEventListener("input", (e) => {
    renderSearchResults(e.target.value);
});
