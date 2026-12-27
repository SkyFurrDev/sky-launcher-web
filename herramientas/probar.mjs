// Recorre la página y la demo, y rehace las imágenes fijas. Necesita Playwright y la página servida:
// python3 -m http.server 4201 & node herramientas/probar.mjs
import assert from "node:assert";
import { createRequire } from "node:module";
const { chromium } = createRequire(import.meta.url)("playwright");

const url = "http://localhost:4201/";
const browser = await chromium.launch();
const errors = [];
const open = async (options, path = "") => {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(6000);
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (message) => ["error", "warning"].includes(message.type()) && errors.push(message.text()));
  // Un ejemplo, para no depender de la red ni sumar descargas.
  await page.route("https://api.github.com/**", (route) => route.fulfill({ json: [{ assets: [
    { name: "Sky-Launcher-1.0.0-instalador.exe", download_count: 1200 },
    { name: "Sky-Launcher-1.0.0-sin-instalar.zip", download_count: 34 },
  ] }] }));
  page.visits = [];
  await page.route("https://abacus.jasoncameron.dev/**", (route) => {
    page.visits.push(route.request().url().split("/")[3]);
    return route.fulfill({ json: { value: 567 } });
  });
  await page.goto(url + path);
  return page;
};

async function demo() {
  const page = await open({ viewport: { width: 1120, height: 720 }, deviceScaleFactor: 2, locale: "es-ES" }, "demo/");
  const go = (name) => page.locator("nav").getByRole("button", { name, exact: true }).click();
  const button = (name) => page.getByRole("button", { name });
  await button("Jugar").first().waitFor();
  await button("Jugar").nth(1).click();
  await page.getByText("aquí se abriría Minecraft").waitFor();
  await go("Grupo");
  await page.getByPlaceholder("Escribe un mensaje").fill("hola");
  await button("Enviar").click();
  await page.getByText("hola", { exact: true }).waitFor();
  await button("Cerrar el grupo").click();
  await button("Crear un grupo").click();
  await button("Aceptar a Luna_04").click();
  await page.getByText("2/8").waitFor();
  await go("Mods");
  await page.locator("li", { hasText: "Iris Shaders" }).getByRole("button", { name: /Instalar/ }).click();
  await page.getByText("Iris Shaders instalado").waitFor();
  await go("Modpacks");
  await button(/Compartir Cielo/).click();
  await page.getByText("K7WM-4XPA").waitFor();
  await page.getByRole("textbox", { name: "Código" }).fill("k7wm-4xpa");
  await button("Ver modpack").click();
  await page.getByRole("dialog").getByRole("button", { name: "Instalar" }).click();
  await page.getByText("Aventura en las nubes instalado").waitFor();
  await go("Ajustes");
  await go("Skins");
  await button("Elegir imagen").click();
  await page.getByRole("img", { name: "Tu personaje de frente" }).waitFor();
  await go("Instancias");
  await page.getByText("Aventura en las nubes", { exact: true }).waitFor();
}

async function shot(name, path, width, height) {
  const page = await open({ viewport: { width, height }, deviceScaleFactor: 2 }, path);
  await page.getByText(/^(Jugado hace poco|Recently played)$/).waitFor();
  await page.waitForTimeout(600);
  await page.screenshot({ path: `img/${name}.png` });
}

async function english(width) {
  const page = await open({ viewport: { width, height: 844 }, reducedMotion: "reduce", locale: "en-US" });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, "la página en inglés se sale de la pantalla");
  const texts = () => page.evaluate(() => [document.querySelector("main"), document.querySelector("footer")].map((part) =>
    part.innerText + [...part.querySelectorAll("[alt], [aria-label], [placeholder]")].map((item) => item.alt || item.ariaLabel || item.placeholder).join("\n")).join("\n"));
  assert.doesNotMatch(await texts(), /[¿¡ñáéíóú«»]|\b(que|para|los|una|desde)\b/, "queda texto en español: hay que añadirlo a ingles.js");
  await page.getByText("1,234 downloads").first().waitFor();
  await page.getByText("567 visitors").waitFor();
  await page.fill("#search", "1.8.9");
  assert.equal(await page.innerText("#found"), "1.8.9: release from December 3, 2015");
  for (let people = 1; people < 8; people++) await page.click("#accept");
  assert.match(await page.innerText("#ask"), /Eight out of eight/);
  await page.getByRole("button", { name: "Español" }).click();
  await page.getByRole("heading", { name: "Tu cielo, tus reglas" }).waitFor();
  await page.reload();
  await page.getByRole("button", { name: "English" }).click();
  await page.getByRole("heading", { name: "Your sky, your rules" }).waitFor();
  assert.equal(page.url(), url);
  await page.getByText("567 visitors").waitFor();
  assert.deepEqual(page.visits, ["hit", "get", "get", "get"], "cada navegador debe sumar una sola visita");
}

async function web(width, height) {
  const page = await open({ viewport: { width, height }, reducedMotion: "reduce", locale: "es-ES" });
  assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width, "la página se sale de la pantalla");
  for (let people = 1; people < 8; people++) await page.click("#accept");
  assert.match(await page.innerText("#ask"), /Ocho de ocho/);
  await page.fill("#search", "1.8.9");
  assert.match(await page.innerText("#found"), /1\.8\.9: versión final del 3 de diciembre de 2015/);
  await page.fill("#search", "xyz");
  assert.match(await page.innerText("#found"), /Ninguna/);
}

async function cover(name, locale) {
  const page = await open({ viewport: { width: 1200, height: 630 }, reducedMotion: "reduce", locale });
  await page.addStyleTag({ content: "nav,.actions,.notice,.downloads,.visitors,.stage,.clouds{display:none!important}.hero .wrap{min-height:630px;padding-block:3rem 2rem}" });
  await page.waitForTimeout(300);
  await page.screenshot({ path: `img/${name}.png` });
}

async function release() {
  const { version } = await (await fetch(url + "version.json")).json();
  const page = await (await fetch(url)).text();
  const files = page.match(/https:[^"]+\/releases\/download\/[^"]+/g);
  assert.ok(files.length === 3 && files.every((file) => file.includes(`/v${version}/`) && file.includes(`-${version}-`)), "version.json y las descargas no coinciden");
}

await Promise.all([release(), demo(), web(1440, 900), web(820, 1100), web(390, 844), web(320, 640), english(1440), english(390), english(320)]);
await Promise.all([
  shot("home", "demo/", 1120, 720), shot("home-m", "demo/", 540, 800), cover("portada", "es-ES"), cover("portada-en", "en-US"),
  shot("home-en", "demo/?en", 1120, 720), shot("home-en-m", "demo/?en", 540, 800),
]);
await browser.close();
assert.deepEqual(errors, []);
console.log("Todo bien");
