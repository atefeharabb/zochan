/**
 * Applies the text and image changes that the manager saved in /admin/.
 *
 * The public site is plain static HTML, so the panel cannot rewrite the files.
 * It stores the changes in SQLite instead, and this script swaps them in.
 * Without the PHP backend (GitHub Pages, `next dev`) the request fails and the
 * built-in text stays as it is.
 */
(function () {
  "use strict";

  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, TEMPLATE: 1 };

  function normalise(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function pageKey(pathname) {
    var segments = pathname.replace(/\/+$/, "").split("/").filter(Boolean);
    if (segments.length && segments[segments.length - 1] === "index.html") segments.pop();
    if (!segments.length) return null;
    var locale = segments[0];
    if (locale !== "fa" && locale !== "en" && locale !== "tr") return null;
    var rest = segments.slice(1).join("/");
    return rest ? locale + "/" + rest + "/index.html" : locale + "/index.html";
  }

  function applyTexts(items) {
    var map = {};
    var count = 0;
    for (var i = 0; i < items.length; i++) {
      if (items[i].kind !== "text") continue;
      map[normalise(items[i].original)] = items[i];
      count++;
    }
    if (!count) return;

    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    var nodes = [];
    while (walker.nextNode()) nodes.push(walker.currentNode);

    for (var n = 0; n < nodes.length; n++) {
      var node = nodes[n];
      var parent = node.parentElement;
      if (!parent || SKIP[parent.tagName] || parent.closest("[data-cms-skip]")) continue;
      var current = normalise(node.nodeValue);
      if (!current) continue;
      var override = map[current];
      if (!override) continue;
      if (override.hidden === 1 || !normalise(override.value)) {
        // Hidden, or the manager emptied the box: remove the sentence.
        node.nodeValue = "";
      } else if (normalise(override.value) !== current) {
        node.nodeValue = override.value;
      }
    }
  }

  /**
   * The browser may pick a different size of the same photo (…-960.webp
   * instead of …-1600.webp), so photos are matched by their folder and name.
   */
  function imageKey(src) {
    var path = String(src || "").split("?")[0].split("#")[0];
    try {
      path = new URL(path, window.location.href).pathname;
    } catch (error) {
      /* keep the raw value */
    }
    return path.replace(/-\d+(\.(jpe?g|png|webp|gif|avif))$/i, "$1");
  }

  function applyImages(items) {
    var map = {};
    var count = 0;
    for (var i = 0; i < items.length; i++) {
      if (items[i].kind !== "image") continue;
      map[imageKey(items[i].original)] = items[i];
      count++;
    }
    if (!count) return;

    var images = document.querySelectorAll("img");
    for (var j = 0; j < images.length; j++) {
      var img = images[j];
      var override = map[imageKey(img.getAttribute("src"))] || map[imageKey(img.currentSrc)];
      if (!override) continue;
      var src = img.getAttribute("src") || "";
      if (override.hidden === 1) {
        img.style.display = "none";
      } else if (override.value && override.value !== src) {
        img.removeAttribute("srcset");
        img.setAttribute("src", override.value);
      }
    }
  }

  // Inline styles: the built stylesheet only holds the classes the site uses.
  function applyBlocks(blocks) {
    if (!blocks.length) return;
    var main = document.getElementById("main");
    if (!main || main.querySelector("[data-cms-blocks]")) return;

    var wrapper = document.createElement("section");
    wrapper.setAttribute("data-cms-blocks", "");
    wrapper.style.maxWidth = "1100px";
    wrapper.style.margin = "0 auto";
    wrapper.style.padding = "40px 20px";

    for (var i = 0; i < blocks.length; i++) {
      var block = blocks[i] || {};
      if (block.type === "image") {
        if (!block.src) continue;
        var figure = document.createElement("figure");
        figure.style.margin = "0 0 18px";
        if (block.id) figure.setAttribute("data-zc-block", block.id);
        var picture = document.createElement("img");
        picture.src = block.src;
        picture.alt = "";
        picture.loading = "lazy";
        picture.style.display = "block";
        picture.style.width = "100%";
        picture.style.height = "auto";
        picture.style.borderRadius = "16px";
        figure.appendChild(picture);
        wrapper.appendChild(figure);
        continue;
      }

      var card = document.createElement("div");
      if (block.id) card.setAttribute("data-zc-block", block.id);
      card.style.margin = "0 0 18px";
      card.style.padding = "24px";
      card.style.border = "1px solid #e2e8f0";
      card.style.borderRadius = "16px";
      card.style.background = "#ffffff";
      card.style.color = "#334155";
      card.style.lineHeight = "1.9";

      var lines = String(block.text || "").split(/\r?\n/);
      for (var l = 0; l < lines.length; l++) {
        if (!lines[l].trim()) continue;
        var paragraph = document.createElement("p");
        paragraph.style.margin = "0 0 12px";
        paragraph.textContent = lines[l];
        card.appendChild(paragraph);
      }
      wrapper.appendChild(card);
    }

    if (wrapper.childNodes.length) main.appendChild(wrapper);
  }

  function run() {
    var page = pageKey(window.location.pathname);
    if (!page) return;

    var xhr = new XMLHttpRequest();
    xhr.open("GET", "/api.php?action=content&page=" + encodeURIComponent(page), true);
    xhr.setRequestHeader("Accept", "application/json");
    xhr.onload = function () {
      if (xhr.status !== 200) return;
      var data;
      try {
        data = JSON.parse(xhr.responseText);
      } catch (error) {
        return;
      }
      if (!data || !data.ok) return;
      var items = data.items || [];
      applyTexts(items);
      applyImages(items);
      applyBlocks(data.blocks || []);
    };
    xhr.send();
  }

  function start() {
    run();
    // React may repaint the page after hydration, so apply the changes again.
    window.setTimeout(run, 1500);
    window.setTimeout(run, 3500);
    window.setTimeout(run, 7000);
  }

  // Wait for the page to finish loading, so React hydration is done first.
  if (document.readyState === "complete") {
    start();
  } else {
    window.addEventListener("load", start);
  }
})();
