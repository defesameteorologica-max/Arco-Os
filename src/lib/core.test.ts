import test from "node:test";
import assert from "node:assert/strict";
import { calcular, fmtBytes, gb } from "./math";
import { isValidName, isValidFileName, findCaseInsensitive, searchFiles } from "./fs";
import {
  resolveTerminalPath,
  parseColorCode,
  isSunsetInstallCommand,
  isSunsetCodeInstallCommand,
  isSunsetCodeOpenCommand,
  isSunsetAppOpenCommand,
  isSunsetCliOpenCommand,
  isSunsetCliExitCommand,
  isSafeOsName,
  isUnsafeAutoTerminalCommand,
  isDeleteSystem32Command,
  isRestoreSystem32Command,
  parseSungitCommand,
  TERMINAL_ALIASES,
} from "./terminal";
import {
  canUseModel,
  extractHtmlFromText,
  getDefaultModelForPlan,
  makeConversationTitle,
  stripHtmlFenceForBubble,
} from "./sunsetPlans";
import {
  buildPluginPromptBlock,
  getSungitPlugin,
  isSunsetInstalledForPlugins,
  resolveArcoMacro,
  SUNGIT_PLUGINS,
} from "./sungitPlugins";
import {
  getLiveWallpaperDef,
  getSpeedMultiplier,
  isLiveWallpaperId,
  LIVE_WALLPAPERS,
} from "./liveWallpapers";
import { APP_CATALOG, createDefaultState } from "./osData";

test("calcular evaluates arithmetic safely with precedence", () => {
  assert.equal(calcular("25 * 4"), 100);
  assert.equal(calcular("2 + 3 * 4"), 14);
  assert.equal(calcular("(2 + 3) * 4"), 20);
  assert.equal(calcular("-10 + 4.5"), -5.5);
  assert.equal(calcular("100 / 4"), 25);
  assert.throws(() => calcular("abc"));
  assert.throws(() => calcular("(2 + 3"));
});

test("fmtBytes and gb format numbers in pt-BR style", () => {
  assert.equal(fmtBytes(512), "512 B");
  assert.equal(fmtBytes(2048), "2.0 KB");
  assert.equal(fmtBytes(1048576 * 2), "2.0 MB");
  assert.equal(gb(41.3), "41,3 GB");
});

test("fs validators prevent traversal and prototype pollution", () => {
  assert.equal(isValidName("nota.txt"), true);
  assert.equal(isValidName("com espaco"), false);
  assert.equal(isValidName("a/b"), false);
  assert.equal(isValidName("__proto__"), false);
  assert.equal(isValidFileName("minha nota.txt"), true);
  assert.equal(isValidFileName("pasta/nota.txt"), false);
  assert.equal(isValidFileName("constructor"), false);
});

test("findCaseInsensitive and searchFiles find matching entries", () => {
  const files = {
    Documentos: { "Bem-Vindo.txt": "Olá ArcoOS", "lista.txt": "Comprar pão" },
    Projetos: { "app.js": "console.log(1)" },
  };
  assert.equal(findCaseInsensitive(files, "documentos"), "Documentos");
  assert.equal(findCaseInsensitive(files, "inexistente"), undefined);
  assert.equal(searchFiles(files, "pão").length, 1);
  assert.equal(searchFiles(files, "app").length, 1);
});

test("terminal helpers preserve aliases, paths, colors, and easter eggs", () => {
  const files = { Documentos: { "a.txt": "hi" }, Projetos: {} };
  assert.equal(TERMINAL_ALIASES.ls, "dir");
  assert.equal(TERMINAL_ALIASES.ajuda, "help");
  assert.equal(TERMINAL_ALIASES.limpar, "cls");
  assert.deepEqual(resolveTerminalPath(files, null, "documentos\\a.txt"), ["Documentos", "a.txt"]);
  assert.deepEqual(resolveTerminalPath(files, "Documentos", "a.txt"), ["Documentos", "a.txt"]);
  assert.deepEqual(parseColorCode("0a"), { fg: "#16c60c", bg: "#0c0c0c" });
  assert.equal(parseColorCode(""), "reset");
  assert.ok("error" in (parseColorCode("aa") as { error: string }));
  assert.equal(isSunsetInstallCommand("sunset install"), true);
  assert.equal(isSunsetInstallCommand("winget sunset install"), true);
  assert.equal(isSunsetInstallCommand("install sunset"), true);
  assert.equal(isSunsetCodeInstallCommand("sunset code install"), true);
  assert.equal(isSunsetCodeInstallCommand("winget sunset code install"), true);
  assert.equal(isSunsetCodeInstallCommand("install sunset code"), true);
  assert.equal(isSunsetCodeOpenCommand("sunset code"), true);
  assert.equal(isDeleteSystem32Command("/1/2 system32"), true);
  assert.equal(isRestoreSystem32Command("/2/1 system/32"), true);
});

