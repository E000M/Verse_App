const verseDisplay = document.getElementById("verse-display");
const langToggle = document.getElementById("lang-toggle");

let lastSurah = null;
let lastAyah = null;
let currentLang = "en";

const translations = {
  en: {
    appTitle: "Random Quran Verses",
    appSubtitle: "Let the words of Allah (SWT) – الله سبحانه وتعالى inspire you daily.",
    getVerse: "Get Random Verse",
    showFullSurah: "Show full Surah",
    backToVerse: "Back to random verse",
    switchTo: "Kalo në Shqip"
  },
  sq: {
    appTitle: "Ajete nga Kurani",
    appSubtitle: "Le të të frymëzojnë çdo ditë fjalët e Allahut (Xh.Sh) – الله سبحانه وتعالى.",
    getVerse: "Shfaq një Ajet çfardo",
    showFullSurah: "Shfaq të gjithë Suren",
    backToVerse: "Kthehu tek Ajeti",
    switchTo: "Kalo në Anglisht"
  }
};


function applyUITranslations() {
  const dict = translations[currentLang] || translations.en;
  document.querySelector("header h1").textContent = dict.appTitle;
  document.querySelector("header p").textContent = dict.appSubtitle;
  document.querySelector("main > button").textContent = dict.getVerse;
  if (langToggle) langToggle.textContent = dict.switchTo;

  const showBtn = document.getElementById("show-full-surah");
  if (showBtn) showBtn.textContent = dict.showFullSurah;
  const backBtn = document.getElementById("back-to-verse");
  if (backBtn) backBtn.textContent = dict.backToVerse;
}


langToggle.addEventListener("click", () => {
  currentLang = currentLang === "en" ? "sq" : "en";
  applyUITranslations();
  getRandomVerse();
});


function extractTextFromEdition(ed) {
  if (!ed) return "";
  if (typeof ed.text === "string" && ed.text.trim()) return ed.text;
  if (ed.ayahs?.length) return ed.ayahs[0].text || "";
  return "";
}


async function getRandomVerse() {
  try {
    verseDisplay.style.opacity = 0;
    verseDisplay.innerHTML = "Loading...";
    const randomSurah = Math.floor(Math.random() * 114) + 1;

    const metaRes = await fetch(`https://api.alquran.cloud/v1/surah/${randomSurah}`);
    const metaJson = await metaRes.json();
    if (!metaJson || metaJson.code !== 200) throw new Error("Metadata fetch failed.");
    const surahMeta = metaJson.data;
    const ayahCount = surahMeta.numberOfAyahs;
    const randomAyah = Math.floor(Math.random() * ayahCount) + 1;

    lastSurah = { number: randomSurah, englishName: surahMeta.englishName, arabicName: surahMeta.name };
    lastAyah = randomAyah;

    const editionId = currentLang === "en" ? "en.sahih" : "sq.mehdiu";
    const ayahRes = await fetch(
      `https://api.alquran.cloud/v1/ayah/${randomSurah}:${randomAyah}/editions/quran-uthmani,${editionId}`
    );
    const ayahJson = await ayahRes.json();
    if (!ayahJson || ayahJson.code !== 200) throw new Error("Ayah fetch failed.");
    const editions = Array.isArray(ayahJson.data) ? ayahJson.data : [ayahJson.data];

    let arabicText = "";
    let translationText = "";
    for (const ed of editions) {
      const id = ed.edition?.identifier?.toLowerCase() || "";
      const text = extractTextFromEdition(ed);
      if (id.includes("quran-uthmani")) arabicText = text;
      else translationText = text;
    }

    setTimeout(() => {
      verseDisplay.innerHTML = `
        <h2>Surah ${lastSurah.englishName} (${lastSurah.arabicName}) — Ayah ${lastAyah}</h2>

        <div style="direction: rtl; font-size: 1.6rem; line-height: 1.8; margin: 10px 0; font-family: 'Scheherazade', serif;">
          ${arabicText}
        </div>

        <div style="margin-top: 10px; font-size: 1.1rem;">
          <em>${translationText}</em>
        </div>

        <div style="margin-top: 14px;">
          <button id="show-full-surah">${translations[currentLang].showFullSurah}</button>
        </div>
      `;
      verseDisplay.style.opacity = 1;

      document.getElementById("show-full-surah")?.addEventListener("click", () => showFullSurah(lastSurah.number));
    }, 250);

  } catch (err) {
    verseDisplay.style.opacity = 1;
    verseDisplay.innerHTML = `<p style="color:red;"> Error: ${err.message}</p>`;
    console.error(err);
  }
}


async function showFullSurah(surahNumber) {
  try {
    verseDisplay.style.opacity = 0;
    verseDisplay.innerHTML = "Loading full Surah...";

    const editionId = currentLang === "en" ? "en.sahih" : "sq.mehdiu";
    const res = await fetch(
      `https://api.alquran.cloud/v1/surah/${surahNumber}/editions/quran-uthmani,${editionId}`
    );
    const json = await res.json();
    if (!json || json.code !== 200) throw new Error("Full Surah fetch failed.");

    const editions = Array.isArray(json.data) ? json.data : [json.data];
    const arabicEdition = editions.find(e => e.edition.identifier.includes("quran-uthmani"));
    const transEdition = editions.find(e => e.edition.identifier.includes(editionId));

    let html = `<h2>Surah ${transEdition.englishName || arabicEdition.englishName} (${arabicEdition.name}) — Full Surah</h2>`;
    html += `<div style="direction:rtl; font-size:1.25rem; line-height:1.6; margin:10px 0; font-family: 'Scheherazade', serif;">`;
    arabicEdition.ayahs.forEach(a => html += `<p>${a.numberInSurah}. ${a.text}</p>`);
    html += `</div><hr style="opacity:0.2;" /><div style="margin-top:8px;">`;
    transEdition.ayahs.forEach(a => html += `<p><strong>Ayah ${a.numberInSurah}:</strong> ${a.text}</p>`);
    html += `</div><div style="margin-top:12px;"><button id="back-to-verse">${translations[currentLang].backToVerse}</button></div>`;

    verseDisplay.innerHTML = html;
    document.getElementById("back-to-verse")?.addEventListener("click", getRandomVerse);
    verseDisplay.style.opacity = 1;

  } catch (err) {
    verseDisplay.style.opacity = 1;
    verseDisplay.innerHTML = `<p style="color:red;"> Error loading full Surah: ${err.message}</p>`;
    console.error(err);
  }
}


applyUITranslations();
window.onload = getRandomVerse;
