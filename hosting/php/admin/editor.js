/**
 * Visual editor for the Zouchan admin panel.
 *
 * editor.php loads the real site in a frame and adds this script to it. The
 * manager moves the mouse over a text or a picture, presses the small button,
 * and saves. save.php stores the change in SQLite and cms.js shows it on the
 * public site.
 */
(function () {
  "use strict";

  var cfg = window.ZC_EDITOR;
  if (!cfg || window.__zcEditorOn || !cfg.canWrite) return;
  window.__zcEditorOn = true;

  var SKIP = { SCRIPT: 1, STYLE: 1, NOSCRIPT: 1, TEXTAREA: 1, TEMPLATE: 1, OPTION: 1, SELECT: 1 };

  var state = {
    target: null,
    textMap: {},
    imageMap: {},
    overrides: {},
    blocks: {}
  };

  /* ------------------------------------------------------------------ utils */

  function norm(value) {
    return String(value || "").replace(/\s+/g, " ").trim();
  }

  function pageKey(src) {
    var path = String(src || "").split("?")[0].split("#")[0];
    try {
      path = new URL(path, window.location.href).pathname;
    } catch (error) {
      /* keep the raw value */
    }
    return path;
  }

  function imageKey(src) {
    return pageKey(src).replace(/-\d+(\.(jpe?g|png|webp|gif|avif))$/i, "$1");
  }

  function editable(node) {
    if (!node || node.nodeType !== 3) return false;
    var parent = node.parentElement;
    if (!parent || SKIP[parent.tagName]) return false;
    if (parent.closest("[data-cms-skip]")) return false;
    var text = norm(node.nodeValue);
    if (!text) return false;
    return /[\p{L}\p{N}]/u.test(text);
  }

  function allTextNodes() {
    var nodes = [];
    var walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT, null);
    while (walker.nextNode()) nodes.push(walker.currentNode);
    return nodes;
  }

  function textNodeAt(x, y) {
    var node = null;
    if (document.caretPositionFromPoint) {
      var pos = document.caretPositionFromPoint(x, y);
      node = pos && pos.offsetNode;
    } else if (document.caretRangeFromPoint) {
      var range = document.caretRangeFromPoint(x, y);
      node = range && range.startContainer;
    }
    return node && node.nodeType === 3 ? node : null;
  }

  function firstText(el) {
    if (!el) return null;
    var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, null);
    while (walker.nextNode()) {
      if (editable(walker.currentNode)) return walker.currentNode;
    }
    return null;
  }

  function setTextEverywhere(from, to) {
    var target = norm(from);
    allTextNodes().forEach(function (node) {
      if (norm(node.nodeValue) === target && editable(node)) node.nodeValue = to;
    });
  }

  function setImageEverywhere(from, to) {
    var key = imageKey(from);
    var images = document.querySelectorAll("img");
    for (var i = 0; i < images.length; i++) {
      var img = images[i];
      if (imageKey(img.getAttribute("src")) !== key) continue;
      img.removeAttribute("srcset");
      img.setAttribute("src", to);
      img.style.display = "";
    }
  }

  /* -------------------------------------------------------------------- ui */

  var host = document.createElement("div");
  host.style.cssText = "all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none;direction:rtl";
  document.documentElement.appendChild(host);

  var root = host.attachShadow({ mode: "open" });
  root.innerHTML = [
    "<style>",
    "*{box-sizing:border-box;font-family:Vazirmatn,Tahoma,'Segoe UI',sans-serif}",
    "#outline{position:fixed;border:2px solid #b06a2c;border-radius:6px;pointer-events:none;display:none;box-shadow:0 0 0 3px rgba(176,106,44,.18)}",
    "#pill{position:fixed;pointer-events:auto;display:none;border:0;border-radius:999px;padding:6px 12px;background:#b06a2c;color:#fff;font-size:12.5px;line-height:1.6;cursor:pointer;box-shadow:0 6px 16px rgba(13,31,51,.28);white-space:nowrap}",
    "#pill:hover{background:#95571f}",
    "#tools{position:fixed;bottom:14px;inset-inline-start:14px;display:flex;gap:8px;pointer-events:auto}",
    "#tools button{border:0;border-radius:999px;padding:9px 14px;background:#0d1f33;color:#fff;font-size:12.5px;cursor:pointer;box-shadow:0 6px 16px rgba(13,31,51,.28)}",
    "#tools button.alt{background:#fff;color:#0d1f33;border:1px solid #cfd8e3}",
    "#backdrop{position:fixed;inset:0;background:rgba(13,31,51,.42);pointer-events:auto;display:none;overflow:auto;padding:18px 12px}",
    "#panel{max-width:560px;max-height:calc(100dvh - 24px);overflow:auto;margin:12px auto;background:#fff;border-radius:16px;padding:20px;color:#16212e;box-shadow:0 24px 60px rgba(13,31,51,.35);font-size:14px;line-height:1.9}",
    "#panel h3{margin:0 0 4px;font-size:16px}",
    "#panel p.hint{margin:0 0 14px;font-size:12.5px;color:#6b7a8c}",
    "#panel label.title{display:block;font-size:12.5px;color:#6b7a8c;margin:12px 0 6px}",
    "#panel textarea,#panel input[type=file]{width:100%;padding:10px 12px;border:1px solid #cfd8e3;border-radius:10px;font:inherit;font-size:13px;background:#fff}",
    "#panel textarea{min-height:96px;resize:vertical}",
    "#panel .ref{background:#f4f6f9;border:1px solid #e3e8ee;border-radius:10px;padding:8px 12px;font-size:12.5px;color:#51607a;max-height:90px;overflow:auto;white-space:pre-wrap;word-break:break-word;direction:ltr;text-align:left}",
    "#panel .preview{display:block;max-height:170px;max-width:100%;border-radius:10px;border:1px solid #e3e8ee;margin-bottom:8px;object-fit:contain;background:#fff}",
    "#panel .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}",
    "#panel button{border:0;border-radius:10px;padding:9px 16px;font:inherit;font-size:13px;cursor:pointer;background:#0d1f33;color:#fff}",
    "#panel button.ghost{background:#fff;color:#0d1f33;border:1px solid #cfd8e3}",
    "#panel button.danger{background:#a12c2c}",
    "#panel button[disabled]{opacity:.55;cursor:default}",
    "#panel .check{display:flex;gap:8px;align-items:flex-start;margin-top:14px;font-size:13px;color:#334155}",
    "#panel .check input{margin-top:5px}",
    "#panel ul{list-style:none;margin:0;padding:0;max-height:52vh;overflow:auto}",
    "#panel li{display:flex;gap:10px;align-items:flex-start;justify-content:space-between;border-bottom:1px solid #eef1f5;padding:10px 0;font-size:13px}",
    "#panel li small{display:block;color:#6b7a8c;font-size:11.5px;direction:ltr;text-align:left;word-break:break-all}",
    "#panel li button{padding:6px 12px;font-size:12px;background:#fff;color:#0d1f33;border:1px solid #cfd8e3;white-space:nowrap}",
    "#toast{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);max-width:calc(100vw - 24px);text-align:center;background:#0d1f33;color:#fff;border-radius:999px;padding:9px 18px;font-size:13px;pointer-events:none;display:none;box-shadow:0 10px 26px rgba(13,31,51,.35)}",
    "#toast.err{background:#a12c2c}",
    "@media (max-width:600px){",
    "  #backdrop{padding:8px 6px}",
    "  #panel{margin:6px auto;padding:15px 14px;border-radius:14px;font-size:13.5px;line-height:1.8}",
    "  #panel h3{font-size:15px}",
    "  #panel .row{gap:6px}",
    "  #panel .row button{flex:1 1 auto;min-width:0;padding:9px 12px}",
    "  #tools{inset-inline:10px;bottom:10px;gap:6px}",
    "  #tools button{flex:1;padding:8px 10px;font-size:12px}",
    "  #pill{font-size:12px;padding:6px 10px}",
    "}",
    "</style>",
    '<div id="outline"></div>',
    '<button id="pill" type="button"></button>',
    '<div id="tools"><button id="add-btn" type="button">+ افزودن بخش</button>' +
      '<button id="list-btn" class="alt" type="button">تغییرهای این صفحه</button></div>',
    '<div id="backdrop"><div id="panel"></div></div>',
    '<div id="toast" role="status"></div>'
  ].join("");

  var outline = root.getElementById("outline");
  var pill = root.getElementById("pill");
  var backdrop = root.getElementById("backdrop");
  var panel = root.getElementById("panel");
  var toast = root.getElementById("toast");

  var toastTimer = 0;

  function notify(message, isError) {
    toast.textContent = message;
    toast.className = isError ? "err" : "";
    toast.style.display = "block";
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toast.style.display = "none";
    }, 2800);
  }

  /* ------------------------------------------------------------------ save */

  function post(fields) {
    return fetch(cfg.saveUrl, {
      method: "POST",
      body: fields,
      credentials: "same-origin"
    }).then(function (response) {
      return response.json().catch(function () {
        return { ok: false, error: "پاسخ سرور خوانده نشد. دوباره امتحان کنید." };
      });
    }).catch(function () {
      return { ok: false, error: "ارتباط با سرور برقرار نشد." };
    });
  }

  function form(action) {
    var data = new FormData();
    data.append("csrf", cfg.csrf);
    data.append("action", action);
    data.append("page", cfg.page);
    return data;
  }

  /* --------------------------------------------------------- load + apply */

  function applyItems(items) {
    var nodes = allTextNodes();
    items.forEach(function (item) {
      if (!item || (item.kind !== "text" && item.kind !== "image")) return;
      state.overrides[item.kind + "\n" + item.original] = item;

      if (item.kind === "text") {
        var shown = item.hidden === 1 ? "" : item.value;
        var target = norm(item.original);
        nodes.forEach(function (node) {
          if (norm(node.nodeValue) !== target || !editable(node)) return;
          node.nodeValue = shown;
        });
        if (shown) state.textMap[norm(shown)] = item.original;
        return;
      }

      var key = imageKey(item.original);
      state.imageMap[key] = item.original;
      var images = document.querySelectorAll("img");
      for (var i = 0; i < images.length; i++) {
        var img = images[i];
        if (imageKey(img.getAttribute("src")) !== key) continue;
        if (item.hidden === 1) {
          img.style.display = "none";
        } else if (item.value) {
          img.removeAttribute("srcset");
          img.setAttribute("src", item.value);
          state.imageMap[imageKey(item.value)] = item.original;
        }
      }
    });
  }

  function loadContent() {
    var url = cfg.contentUrl + "?action=content&page=" + encodeURIComponent(cfg.page);
    fetch(url, { credentials: "same-origin" })
      .then(function (response) { return response.json(); })
      .then(function (data) {
        if (!data || !data.ok) return;
        applyItems(data.items || []);
        (data.blocks || []).forEach(function (block) {
          if (block && block.id) state.blocks[String(block.id)] = block;
        });
      })
      .catch(function () {
        /* the frame still works without saved changes */
      });
  }

  /* ---------------------------------------------------------------- panels */

  function openPanel() {
    backdrop.style.display = "block";
    panel.innerHTML = "";
    hidePill();
  }

  function closePanel() {
    backdrop.style.display = "none";
    panel.innerHTML = "";
  }

  function heading(title, hint) {
    var h = document.createElement("h3");
    h.textContent = title;
    panel.appendChild(h);
    if (hint) {
      var p = document.createElement("p");
      p.className = "hint";
      p.textContent = hint;
      panel.appendChild(p);
    }
  }

  function label(text) {
    var node = document.createElement("label");
    node.className = "title";
    node.textContent = text;
    panel.appendChild(node);
    return node;
  }

  function reference(text) {
    var box = document.createElement("div");
    box.className = "ref";
    box.textContent = text;
    panel.appendChild(box);
    return box;
  }

  function button(text, style, onClick) {
    var node = document.createElement("button");
    node.type = "button";
    node.textContent = text;
    if (style) node.className = style;
    node.addEventListener("click", onClick);
    return node;
  }

  function actions(buttons) {
    var row = document.createElement("div");
    row.className = "row";
    buttons.forEach(function (item) { row.appendChild(item); });
    panel.appendChild(row);
    return row;
  }

  function sharedCheck(insideLayout) {
    var wrap = document.createElement("label");
    wrap.className = "check";
    var box = document.createElement("input");
    box.type = "checkbox";
    box.checked = insideLayout;
    var text = document.createElement("span");
    text.textContent = "این تغییر در همهٔ صفحه‌های این زبان هم اعمال شود (منو، سربرگ، پابرگ)";
    wrap.appendChild(box);
    wrap.appendChild(text);
    panel.appendChild(wrap);
    return box;
  }

  function scopeOf(box) {
    return box.checked ? "all" : "page";
  }

  /* ------------------------------------------------------------ text edit */

  function originalOfText(node) {
    var key = norm(node.nodeValue);
    return state.textMap[key] || key;
  }

  function openText(node) {
    var original = originalOfText(node);
    var current = norm(node.nodeValue);
    var row = state.overrides["text\n" + original] || null;
    var insideLayout = !!(node.parentElement && node.parentElement.closest("header, footer, nav"));

    openPanel();
    heading("ویرایش متن", "متن را عوض کنید و ذخیره بزنید. تغییر فوراً روی سایت ذخیره می‌شود.");
    label("متن اصلی صفحه");
    reference(original);
    label("متن روی سایت");
    var area = document.createElement("textarea");
    area.value = current;
    area.rows = 4;
    panel.appendChild(area);
    var check = sharedCheck(insideLayout);

    function save(hidden) {
      var value = area.value.trim();
      if (!hidden && !value) {
        notify("متن خالی است. برای برداشتن متن، «پنهان کردن» را بزنید.", true);
        return;
      }
      var data = form("text");
      data.append("scope", scopeOf(check));
      data.append("original", original);
      data.append("value", value);
      if (hidden) data.append("hidden", "1");
      notify("در حال ذخیره…");
      post(data).then(function (res) {
        if (!res || !res.ok) {
          notify((res && res.error) || "ذخیره نشد.", true);
          return;
        }
        var shown = res.hidden === 1 ? "" : res.value;
        setTextEverywhere(current, shown);
        Object.keys(state.textMap).forEach(function (key) {
          if (state.textMap[key] === original) delete state.textMap[key];
        });
        if (shown) state.textMap[norm(shown)] = original;
        state.overrides["text\n" + original] = {
          kind: "text", original: original, value: shown, hidden: res.hidden ? 1 : 0, scope: scopeOf(check)
        };
        notify(res.hidden === 1 ? "متن پنهان شد ✓" : "ذخیره شد ✓");
        closePanel();
      });
    }

    var buttons = [button("ذخیره", "", function () { save(false); })];
    if (row) {
      buttons.push(button("حالت اول", "ghost", function () {
        var data = form("reset");
        data.append("scope", scopeOf(check));
        data.append("kind", "text");
        data.append("original", original);
        post(data).then(function (res) {
          if (!res || !res.ok) { notify((res && res.error) || "برنگشت.", true); return; }
          setTextEverywhere(current, original);
          delete state.overrides["text\n" + original];
          notify("به حالت اول برگشت ✓");
          closePanel();
        });
      }));
    }
    buttons.push(button("پنهان کردن", "ghost", function () { save(true); }));
    buttons.push(button("بستن", "ghost", closePanel));
    actions(buttons);
    window.setTimeout(function () { area.focus(); }, 30);
  }

  /* ----------------------------------------------------------- image edit */

  function originalOfImage(img) {
    var src = img.getAttribute("src") || "";
    return state.imageMap[imageKey(src)] || src;
  }

  function openImage(img) {
    var original = originalOfImage(img);
    var current = img.getAttribute("src") || original;
    var row = state.overrides["image\n" + original] || null;
    var hiddenNow = !!(row && row.hidden === 1);
    var insideLayout = !!img.closest("header, footer, nav");

    openPanel();
    heading("ویرایش عکس", "یک عکس تازه انتخاب کنید. بهترین اندازه همان اندازهٔ عکس فعلی است.");
    var preview = document.createElement("img");
    preview.className = "preview";
    preview.alt = "";
    preview.src = row && row.value ? row.value : current;
    panel.appendChild(preview);
    reference(original);
    label("عکس تازه");
    var file = document.createElement("input");
    file.type = "file";
    file.accept = "image/jpeg,image/png,image/webp,image/gif";
    panel.appendChild(file);
    var check = sharedCheck(insideLayout);

    var buttons = [button("ذخیرهٔ عکس", "", function () {
      if (!file.files || !file.files[0]) {
        notify("اول یک عکس انتخاب کنید.", true);
        return;
      }
      var data = form("image");
      data.append("scope", scopeOf(check));
      data.append("original", original);
      data.append("image", file.files[0]);
      notify("در حال آپلود…");
      post(data).then(function (res) {
        if (!res || !res.ok) {
          notify((res && res.error) || "عکس ذخیره نشد.", true);
          return;
        }
        setImageEverywhere(current, res.src);
        img.style.display = "";
        state.imageMap[imageKey(res.src)] = original;
        state.overrides["image\n" + original] = {
          kind: "image", original: original, value: res.src, hidden: 0, scope: scopeOf(check)
        };
        notify("عکس عوض شد ✓");
        closePanel();
      });
    })];

    buttons.push(button(hiddenNow ? "نمایش عکس" : "پنهان کردن عکس", "ghost", function () {
      var data = form("image_hidden");
      data.append("scope", scopeOf(check));
      data.append("original", original);
      data.append("hidden", hiddenNow ? "0" : "1");
      post(data).then(function (res) {
        if (!res || !res.ok) { notify((res && res.error) || "تغییر نکرد.", true); return; }
        var hide = !hiddenNow;
        var images = document.querySelectorAll("img");
        for (var i = 0; i < images.length; i++) {
          if (imageKey(images[i].getAttribute("src")) === imageKey(current)) {
            images[i].style.display = hide ? "none" : "";
          }
        }
        state.overrides["image\n" + original] = {
          kind: "image", original: original, value: (row && row.value) || original,
          hidden: hide ? 1 : 0, scope: scopeOf(check)
        };
        notify(hide ? "عکس پنهان شد ✓" : "عکس دیده می‌شود ✓");
        closePanel();
      });
    }));

    if (row) {
      buttons.push(button("حالت اول", "ghost", function () {
        var data = form("reset");
        data.append("scope", scopeOf(check));
        data.append("kind", "image");
        data.append("original", original);
        post(data).then(function (res) {
          if (!res || !res.ok) { notify((res && res.error) || "برنگشت.", true); return; }
          setImageEverywhere(current, original);
          delete state.overrides["image\n" + original];
          notify("عکس اصلی برگشت ✓");
          closePanel();
        });
      }));
    }
    buttons.push(button("بستن", "ghost", closePanel));
    actions(buttons);
  }

  /* ----------------------------------------------------------- extra block */

  function openBlock(el) {
    var id = el.getAttribute("data-zc-block") || "";
    var data = state.blocks[id] || null;
    var isImage = data ? data.type === "image" : !!el.querySelector("img");

    openPanel();
    heading("ویرایش بخش اضافه‌شده", "این بخش به پایان صفحه اضافه شده است.");
    if (isImage) {
      var img = el.querySelector("img");
      if (img) {
        var preview = document.createElement("img");
        preview.className = "preview";
        preview.src = img.getAttribute("src") || "";
        preview.alt = "";
        panel.appendChild(preview);
      }
      actions([
        button("پاک کردن این بخش", "danger", function () { removeBlock(el, id); }),
        button("بستن", "ghost", closePanel)
      ]);
      return;
    }

    var area = document.createElement("textarea");
    area.value = data && data.text ? data.text : el.textContent.trim();
    area.rows = 5;
    panel.appendChild(area);
    actions([
      button("ذخیره", "", function () {
        var value = area.value.trim();
        if (!value) { notify("متن خالی است.", true); return; }
        var formData = form("block_save");
        formData.append("id", id);
        formData.append("text", value);
        post(formData).then(function (res) {
          if (!res || !res.ok) { notify((res && res.error) || "ذخیره نشد.", true); return; }
          el.innerHTML = "";
          value.split(/\r?\n/).forEach(function (line) {
            if (!line.trim()) return;
            var paragraph = document.createElement("p");
            paragraph.style.margin = "0 0 12px";
            paragraph.textContent = line;
            el.appendChild(paragraph);
          });
          if (state.blocks[id]) state.blocks[id].text = value;
          notify("ذخیره شد ✓");
          closePanel();
        });
      }),
      button("پاک کردن این بخش", "danger", function () { removeBlock(el, id); }),
      button("بستن", "ghost", closePanel)
    ]);
  }

  function removeBlock(el, id) {
    var data = form("block_delete");
    data.append("id", id);
    post(data).then(function (res) {
      if (!res || !res.ok) { notify((res && res.error) || "پاک نشد.", true); return; }
      el.remove();
      delete state.blocks[id];
      notify("بخش پاک شد ✓");
      closePanel();
    });
  }

  function openAdd() {
    openPanel();
    heading("افزودن بخش به پایان صفحه", "برای خبر تازه یا اطلاعیه خوب است. هر خط یک پاراگراف می‌شود.");
    label("متن تازه");
    var area = document.createElement("textarea");
    area.rows = 4;
    panel.appendChild(area);
    actions([
      button("افزودن متن", "", function () {
        var value = area.value.trim();
        if (!value) { notify("متن خالی است.", true); return; }
        var data = form("block_add");
        data.append("kind", "text");
        data.append("text", value);
        post(data).then(function (res) {
          if (!res || !res.ok) { notify((res && res.error) || "اضافه نشد.", true); return; }
          notify("اضافه شد ✓");
          window.setTimeout(function () { document.location.reload(); }, 600);
        });
      }),
      button("بستن", "ghost", closePanel)
    ]);

    label("یا عکس تازه");
    var file = document.createElement("input");
    file.type = "file";
    file.accept = "image/jpeg,image/png,image/webp,image/gif";
    panel.appendChild(file);
    actions([
      button("افزودن عکس", "ghost", function () {
        if (!file.files || !file.files[0]) { notify("اول یک عکس انتخاب کنید.", true); return; }
        var data = form("block_add");
        data.append("kind", "image");
        data.append("image", file.files[0]);
        post(data).then(function (res) {
          if (!res || !res.ok) { notify((res && res.error) || "اضافه نشد.", true); return; }
          notify("عکس اضافه شد ✓");
          window.setTimeout(function () { document.location.reload(); }, 600);
        });
      })
    ]);
  }

  /* -------------------------------------------------------------- changes */

  function openChanges() {
    openPanel();
    heading("تغییرهای این صفحه", "هر تغییر را می‌توانید به حالت اول برگردانید.");
    var keys = Object.keys(state.overrides);
    if (!keys.length) {
      var empty = document.createElement("p");
      empty.className = "hint";
      empty.textContent = "هنوز تغییری ذخیره نشده است.";
      panel.appendChild(empty);
      actions([button("بستن", "ghost", closePanel)]);
      return;
    }

    var list = document.createElement("ul");
    keys.forEach(function (key) {
      var item = state.overrides[key];
      var row = document.createElement("li");
      var info = document.createElement("div");
      var title = document.createElement("div");
      title.textContent = item.kind === "image" ? "عکس" : "متن";
      if (item.hidden === 1) title.textContent += " — پنهان";
      if (item.scope === "all") title.textContent += " — همهٔ صفحه‌ها";
      var small = document.createElement("small");
      small.textContent = item.kind === "image"
        ? (item.value || item.original)
        : (item.value || item.original);
      info.appendChild(title);
      info.appendChild(small);
      row.appendChild(info);
      row.appendChild(button("حالت اول", "", function () {
        var data = form("reset");
        data.append("scope", item.scope === "all" ? "all" : "page");
        data.append("kind", item.kind === "image" ? "image" : "text");
        data.append("original", item.original);
        post(data).then(function (res) {
          if (!res || !res.ok) { notify((res && res.error) || "برنگشت.", true); return; }
          document.location.reload();
        });
      }));
      list.appendChild(row);
    });
    panel.appendChild(list);
    actions([
      button("برگرداندن همهٔ این صفحه", "ghost", function () {
        var data = form("page_reset");
        post(data).then(function (res) {
          if (!res || !res.ok) { notify((res && res.error) || "برنگشت.", true); return; }
          document.location.reload();
        });
      }),
      button("بستن", "ghost", closePanel)
    ]);
  }

  /* --------------------------------------------------------------- hover */

  function rectOf(target) {
    if (target.type === "text") {
      var range = document.createRange();
      range.selectNodeContents(target.node);
      return range.getBoundingClientRect();
    }
    return target.el.getBoundingClientRect();
  }

  function inspect(x, y, el) {
    if (el && el.closest) {
      var block = el.closest("[data-zc-block]");
      if (block) return { type: "block", el: block };
    }
    if (el && el.tagName === "IMG") return { type: "image", el: el };
    var node = textNodeAt(x, y);
    if (node && editable(node)) return { type: "text", node: node };
    var fallback = firstText(el);
    if (fallback) return { type: "text", node: fallback };
    return null;
  }

  function hidePill() {
    outline.style.display = "none";
    pill.style.display = "none";
  }

  function hover(event) {
    if (backdrop.style.display === "block") return;
    var found = inspect(event.clientX, event.clientY, event.target);
    if (!found) {
      state.target = null;
      hidePill();
      return;
    }
    var rect = rectOf(found);
    if (!rect || (!rect.width && !rect.height)) {
      state.target = null;
      hidePill();
      return;
    }
    state.target = found;
    outline.style.display = "block";
    outline.style.left = rect.left + "px";
    outline.style.top = rect.top + "px";
    outline.style.width = rect.width + "px";
    outline.style.height = rect.height + "px";

    pill.textContent = found.type === "image" ? "عکس را عوض کن" : (found.type === "block" ? "ویرایش بخش" : "ویرایش متن");
    pill.style.display = "block";
    pill.style.top = (rect.top > 40 ? rect.top - 32 : rect.bottom + 6) + "px";
    pill.style.left = Math.min(Math.max(rect.left, 8), Math.max(window.innerWidth - 140, 8)) + "px";
  }

  var pendingEvent = null;
  var frameId = 0;

  document.addEventListener("mousemove", function (event) {
    if (event.target === host) return;
    pendingEvent = event;
    if (frameId) return;
    frameId = window.requestAnimationFrame(function () {
      frameId = 0;
      if (pendingEvent) hover(pendingEvent);
    });
  }, true);

  window.addEventListener("scroll", hidePill, true);
  window.addEventListener("resize", hidePill);

  pill.addEventListener("click", function (event) {
    event.preventDefault();
    var target = state.target;
    if (!target) return;
    if (target.type === "text") openText(target.node);
    else if (target.type === "image") openImage(target.el);
    else openBlock(target.el);
  });

  /* Links must not open while the manager edits. */
  document.addEventListener("click", function (event) {
    if (event.target === host) return;
    event.preventDefault();
    event.stopPropagation();
  }, true);

  root.getElementById("add-btn").addEventListener("click", openAdd);
  root.getElementById("list-btn").addEventListener("click", openChanges);

  backdrop.addEventListener("click", function (event) {
    if (event.target === backdrop) closePanel();
  });

  document.addEventListener("keydown", function (event) {
    if (event.key === "Escape") closePanel();
  }, true);

  loadContent();
})();