test("sunset plan gating and HTML extraction for Sunset Code", () => {
  assert.equal(canUseModel("free", "sonnet-4.9"), true);
  assert.equal(canUseModel("free", "opus-5.5"), false);
  assert.equal(canUseModel("pro", "opus-5.5"), true);
  assert.equal(canUseModel("pro", "sonnet-5.4"), true);
  assert.equal(canUseModel("pro", "astra-6.3"), false);
  assert.equal(canUseModel("max", "astra-6.0"), true);
  assert.equal(canUseModel("max", "opus-5.6"), true);
  assert.equal(canUseModel("max", "astra-6.3"), true);
  assert.equal(getDefaultModelForPlan("free"), "sonnet-4.9");
  assert.equal(getDefaultModelForPlan("pro"), "opus-5.5");
  assert.equal(getDefaultModelForPlan("max"), "astra-6.3");

  const sample = "Aqui está sua página!\n```html\n<!DOCTYPE html><html><body><h1>Oi</h1></body></html>\n```";
  assert.equal(
    extractHtmlFromText(sample),
    "<!DOCTYPE html><html><body><h1>Oi</h1></body></html>"
  );
  assert.equal(stripHtmlFenceForBubble(sample), "Aqui está sua página!");
  assert.equal(makeConversationTitle("   faz um site bem bonito de cafeteria com menu   ").length <= 35, true);
});

test("sunset CLI launch, exit, and safety helpers work properly", () => {
  assert.equal(isSunsetCodeInstallCommand("sunset code install"), true);
  assert.equal(isSunsetCodeInstallCommand("sunset cli install"), true);
  assert.equal(isSunsetCliOpenCommand("sunset"), true);
  assert.equal(isSunsetCliOpenCommand("sunset code"), true);
  assert.equal(isSunsetCliOpenCommand("sunset cli"), true);
  assert.equal(isSunsetAppOpenCommand("sunset app"), true);
  assert.equal(isSunsetAppOpenCommand("sunset --app"), true);
  assert.equal(isSunsetCliExitCommand("/sair"), true);
  assert.equal(isSunsetCliExitCommand("exit"), true);
  assert.equal(isSunsetCliExitCommand("continuar"), false);
  assert.equal(isSafeOsName("site.html"), true);
  assert.equal(isSafeOsName("pasta/evil"), false);
  assert.equal(isSafeOsName("__proto__"), false);
  assert.equal(isUnsafeAutoTerminalCommand("del /1/2 system32"), true);
  assert.equal(isUnsafeAutoTerminalCommand("sunset"), true);
  assert.equal(isUnsafeAutoTerminalCommand("sunset code"), true);
  assert.equal(isUnsafeAutoTerminalCommand("dir"), false);
  assert.equal(isUnsafeAutoTerminalCommand("color 0a"), false);
});

test("sungit plugins, CLI commands, and Arco Automator macros work cleanly", () => {
  assert.ok(SUNGIT_PLUGINS.length >= 6);
  assert.equal(getSungitPlugin("ui-kit-pro")?.slashCommand, "/uikit");
  assert.equal(getSungitPlugin("sunset-labs/tradutor-ia")?.id, "tradutor-ia");
  assert.equal(getSungitPlugin("/resumir")?.id, "resumo-pro");
  assert.equal(getSungitPlugin("nao-existe"), undefined);

  assert.deepEqual(parseSungitCommand("sungit install ui-kit-pro"), {
    action: "install",
    target: "ui-kit-pro",
  });
  assert.deepEqual(parseSungitCommand("sungit uninstall resumo-pro"), {
    action: "uninstall",
    target: "resumo-pro",
  });
  assert.deepEqual(parseSungitCommand("sungit list"), { action: "list" });
  assert.deepEqual(parseSungitCommand("sungit open"), { action: "open" });
  assert.deepEqual(parseSungitCommand("sungit"), { action: "help" });
  assert.equal(parseSungitCommand("dir"), null);

  const codeBlock = buildPluginPromptBlock(["ui-kit-pro"], "code");
  assert.ok(codeBlock.includes("UI Kit Pro"));
  assert.equal(buildPluginPromptBlock([], "chat"), "");

  const devMacro = resolveArcoMacro("modo dev");
  assert.ok(devMacro);
  assert.ok(devMacro.actions.some((a) => a.type === "open_app" && a.payload.id === "term"));
  assert.equal(resolveArcoMacro("inexistente"), null);

  // Floating-point decimal precision sanity check for Calculator
  assert.equal(Number(calcular("0.1 + 0.2").toPrecision(12)), 0.3);
  assert.equal(Number(calcular("100 * 0.15").toPrecision(12)), 15);
});

test("animated wallpaper Store app and helpers work properly", () => {
  const storeEntry = APP_CATALOG.find((a) => a.id === "livewall");
  assert.ok(storeEntry);
  assert.equal(storeEntry.cat, "Criatividade");

  assert.ok(LIVE_WALLPAPERS.length >= 6);
  assert.equal(isLiveWallpaperId("aurora-viva"), true);
  assert.equal(isLiveWallpaperId("invalid-id"), false);
  assert.equal(getLiveWallpaperDef("ondas-sunset")?.name, "Ondas Sunset");
  assert.ok(getSpeedMultiplier("lento") > getSpeedMultiplier("normal"));
  assert.ok(getSpeedMultiplier("rapido") < getSpeedMultiplier("normal"));
});

test("sungit app registration and sunset installation gating", () => {
  const sungitAppEntry = APP_CATALOG.find((a) => a.id === "sungit");
  assert.ok(sungitAppEntry);
  assert.equal(sungitAppEntry.nome, "Sungit");
  const defaults = createDefaultState();
  assert.equal(defaults.inst.includes("sungit"), true);
  assert.equal(defaults.inst.includes("sunset"), false);
  assert.equal(isSunsetInstalledForPlugins(defaults.inst, false), false);
  assert.equal(isSunsetInstalledForPlugins(["chrome", "sunset"], false), true);
  assert.equal(isSunsetInstalledForPlugins(["chrome"], true), true);
});
