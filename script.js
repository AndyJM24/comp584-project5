const form = document.getElementById("search-form");
const searchInput = document.getElementById("search-input");
const searchButton = document.getElementById("search-button");
const statusText = document.getElementById("status");
const results = document.getElementById("results");
const template = document.getElementById("card-template");
// GraphQL requests only the information needed for each anime
const query = `
  query ($search: String) {
    Page(page: 1, perPage: 10) {
      media(search: $search, type: ANIME, isAdult: false) {
        title {
          english
          romaji
        }
        coverImage {
          large
        }
        averageScore
        episodes
        siteUrl
      }
    }
  }
`;
// Sends the search to AniList and waits for the API response
async function searchAnime(name) {
  searchButton.disabled = true;
  statusText.textContent = "Searching...";
  results.replaceChildren();
  try {
    const response = await fetch("https://graphql.anilist.co", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify({
        query: query,
        variables: { search: name }
      })
    });
    if (!response.ok) {
      throw new Error("API request failed");
    }
    const data = await response.json();
    if (data.errors) {
      throw new Error("AniList returned an error");
    }
    const animeList = data.data.Page.media;
    displayAnime(animeList);
    statusText.textContent = animeList.length
      ? "Showing " + animeList.length + " results for " + name
      : "No results found for " + name;
    animateCards();
  } catch (error) {
    statusText.textContent = "Couldn't load anime. Try again in a moment.";
    console.error(error);
  } finally {
    searchButton.disabled = false;
  }
}
// Creates a card for each anime returned by the API even if its not the main show 
function displayAnime(animeList) {
  for (const entry of animeList) {
    const card = template.content.cloneNode(true);
    const title = entry.title.english || entry.title.romaji || "Unknown title";
    const cover = card.querySelector(".cover");

    card.querySelector(".title").textContent = title;

    if (entry.coverImage?.large) {
      cover.src = entry.coverImage.large;
      cover.alt = title + " cover";
    } else {
      cover.remove();
    }

    card.querySelector(".score").textContent =
      "Score: " + (entry.averageScore == null ? "N/A" : entry.averageScore + "/100");

    card.querySelector(".episodes").textContent =
      "Episodes: " + (entry.episodes ?? "N/A");

    card.querySelector(".anime-link").href = entry.siteUrl;

    results.appendChild(card);
  }
}
// Stagger delays each card so they slide up and fade in one after another, makes it look better
function animateCards() {
  if (!window.anime || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    return;
  }
  window.anime.animate(".anime-card", {
    y: { from: 25, to: 0 },
    opacity: { from: 0, to: 1 },
    duration: 500,
    delay: window.anime.stagger(90),
    ease: "outQuad"
  });
}

form.addEventListener("submit", function(event) {
  event.preventDefault();

  const name = searchInput.value.trim();

  if (name) {
    searchAnime(name);
  }
});

// Loads Gundam results when the page first opens (Quick note do not think the search accomodates for exclusive japanese titles)
searchAnime(searchInput.value);