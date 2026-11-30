const search = document.querySelector(".doc-search");
const query = search.elements.q;
const status = document.querySelector("#search-status");
const articles = [...document.querySelectorAll(".manual-articles article")];
const navigation = [...document.querySelectorAll(".manual-nav a")];

function filterDocuments() {
  const keywords = query.value.trim().toLocaleLowerCase().split(/\s+/u).filter(Boolean);
  const visible = new Set();

  for (const article of articles) {
    const text = (article.textContent + " " + article.dataset.keywords).toLocaleLowerCase();
    article.hidden = !keywords.every((keyword) => text.includes(keyword));
    if (!article.hidden) visible.add(article.id);
  }

  for (const link of navigation) {
    link.hidden = !visible.has(link.hash.slice(1));
  }

  if (!keywords.length) {
    status.textContent = "";
  } else if (visible.size > 0) {
    status.textContent = `找到 ${visible.size} 篇文档`;
  } else {
    status.textContent = "未找到相关文档。试试更短的关键词。";
  }
}

query.value = new URLSearchParams(location.search).get("q") || "";
filterDocuments();
query.addEventListener("input", filterDocuments);
search.addEventListener("submit", (event) => {
  event.preventDefault();
  filterDocuments();
});
