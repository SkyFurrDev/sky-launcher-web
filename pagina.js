const $ = (id) => document.getElementById(id);

const TEXTS = {
  es: {
    full: "Ocho de ocho. El grupo está completo", asks: (name) => `${name} quiere entrar en el grupo`, empty: "Vaciar la isla", accept: "Aceptar",
    types: [["Versión final", "versiones finales"], ["Snapshot", "snapshots"], ["Beta", "betas"], ["Alfa", "alfas"]],
    describe: (id, type, day) => `${id}: ${type.toLowerCase()} del ${day}`, latest: (id) => `La última es la ${id}`,
    some: (count, text) => `${count} versiones contienen «${text}»`, none: (text) => `Ninguna versión contiene «${text}»`,
    downloads: ["descarga", "descargas"], visitors: ["visitante", "visitantes"],
    names: ["Drako_07", "Luna_04", "Pixelado", "Mar_22", "Tomate", "Nube_9", "Farolillo", "Zorro_3"],
  },
  en: {
    full: "Eight out of eight. The group is full", asks: (name) => `${name} wants to join the group`, empty: "Empty the island", accept: "Accept",
    types: [["Release", "releases"], ["Snapshot", "snapshots"], ["Beta", "betas"], ["Alpha", "alphas"]],
    describe: (id, type, day) => `${id}: ${type.toLowerCase()} from ${day}`, latest: (id) => `The latest is ${id}`,
    some: (count, text) => `${count} versions contain “${text}”`, none: (text) => `No version contains “${text}”`,
    downloads: ["download", "downloads"], visitors: ["visitor", "visitors"],
    names: ["Drako_07", "Luna_04", "Pixelpup", "River_22", "Tomato", "Cloud_9", "Lantern", "Foxy_3"],
  },
};
const LANG = document.documentElement.lang, T = TEXTS[LANG];

// Contadores: "downloads" o "visitors", la clase del sitio donde sale y sus palabras en TEXTS.
const showCount = (kind, total) => {
  for (const place of document.querySelectorAll(`.${kind}`)) {
    const number = document.createElement("strong");
    number.textContent = total.toLocaleString(LANG);
    place.replaceChildren(number, ` ${T[kind][total === 1 ? 0 : 1]}`);
    place.hidden = false;
  }
};

// Visitantes: cada navegador suma una sola vez ("hit") y luego solo consulta ("get"). Si Abacus no responde, no sale nada.
{
  let counted = true;
  try {
    counted = localStorage.getItem("visitante") !== null;
  } catch { /* sin almacenamiento no se suma, porque contaría en cada visita */ }
  fetch(`https://abacus.jasoncameron.dev/${counted ? "get" : "hit"}/sky-launcher-web/visitantes`, { cache: "no-store" })
    .then((response) => (response.ok ? response.json() : {}))
    .then(({ value }) => {
      if (!Number.isInteger(value)) return;
      showCount("visitors", value);
      if (!counted) localStorage.setItem("visitante", "1");
    })
    .catch(() => {});
}

// Descargas: las cuenta GitHub en las publicaciones (Releases) del repositorio.
{
  // GitHub limita las consultas por conexión: si no responde, se queda el último número que se vio aquí.
  try {
    const last = localStorage.getItem("descargas");
    if (last) showCount("downloads", Number(last));
  } catch { /* sin almacenamiento solo sale el número nuevo */ }
  fetch("https://api.github.com/repos/SkyFurrDev/sky-launcher-web/releases?per_page=100")
    .then((response) => (response.ok ? response.json() : []))
    .then((releases) => {
      const files = releases.flatMap((release) => release.assets);
      if (!files.length) return;
      const total = files.reduce((sum, file) => sum + file.download_count, 0);
      showCount("downloads", total);
      localStorage.setItem("descargas", total);
    })
    .catch(() => {});
}

// Grupo: se acepta a quien pide entrar hasta llegar a ocho, como en el launcher.
{
  const NAMES = T.names;
  const PLACES = [-15, 16, -31, 32, -48, 49, -65, 66];
  let count = 0;
  const add = () => {
    const person = document.createElement("div");
    person.className = "person";
    person.style.cssText = `--i:${count};--x:${PLACES[count]};--row:${Math.floor(count / 2)}`;
    person.append(Object.assign(document.createElement("span"), { textContent: NAMES[count] }));
    $("scene").append(person);
    count++;
  };
  const update = () => {
    const full = count === NAMES.length;
    $("ask").textContent = full ? T.full : T.asks(NAMES[count]);
    $("accept").textContent = full ? T.empty : T.accept;
  };
  const reset = () => {
    for (const person of $("scene").querySelectorAll(".person")) person.remove();
    count = 0;
    add();
  };
  $("accept").addEventListener("click", () => {
    if (count === NAMES.length) reset();
    else add();
    update();
  });
  reset();
  update();
}

