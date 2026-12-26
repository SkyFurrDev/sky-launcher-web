// Sustituye al backend de Sky Launcher dentro de la demo: todo ocurre en la memoria de esta pestaña.
{
  const { mods, packs, versions, icons, skin } = window.DEMO_DATA;
  const callbacks = {}, listeners = {};
  let next = 1;
  const wait = (ms) => new Promise((done) => setTimeout(done, ms));
  const copy = (value) => JSON.parse(JSON.stringify(value));
  const emit = (event, payload) => (listeners[event] ?? []).forEach((id) => callbacks[id]?.({ event, id, payload: copy(payload) }));
  const id = () => Math.random().toString(36).slice(2, 10);

  const english = location.search === "?en";
  let settings = { theme: "dark", fontScale: 100, mirror: "", language: english ? "en" : "es", beta: false, groupReconnect: true, openPort: false };
  let accounts = [{ uuid: "1", username: "Drako_07", kind: "offline", isActive: true }];
  const me = () => accounts.find((account) => account.isActive)?.username ?? "Drako_07";
  const active = () => {
    const account = accounts.find((account) => account.isActive);
    if (!account) throw { code: "noAccount" };
    return account.uuid;
  };
  const skins = {};
  const instance = (name, mcVersion, loader = null) => ({ id: id(), name, mcVersion, memoryMb: 4096, jvmArgs: "", javaPath: "", loader });
  let instances = [
    instance(english ? "Modded sky" : "Cielo con mods", "1.21.1", { kind: "fabric", version: "0.16.9" }),
    instance("Vanilla", "26.4.1"),
    instance(english ? "Magic and machines" : "Magia y máquinas", "1.20.1", { kind: "forge", version: "1.20.1-47.4.32" }),
    instance(english ? "Old times" : "Nostalgia", "b1.7.3"),
  ];
  const find = (key) => instances.find((item) => item.id === key);
  const contents = {};
  const content = (key) => (contents[key] ??= { items: [], worlds: find(key)?.loader ? ["Isla flotante"] : ["Isla de los viernes"], shaderSupport: true });
  const file = (project, kind) => ({
    path: `${kind}/${project.id}`, kind, enabled: true, title: project.title, version: "1.0.0", world: null, source: "modrinth",
    projectId: project.id, versionId: "1", url: project.url, problems: [], requiredBy: [],
  });
  content(instances[0].id).items = [mods[0], mods[3]].map((mod) => file(mod, "mod"));
  let shared = null, pack = null;

  let group;
  const newGroup = (members, world = null, messages = []) => ({
    status: "online", slot: 0, refusal: null, requests: [], saved: false, messages, room: { invite: "sky-demo", world, members },
  });
  const none = () => ({ status: "none", slot: 0, refusal: null, requests: [], saved: false, messages: [], room: { invite: "", world: null, members: [] } });
  const member = (slot, name, online = true, voice = false) => ({ slot, name, online, voice });
  const start = Date.now() - 6 * 60000;
  group = newGroup(
    [member(0, me()), member(1, "Luna_04", true, true), member(2, "Pixelado"), member(3, "Mar_22", true, true), member(4, "Tomate", false)],
    { name: "Isla de los viernes", version: "26.4.1" },
    [["Luna_04", "ya estoy, ¿abres el mundo?"], ["Drako_07", "abierto, dale a Entrar"], ["Pixelado", "voy, que me falta descargar la 26.4.1"], ["Mar_22", "traigo madera para el puente"], ["Luna_04", "yo me pido el faro"]]
      .map(([name, text], i) => ({ name, text, at: start + i * 47000 })),
  );
  const sendGroup = () => emit("group", group);
  const request = (name) => setTimeout(() => {
    if (group.status !== "online" || group.slot !== 0) return;
    group.requests.push({ id: id(), name });
    sendGroup();
  }, 2500);

  const note = (text) => {
    let bar = document.getElementById("demo-note");
    if (!bar) {
      bar = document.body.appendChild(document.createElement("p"));
      bar.id = "demo-note";
      bar.setAttribute("role", "status");
      bar.style.cssText = "position:fixed;z-index:50;left:50%;bottom:16px;transform:translateX(-50%);width:max-content;max-width:90%;margin:0;padding:10px 16px;border-radius:10px;background:#f5f3ff;color:#1b0b3b;font-size:14px;font-weight:600;text-align:center";
    }
    bar.textContent = text;
    clearTimeout(note.timer);
    note.timer = setTimeout(() => bar.remove(), 6000);
  };

  const running = {};
  async function launch(key, last = "running") {
    const status = (state) => emit("launch", { instanceId: key, ...state });
    const run = (running[key] = {});
    const total = 212 * 1048576;
    status({ state: "checking" });
    await wait(500);
    for (let step = 0; step <= 20 && running[key] === run; step++) {
      status({ state: "downloading", done: (total * step) / 20, total });
      await wait(110);
    }
    if (running[key] === run && last === "running") {
      status({ state: "running" });
      note("Es una demo: aquí se abriría Minecraft.");
      setTimeout(() => running[key] === run && (delete running[key], status({ state: "stopped" })), 7000);
      return;
    }
    const cancelled = running[key] !== run;
    delete running[key];
    status({ state: "stopped" });
    if (cancelled) throw { code: "cancelled" };
  }
  const desktopOnly = () => note("En la demo esto no hace nada: necesita los archivos de tu equipo.");

  const project = (key) => [...mods, ...packs].find((item) => item.id === key);
  // Dependencias reales de Modrinth, para que se vea cómo se instalan juntas.
  const needs = (key) => (project(key)?.title === "Iris Shaders" ? [mods.find((mod) => mod.title === "Sodium")] : []);
  const description = (key) => `<p>${(project(key)?.description ?? "").replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`)}</p>`;

  const commands = {
    get_settings: () => settings,
    save_settings: (a) => (settings = a.settings),
    about: () => ({ dataDir: "Demo: no se guarda nada", portable: false, updates: false, page: "" }),
    check_app_update: () => null,
    get_skin: () => skins[accounts.find((account) => account.isActive)?.uuid] ?? null,
    choose_skin: () => {
      skins[active()] = { image: skin, slim: false };
      note("En la demo se pone una skin de ejemplo.");
    },
    remove_skin: () => void delete skins[active()],
    list_accounts: () => accounts,
    add_offline_account: ({ username }) => {
      if (!/^\w{3,16}$/.test(username)) throw { code: "invalidUsername" };
      accounts = [...accounts.map((a) => ({ ...a, isActive: false })), { uuid: id(), username, kind: "offline", isActive: true }];
      return accounts;
    },
    select_account: ({ uuid }) => (accounts = accounts.map((a) => ({ ...a, isActive: a.uuid === uuid }))),
    remove_account: ({ uuid }) => {
      accounts = accounts.filter((a) => a.uuid !== uuid);
      if (accounts.length && !accounts.some((a) => a.isActive)) accounts[0].isActive = true;
      return accounts;
    },
    list_instances: () => instances,
    create_instance: (a) => {
      const created = instance(a.name, a.mcVersion, a.loader);
      instances = [created, ...instances];
      return created;
    },
    update_instance: (a) => (instances = instances.map((item) => (item.id === a.id ? { ...item, ...a } : item)), a),
    delete_instance: (a) => void (instances = instances.filter((item) => item.id !== a.id)),
    list_versions: () => versions,
    list_java: () => [],
    list_loaders: ({ mcVersion }) => {
      const minor = mcVersion.startsWith("1.") ? Number(mcVersion.split(".")[1]) : /^2\d\./.test(mcVersion) ? 99 : 0;
      const build = (version, from) => (minor >= from ? [{ version, stable: true }] : []);
      return { fabric: build("0.16.9", 14), quilt: build("0.27.1", 14), forge: build(`${mcVersion}-47.4.32`, 7), neoforge: build("21.1.268", 21) };
    },
    list_worlds: (a) => ({ names: content(a.id).worlds, eula: true }),
    read_log: () => "[demo] Aquí verías la salida del juego.",
    launch: (a) => (active(), launch(a.id)),
    cancel_launch: (a) => void delete running[a.id],
    repair_instance: async () => (await wait(900), 0),
    search_content: async ({ search }) => {
      await wait(250);
      const text = search.text.toLowerCase();
      const all = (search.kind === "modpack" ? packs : search.kind === "mod" ? mods : [])
        .filter((item) => `${item.title} ${item.description} ${item.author}`.toLowerCase().includes(text));
      if (search.sort === "downloads") all.sort((a, b) => b.downloads - a.downloads);
      return { total: all.length, hits: all.slice(search.offset, search.offset + 20).map((item) => ({ ...item, icon: icons[item.id] ?? null })) };
    },
    list_categories: () => [],
    get_description: (a) => description(a.projectId),
    list_releases: () => [{ id: "1", name: "1.0.0", channel: "release", date: "2026-12-01T00:00:00Z" }],
    get_changelog: () => "<p>Las novedades de cada versión salen aquí.</p>",
    list_content: (a) => content(a.id),
    check_updates: async () => (await wait(600), { updates: [], needsKey: false }),
    plan_install: ({ pick }) => ({
      items: [project(pick.projectId), ...needs(pick.projectId)].map((item, i) => ({
        projectId: item.id, title: item.title, url: item.url, version: "1.0.0", size: 900000, manual: false,
        requiredBy: i ? project(pick.projectId).title : null,
      })),
      optional: [], issues: [],
    }),
    install_content: async (a) => {
      await wait(900);
      const list = content(a.id);
      for (const item of [project(a.pick.projectId), ...needs(a.pick.projectId)]) {
        if (!list.items.some((other) => other.projectId === item.id)) list.items.push(file(item, a.pick.kind));
      }
      return list;
    },
    toggle_content: (a) => (content(a.id).items.forEach((item) => item.path === a.path && (item.enabled = a.enabled)), content(a.id)),
    remove_content: (a) => ((content(a.id).items = content(a.id).items.filter((item) => item.path !== a.path)), content(a.id)),
    list_foreign: () => [],
    import_file: () => (desktopOnly(), null),
    import_foreign: () => null,
    export_instance: () => (desktopOnly(), false),
    open_page: desktopOnly, open_folder: desktopOnly, open_data_folder: desktopOnly,
    share_state: () => shared,
    share_instance: async (a) => (await wait(900), (shared = { code: "K7WM4XPA", instanceId: a.id })),
    share_stop: () => void (shared = null),
    list_pack_releases: () => [{ id: "1", name: "1.0.0", channel: "release", mcVersions: ["1.21.1"], loaders: ["fabric"] }],
    open_pack: async ({ source }) => {
      await wait(1100);
      if (source.kind === "code" && source.code.toUpperCase() !== "K7WM4XPA") throw { code: "notFound" };
      return (pack = { token: "demo", name: source.kind === "code" ? "Aventura en las nubes" : "Modpack de ejemplo", mcVersion: "1.21.1", loader: "fabric",
        known: mods.slice(0, 12).map((mod) => mod.title), unknown: [], others: 34, size: 61 * 1048576 });
    },
    close_pack: () => null,
    install_pack: async () => {
      const created = instance(pack.name, pack.mcVersion, { kind: pack.loader, version: "0.16.9" });
      instances = [created, ...instances];
      content(created.id).items = mods.slice(0, 12).map((mod) => file(mod, "mod"));
      await launch(created.id, "stopped");
      return created;
    },
    group_resume: () => sendGroup(),
    group_create: () => {
      group = newGroup([member(0, me())]);
      sendGroup();
      request("Luna_04");
    },
    group_join: async () => {
      group = { ...none(), status: "waiting" };
      sendGroup();
      await wait(1800);
      group = { ...newGroup([member(0, "Luna_04"), member(1, me())]), slot: 1 };
      sendGroup();
    },
    group_leave: () => ((group = none()), sendGroup()),
    group_answer: (a) => {
      const asked = group.requests.find((item) => item.id === a.id);
      group.requests = group.requests.filter((item) => item !== asked);
      if (a.accept && asked) group.room.members.push(member(group.room.members.length, asked.name));
      sendGroup();
    },
    group_kick: (a) => ((group.room.members = group.room.members.filter((item) => item.slot !== a.slot)), sendGroup()),
    group_renew_invite: () => null,
    group_chat: (a) => (group.messages.push({ name: me(), text: a.text, at: Date.now() }), sendGroup()),
    group_voice_join: () => ((group.room.members[group.slot].voice = true), sendGroup()),
    group_voice_leave: () => (group.room.members[group.slot] && (group.room.members[group.slot].voice = false), sendGroup()),
    host_world: async (a) => {
      await wait(1500);
      group.room.world = { name: a.name, version: find(a.id).mcVersion };
      sendGroup();
    },
    stop_world: () => ((group.room.world = null), sendGroup()),
  };

  // La voz funciona con silencio: la demo nunca pide el micrófono.
  if (navigator.mediaDevices) {
    navigator.mediaDevices.getUserMedia = async () => new AudioContext().createMediaStreamDestination().stream;
  }
  window.__TAURI_EVENT_PLUGIN_INTERNALS__ = { unregisterListener(event, handler) { listeners[event] = (listeners[event] ?? []).filter((item) => item !== handler); } };
  window.__TAURI_INTERNALS__ = {
    metadata: { currentWindow: { label: "main" }, currentWebview: { label: "main" } },
    transformCallback: (callback) => ((callbacks[next] = callback), next++),
    convertFileSrc: (path) => path,
    unregisterCallback: (key) => delete callbacks[key],
    async invoke(command, args) {
      if (command === "plugin:event|listen") {
        (listeners[args.event] ??= []).push(args.handler);
        return args.handler;
      }
      const run = commands[command];
      if (!run) {
        if (!command.startsWith("plugin:") && command !== "group_voice_packet") console.warn("Sin simular:", command);
        return null;
      }
      const result = await run(args);
      return result === undefined ? null : copy(result);
    },
  };
}