// Versiones: una torre por año y un bloque por versión.
{
  const TYPES = ["#ffffff", "#6d3fd6", "#fbbf24", "#f472b6"].map((color, type) => ({ color, name: T.types[type][0], plural: T.types[type][1] }));
  const versions = window.VERSIONES.map(([id, type, date]) => ({ id, type, date, year: Number(date.slice(0, 4)) }));
  const canvas = $("skyline"), context = canvas.getContext("2d");
  const years = [...new Set(versions.map((version) => version.year))];
  const day = new Intl.DateTimeFormat(LANG, { dateStyle: "long", timeZone: "UTC" });
  let blocks = [], over = null, matches = null, size = 0;

  $("count").textContent = versions.length;
  $("legend").replaceChildren(...TYPES.map(({ plural, color }, type) => {
    const item = document.createElement("li");
    item.style.setProperty("--c", color);
    item.textContent = `${versions.filter((version) => version.type === type).length} ${plural}`;
    return item;
  }));

  const layout = () => {
    const width = canvas.clientWidth;
    const slot = width / years.length;
    const across = width > 900 ? 4 : width > 520 ? 3 : 2;
    size = Math.floor((slot - (width > 520 ? 9 : 4)) / across);
    const tallest = Math.max(...years.map((year) => versions.filter((version) => version.year === year).length));
    const height = Math.ceil(tallest / across) * size + 30;
    const ratio = devicePixelRatio || 1;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.height = `${height}px`;
    context.setTransform(ratio, 0, 0, ratio, 0, 0);
    blocks = years.flatMap((year, column) => versions.filter((version) => version.year === year).map((version, i) => ({
      version,
      x: Math.round(column * slot + (slot - across * size) / 2) + (i % across) * size,
      y: height - 26 - (Math.floor(i / across) + 1) * size,
    })));
    draw();
  };
  const draw = () => {
    const width = canvas.clientWidth, height = canvas.clientHeight;
    context.clearRect(0, 0, width, height);
    for (const { version, x, y } of blocks) {
      const lit = matches ? matches.has(version) : true;
      context.globalAlpha = lit ? 1 : 0.22;
      context.fillStyle = TYPES[version.type].color;
      context.fillRect(x, y, size - 1, size - 1);
    }
    context.globalAlpha = 1;
    if (over) {
      context.strokeStyle = "#fff";
      context.lineWidth = 2;
      context.strokeRect(over.x - 2, over.y - 2, size + 3, size + 3);
    }
    context.fillStyle = "#c4b5fd";
    context.font = `500 ${width > 900 ? 14 : 12}px Onest, sans-serif`;
    context.textAlign = "center";
    const slot = width / years.length;
    years.forEach((year, column) => context.fillText(width > 700 ? year : `'${String(year).slice(2)}`, (column + 0.5) * slot, height - 6));
  };
  const describe = (version) => T.describe(version.id, TYPES[version.type].name, day.format(new Date(version.date)));
  const say = () => {
    const text = $("search").value.trim().toLowerCase();
    if (over) $("found").textContent = describe(over.version);
    else if (!text) $("found").textContent = T.latest(versions.findLast((version) => version.type === 0).id);
    else {
      const exact = versions.find((version) => version.id.toLowerCase() === text);
      if (exact) $("found").textContent = describe(exact);
      else if (matches.size === 1) $("found").textContent = describe([...matches][0]);
      else $("found").textContent = matches.size ? T.some(matches.size, text) : T.none(text);
    }
  };
  const point = (event) => {
    const box = canvas.getBoundingClientRect();
    const x = event.clientX - box.left, y = event.clientY - box.top;
    const hit = blocks.find((block) => x >= block.x && x < block.x + size && y >= block.y && y < block.y + size) ?? null;
    if (hit === over) return;
    over = hit;
    draw();
    say();
  };
  canvas.addEventListener("pointermove", point);
  canvas.addEventListener("pointerdown", point);
  canvas.addEventListener("pointerleave", (event) => {
    // Al tocar en el móvil el dedo sale enseguida: se queda lo último que se tocó.
    if (event.pointerType !== "mouse") return;
    over = null;
    draw();
    say();
  });
  $("search").addEventListener("input", () => {
    const text = $("search").value.trim().toLowerCase();
    over = null;
    matches = text ? new Set(versions.filter((version) => version.id.toLowerCase().includes(text))) : null;
    draw();
    say();
  });
  new ResizeObserver(layout).observe(canvas.parentElement);
  document.fonts?.ready.then(draw);
  say();
}
