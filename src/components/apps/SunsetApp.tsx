import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Check,
  Code2,
  Copy,
  Crown,
  Download,
  Eye,
  FolderPlus,
  Lock,
  Menu,
  MessageSquare,
  Plus,
  Puzzle,
  RefreshCw,
  RotateCw,
  Send,
  Star,
  Terminal,
  Trash2,
  X,
} from "lucide-react";
import type {
  OSAction,
  OSState,
  SunsetConversation,
  SunsetEffort,
  SunsetMessage,
  SunsetModelId,
  SunsetPlanId,
} from "../../lib/types";
import { buildFullOSContext } from "../../lib/sunsetContext";
import {
  canUseModel,
  extractHtmlFromText,
  getDefaultModelForPlan,
  getEffortDef,
  getModelDef,
  getPlanDef,
  makeConversationTitle,
  stripHtmlFenceForBubble,
  SUNSET_EFFORTS,
  SUNSET_MODELS,
  SUNSET_PLANS,
} from "../../lib/sunsetPlans";
import {
  getSungitPlugin,
  resolveArcoMacro,
  SUNGIT_PLUGINS,
} from "../../lib/sungitPlugins";
import { SunsetMascot } from "../Icons";

interface SunsetAppProps {
  state: OSState;
  openWindowIds: string[];
  initialMode?: "chat" | "code";
  onInitialModeConsumed?: () => void;
  onUpdateState: (patch: Partial<OSState>) => void;
  onSaveProjectFile: (filename: string, content: string) => void;
  onInstallCodeViaTerminal: () => void;
  onOpenSungit: () => void;
  onTogglePluginActive: (pluginId: string) => void;
  onRequestCodeLayout: (codeMode: boolean) => void;
  onExecuteActions: (
    actions: OSAction[],
    onTimerDone: (msg: string) => void
  ) => void;
}

function renderInlineFormatting(line: string): React.ReactNode[] {
  const parts = line.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return parts.map((part, idx) => {
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return (
        <strong key={idx} className="font-semibold text-white">
          {part.slice(2, -2)}
        </strong>
      );
    }
    if (part.startsWith("`") && part.endsWith("`") && part.length > 2) {
      return (
        <code
          key={idx}
          className="px-1.5 py-0.5 rounded bg-black/35 text-[#ffb066] font-mono-os text-[0.9em]"
        >
          {part.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{part}</React.Fragment>;
  });
}

const FormattedText: React.FC<{ text: string }> = ({ text }) => {
  const lines = text.split("\n");
  return (
    <div className="space-y-1">
      {lines.map((line, i) =>
        line.trim() ? (
          <p key={i} className="m-0 leading-relaxed">
            {renderInlineFormatting(line)}
          </p>
        ) : (
          <div key={i} className="h-1" aria-hidden="true" />
        )
      )}
    </div>
  );
};

function makeWelcomeMessage(
  name: string,
  mode: "chat" | "code",
  modelName: string
): SunsetMessage {
  if (mode === "code") {
    return {
      role: "ia",
      text: `Oi, ${name}! Bem-vindo ao **Sunset Code** (${modelName}). Descreva uma página, site, app ou jogo em HTML que eu gero o código e mostro o **preview ao vivo** aqui do lado.`,
    };
  }
  return {
    role: "ia",
    text: `Oi, ${name}! Eu sou o Sunset (${modelName}). Converse comigo sobre qualquer assunto ou peça para controlar o ArcoOS.`,
  };
}

function formatRelativeTime(ts: number): string {
  const diffMin = Math.floor((Date.now() - ts) / 60000);
  if (diffMin < 1) return "agora";
  if (diffMin < 60) return `${diffMin}m`;
  const diffH = Math.floor(diffMin / 60);
  if (diffH < 24) return `${diffH}h`;
  return new Date(ts).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
  });
}

export const SunsetApp: React.FC<SunsetAppProps> = ({
  state,
  openWindowIds,
  initialMode,
  onInitialModeConsumed,
  onUpdateState,
  onSaveProjectFile,
  onInstallCodeViaTerminal,
  onOpenSungit,
  onTogglePluginActive,
  onRequestCodeLayout,
  onExecuteActions,
}) => {
  const installedPluginIds = state.sunsetPlugins ?? [];
  const activePluginIds = (state.sunsetActivePlugins ?? []).filter((id) =>
    installedPluginIds.includes(id)
  );
  const displayName = state.apelido || state.user || "amigo";
  const plan: SunsetPlanId =
    state.sunsetPlan === "pro" || state.sunsetPlan === "max"
      ? state.sunsetPlan
      : "free";
  const currentModelId: SunsetModelId = canUseModel(
    plan,
    (state.sunsetModel as SunsetModelId) ?? "sonnet-4.9"
  )
    ? (state.sunsetModel as SunsetModelId)
    : getDefaultModelForPlan(plan);
  const currentEffort: SunsetEffort = state.sunsetEffort ?? "medium";
  const currentModel = getModelDef(currentModelId);
  const currentPlan = getPlanDef(plan);
  const currentEffortDef = getEffortDef(currentEffort);
  const effortIndex = Math.max(
    0,
    SUNSET_EFFORTS.findIndex((e) => e.id === currentEffort)
  );

  // Conversations bootstrap (migrates legacy state.sunset seamlessly)
  const initialConversations = useMemo<SunsetConversation[]>(() => {
    const existing = state.sunsetConversations ?? [];
    if (existing.length > 0) return existing;
    const legacy = state.sunset ?? [];
    if (legacy.length > 0) {
      const firstUser = legacy.find(([r]) => r === "eu")?.[1] ?? "Conversa anterior";
      return [
        {
          id: "conv-legacy",
          title: makeConversationTitle(firstUser),
          mode: "chat",
          modelId: currentModelId,
          effort: currentEffort,
          messages: legacy.map(([role, text]) => ({
            role: role === "eu" ? "eu" : "ia",
            text,
          })),
          updatedAt: Date.now(),
        },
      ];
    }
    return [];
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const [conversations, setConversations] = useState<SunsetConversation[]>(
    initialConversations
  );
  const [activeConvId, setActiveConvId] = useState<string>(() => {
    return initialConversations[0]?.id ?? `conv-${Date.now()}`;
  });
  const [mode, setMode] = useState<"chat" | "code">(() =>
    initialMode === "code" && plan === "max" ? "code" : "chat"
  );
  const [messages, setMessages] = useState<SunsetMessage[]>(() => {
    if (initialMode === "code" && plan === "max") {
      return [makeWelcomeMessage(displayName, "code", currentModel.name)];
    }
    if (initialConversations[0]?.messages.length) {
      return initialConversations[0].messages;
    }
    return [makeWelcomeMessage(displayName, "chat", currentModel.name)];
  });

  const [input, setInput] = useState("");
  const [thinking, setThinking] = useState(false);
  const [showSplash, setShowSplash] = useState(true);

  // UI overlays & popovers
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [plansOpen, setPlansOpen] = useState(false);
  const [modelMenuOpen, setModelMenuOpen] = useState(false);
  const [plusMenuTab, setPlusMenuTab] = useState<"models" | "plugins">("models");
  const [effortMenuOpen, setEffortMenuOpen] = useState(false);
  const [starBurstKey, setStarBurstKey] = useState(0);
  const [toast, setToast] = useState<string | null>(null);

  // Sunset Code preview state
  const [previewHtml, setPreviewHtml] = useState<string>(() => {
    const found = [...messages].reverse().find((m) => m.htmlCode)?.htmlCode;
    return found ?? "";
  });
  const [codePaneTab, setCodePaneTab] = useState<"preview" | "code">("preview");
  const [iframeKey, setIframeKey] = useState(0);
  const [copiedCode, setCopiedCode] = useState(false);

  const chatRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const composerRef = useRef<HTMLDivElement>(null);
  const mountedRef = useRef(true);
  const onUpdateStateRef = useRef(onUpdateState);
  onUpdateStateRef.current = onUpdateState;
  const onRequestCodeLayoutRef = useRef(onRequestCodeLayout);
  onRequestCodeLayoutRef.current = onRequestCodeLayout;
  const didMountPersistRef = useRef(false);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => {
      if (mountedRef.current) setToast(null);
    }, 2400);
  };

  useEffect(() => {
    mountedRef.current = true;
    const t1 = window.setTimeout(() => setShowSplash(false), 1450);
    const t2 = window.setTimeout(() => inputRef.current?.focus(), 1500);
    return () => {
      mountedRef.current = false;
      clearTimeout(t1);
      clearTimeout(t2);
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Respond to external initialMode (e.g. from Terminal `sunset code`)
  useEffect(() => {
    if (!initialMode) return;
    onInitialModeConsumed?.();
    if (initialMode === "code") {
      if (plan !== "max") {
        setPlansOpen(true);
        showToast("O Sunset Code está disponível no plano Max.");
      } else {
        setMode("code");
        onRequestCodeLayoutRef.current(true);
      }
    } else {
      setMode("chat");
      onRequestCodeLayoutRef.current(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialMode]);

  // Adjust window width when toggling Sunset Code split layout
  useEffect(() => {
    onRequestCodeLayoutRef.current(mode === "code" && plan === "max");
  }, [mode, plan]);

  // Close popovers on outside click
  useEffect(() => {
    if (!modelMenuOpen && !effortMenuOpen) return;
    const onDocDown = (e: MouseEvent) => {
      if (!composerRef.current?.contains(e.target as Node)) {
        setModelMenuOpen(false);
        setEffortMenuOpen(false);
      }
    };
    window.addEventListener("mousedown", onDocDown);
    return () => window.removeEventListener("mousedown", onDocDown);
  }, [modelMenuOpen, effortMenuOpen]);

  useEffect(() => {
    chatRef.current?.scrollTo({
      top: chatRef.current.scrollHeight,
      behavior: "smooth",
    });
  }, [messages, thinking]);

  const conversationsRef = useRef(conversations);
  conversationsRef.current = conversations;

  // Persist active conversation + list to OSState safely
  useEffect(() => {
    if (!didMountPersistRef.current) {
      didMountPersistRef.current = true;
      return;
    }
    const cleanMsgs = messages.filter((m) => !m.error);
    const hasUserMsg = cleanMsgs.some((m) => m.role === "eu");

    const compactLegacy = cleanMsgs
      .slice(-40)
      .map((m): [string, string] => [m.role, m.text]);

    if (!hasUserMsg) {
      onUpdateStateRef.current({ sunset: compactLegacy });
      return;
    }

    const firstUser = cleanMsgs.find((m) => m.role === "eu")?.text ?? "Nova conversa";
    const convRecord: SunsetConversation = {
      id: activeConvId,
      title: makeConversationTitle(firstUser),
      mode,
      modelId: currentModelId,
      effort: currentEffort,
      messages: cleanMsgs.slice(-50).map((m) => ({
        role: m.role,
        text: m.text,
        modelId: m.modelId,
        effort: m.effort,
        htmlCode: m.htmlCode,
      })),
      updatedAt: Date.now(),
    };

    const next = [
      convRecord,
      ...conversationsRef.current.filter((c) => c.id !== activeConvId),
    ].slice(0, 30);
    conversationsRef.current = next;
    setConversations(next);
    onUpdateStateRef.current({
      sunset: compactLegacy,
      sunsetConversations: next,
    });
  }, [messages, activeConvId, mode, currentModelId, currentEffort]);

  const startNewConversation = (nextMode: "chat" | "code" = mode) => {
    const newId = `conv-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`;
    setActiveConvId(newId);
    setMode(nextMode);
    setMessages([makeWelcomeMessage(displayName, nextMode, currentModel.name)]);
    if (nextMode === "code") setPreviewHtml("");
    setDrawerOpen(false);
    setModelMenuOpen(false);
    setEffortMenuOpen(false);
    inputRef.current?.focus();
  };

  const openConversation = (conv: SunsetConversation) => {
    setActiveConvId(conv.id);
    const targetMode: "chat" | "code" =
      conv.mode === "code" && plan === "max" ? "code" : "chat";
    setMode(targetMode);
    setMessages(conv.messages);
    const latestHtml = [...conv.messages].reverse().find((m) => m.htmlCode)?.htmlCode;
    setPreviewHtml(latestHtml ?? "");
    if (canUseModel(plan, conv.modelId)) {
      onUpdateState({ sunsetModel: conv.modelId, sunsetEffort: conv.effort });
    }
    setDrawerOpen(false);
    inputRef.current?.focus();
  };

  const deleteConversation = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConversations((prev) => {
      const next = prev.filter((c) => c.id !== id);
      onUpdateState({ sunsetConversations: next });
      return next;
    });
    if (id === activeConvId) {
      startNewConversation(mode);
    }
  };

  const handleSelectPlan = (nextPlan: SunsetPlanId) => {
    const patch: Partial<OSState> = { sunsetPlan: nextPlan };
    if (!canUseModel(nextPlan, currentModelId)) {
      patch.sunsetModel = getDefaultModelForPlan(nextPlan);
    } else if (nextPlan === "max" && plan !== "max") {
      patch.sunsetModel = "astra-6.3";
    } else if (nextPlan === "pro" && plan === "free") {
      patch.sunsetModel = "opus-5.5";
    }
    if (nextPlan !== "max" && mode === "code") {
      setMode("chat");
    }
    onUpdateState(patch);
    setPlansOpen(false);
    showToast(`Plano ${getPlanDef(nextPlan).name} ativado!`);
  };

  const handleSelectModel = (modelId: SunsetModelId) => {
    const def = getModelDef(modelId);
    if (!canUseModel(plan, modelId)) {
      setModelMenuOpen(false);
      setPlansOpen(true);
      showToast(`${def.name} requer o plano ${getPlanDef(def.plan).name}.`);
      return;
    }
    onUpdateState({ sunsetModel: modelId });
    setModelMenuOpen(false);
    showToast(`Modelo: ${def.name}`);
  };

  const handleSelectEffort = (effort: SunsetEffort) => {
    onUpdateState({ sunsetEffort: effort });
    setStarBurstKey((k) => k + 1);
  };

  const handleSwitchMode = (nextMode: "chat" | "code") => {
    if (nextMode === "code" && plan !== "max") {
      setModelMenuOpen(false);
      setPlansOpen(true);
      showToast("Faça upgrade para o plano Max para usar o Sunset Code.");
      return;
    }
    setMode(nextMode);
    setModelMenuOpen(false);
    if (nextMode === "code" && messages.length <= 1 && !messages.some((m) => m.role === "eu")) {
      setMessages([makeWelcomeMessage(displayName, "code", currentModel.name)]);
    }
    inputRef.current?.focus();
  };

  const buildContext = () => {
    return buildFullOSContext(
      state,
      openWindowIds.map((id) => ({ id, title: id }))
    );
  };

  const sendMessage = async (rawText: string, isRetry = false) => {
    const text = rawText.trim();
    if (!text || thinking) return;

    const historySnapshot = (isRetry ? messages.slice(0, -1) : messages)
      .filter((m) => !m.error)
      .slice(-16)
      .map((m) => ({
        role: m.role,
        text: m.htmlCode
          ? `${m.text}\n[HTML gerado previamente disponível no preview]`
          : m.text,
      }));

    const nextMessages: SunsetMessage[] = isRetry
      ? messages.filter((m) => !m.error)
      : [
          ...messages,
          {
            role: "eu",
            text,
            modelId: currentModelId,
            effort: currentEffort,
          },
        ];

    if (!isRetry) setInput("");
    setMessages(nextMessages);
    setModelMenuOpen(false);
    setEffortMenuOpen(false);

    // Instant zero-latency macro execution when Arco Automator plugin is active
    if (activePluginIds.includes("arco-automator")) {
      const macroMatch = text.match(/^\/macro\s+(.+)$/i);
      const resolved = resolveArcoMacro(macroMatch ? macroMatch[1] : text);
      if (resolved) {
        onExecuteActions(resolved.actions, (timerMsg) => {
          if (!mountedRef.current) return;
          setMessages((prev) => [...prev, { role: "ia", text: timerMsg }]);
        });
        setMessages((prev) => [
          ...prev,
          {
            role: "ia",
            text: resolved.reply,
            modelId: currentModelId,
            effort: currentEffort,
            actions: resolved.actions.map((a) => ({ label: a.label, type: a.type })),
          },
        ]);
        inputRef.current?.focus();
        return;
      }
    }

    setThinking(true);

    try {
      const res = await fetch("/api/sunset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          message: text,
          history: historySnapshot,
          context: buildContext(),
          plan,
          modelId: currentModelId,
          effort: currentEffort,
          mode,
          activePlugins: activePluginIds,
          currentHtml: mode === "code" ? previewHtml : undefined,
        }),
      });

      const data = (await res.json().catch(() => ({}))) as {
        reply?: string;
        actions?: OSAction[];
        error?: string;
      };

      if (!mountedRef.current) return;

      if (!res.ok || !data.reply) {
        const errMsg =
          data.error ||
          "Não foi possível conectar à IA do Sunset agora. Tente novamente.";
        setMessages((prev) => [
          ...prev,
          { role: "ia", text: errMsg, error: true, retryPrompt: text },
        ]);
        return;
      }

      const actions = Array.isArray(data.actions) ? data.actions : [];
      if (actions.length > 0) {
        onExecuteActions(actions, (timerMsg) => {
          if (!mountedRef.current) return;
          setMessages((prev) => [...prev, { role: "ia", text: timerMsg }]);
        });
      }

      const extractedHtml = extractHtmlFromText(data.reply);
      const displayText =
        extractedHtml && mode === "code"
          ? stripHtmlFenceForBubble(data.reply)
          : data.reply;

      if (extractedHtml) {
        setPreviewHtml(extractedHtml);
        setIframeKey((k) => k + 1);
        setCodePaneTab("preview");
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "ia",
          text: displayText,
          modelId: currentModelId,
          effort: currentEffort,
          htmlCode: extractedHtml ?? undefined,
          actions: actions.map((a) => ({ label: a.label, type: a.type })),
        },
      ]);
    } catch {
      if (!mountedRef.current) return;
      setMessages((prev) => [
        ...prev,
        {
          role: "ia",
          text:
            window.location.protocol === "file:"
              ? "Modo HTML standalone offline: o endpoint /api/sunset não está ativo neste arquivo local. Conecte sua própria IA ou servidor para conversar."
              : "Sem conexão com o servidor do Sunset. Verifique sua internet e tente novamente.",
          error: true,
          retryPrompt: text,
        },
      ]);
    } finally {
      if (mountedRef.current) {
        setThinking(false);
        inputRef.current?.focus();
      }
    }
  };

  const handleCopyHtml = async () => {
    if (!previewHtml) return;
    try {
      await navigator.clipboard.writeText(previewHtml);
      setCopiedCode(true);
      showToast("HTML copiado!");
      window.setTimeout(() => setCopiedCode(false), 1800);
    } catch {
      showToast("Não foi possível copiar.");
    }
  };

  const handleSaveHtmlProject = () => {
    if (!previewHtml) return;
    const base = makeConversationTitle(
      messages.find((m) => m.role === "eu")?.text ?? "pagina-sunset"
    )
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 28);
    const filename = `${base || "pagina-sunset"}.html`;
    onSaveProjectFile(filename, previewHtml);
    showToast(`Salvo em C:\\Projetos\\${filename}`);
  };

  const planBadgeClass =
    plan === "max"
      ? "bg-amber-400/20 text-amber-300 border-amber-400/40"
      : plan === "pro"
        ? "bg-[#ff7a1a]/20 text-[#ffb066] border-[#ff7a1a]/40"
        : "bg-white/10 text-white/75 border-white/15";

  return (
    <div
      className={[
        "relative flex-1 min-h-0 flex flex-col bg-[#2f2f34] text-[#f4f4f5] overflow-hidden",
        thinking ? "sun-thinking" : "",
      ].join(" ")}
    >
      {/* Top Header */}
      <header className="flex items-center gap-2 px-3 py-2 shrink-0 bg-[#28282d] border-b border-white/10 z-20">
        <button
          type="button"
          onClick={() => setDrawerOpen((o) => !o)}
          aria-label="Histórico e planos"
          data-testid="sunset-menu-btn"
          className="w-8 h-8 rounded-lg flex items-center justify-center hover:bg-white/10 active:scale-95 text-white/85 hover:text-white transition cursor-pointer shrink-0"
        >
          <Menu className="w-4 h-4" />
        </button>

        <div className="sol-header shrink-0">
          <SunsetMascot size="md" className="!w-[34px] !h-[28px]" />
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-1.5">
            <span className="font-bold text-[14px] leading-tight text-white truncate">
              Sunset
            </span>
            <button
              type="button"
              onClick={() => setPlansOpen(true)}
              className={`px-1.5 py-0.5 text-[10px] font-bold uppercase tracking-wide rounded-md border cursor-pointer hover:brightness-110 transition ${planBadgeClass}`}
            >
              {currentPlan.name}
            </button>
          </div>
          <small className="text-[11px] text-[#ffa45c] flex items-center gap-1 truncate">
            <span aria-hidden="true">●</span>
            <span className="truncate">
              {thinking
                ? "pensando..."
                : `${currentModel.name}${
                    activePluginIds.length > 0
                      ? ` · ${activePluginIds.length} plugin${
                          activePluginIds.length > 1 ? "s" : ""
                        }`
                      : ""
                  }`}
            </span>
          </small>
        </div>

        {/* Chat / Code mode toggle */}
        <div className="flex items-center p-0.5 rounded-lg bg-black/30 border border-white/10 shrink-0">
          <button
            type="button"
            aria-label="Chat"
            onClick={() => handleSwitchMode("chat")}
            className={[
              "px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer",
              mode === "chat"
                ? "bg-[#ff7a1a] text-[#1f1f22] shadow-sm"
                : "text-white/70 hover:text-white",
            ].join(" ")}
          >
            <MessageSquare className="w-3 h-3" />
            <span>Chat</span>
          </button>
          <button
            type="button"
            data-testid="sunset-code-tab"
            onClick={() => handleSwitchMode("code")}
            className={[
              "px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 transition cursor-pointer",
              mode === "code"
                ? "bg-amber-400 text-[#1f1f22] shadow-sm"
                : "text-white/70 hover:text-white",
            ].join(" ")}
          >
            {plan === "max" ? (
              <Code2 className="w-3 h-3" />
            ) : (
              <Lock className="w-3 h-3 text-amber-300" />
            )}
            <span>Code</span>
          </button>
        </div>
      </header>

      {/* Main Split Workspace */}
      <div className="relative flex-1 min-h-0 flex flex-col md:flex-row overflow-hidden">
        {/* Left: Chat + Composer */}
        <div
          className={[
            "flex flex-col min-h-0 min-w-0 relative",
            mode === "code" && plan === "max"
              ? "flex-1 md:w-[44%] md:flex-none md:border-r border-white/10"
              : "flex-1",
          ].join(" ")}
        >
          {/* Messages */}
          <div
            ref={chatRef}
            className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-3 px-3.5 py-3"
          >
            {messages.map((m, idx) => (
              <div
                key={idx}
                className={[
                  "sun-msg max-w-[88%] px-3.5 py-2.5 rounded-[16px] text-[13.5px] whitespace-pre-wrap break-words shrink-0",
                  m.role === "eu"
                    ? "self-end bg-[#ff7a1a] text-[#1f1f22] font-medium rounded-br-[4px] shadow-sm"
                    : m.error
                      ? "self-start bg-rose-950/85 text-rose-100 border border-rose-500/40 rounded-bl-[4px]"
                      : "self-start bg-[#3e3e45] text-[#f4f4f5] border border-white/5 rounded-bl-[4px]",
                ].join(" ")}
              >
                {m.role === "ia" ? <FormattedText text={m.text} /> : m.text}

                {m.role === "ia" && m.htmlCode && (
                  <button
                    type="button"
                    onClick={() => {
                      if (plan !== "max") {
                        setPlansOpen(true);
                        return;
                      }
                      setMode("code");
                      setPreviewHtml(m.htmlCode!);
                      setIframeKey((k) => k + 1);
                      setCodePaneTab("preview");
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-400/20 hover:bg-amber-400/30 border border-amber-400/40 text-amber-200 text-xs font-semibold cursor-pointer transition"
                  >
                    <Eye className="w-3.5 h-3.5" />
                    Abrir preview HTML
                  </button>
                )}

                {m.actions && m.actions.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 mt-2 pt-2 border-t border-white/15">
                    {m.actions.map((a, ai) => (
                      <span
                        key={ai}
                        className="inline-flex items-center gap-1 text-[11px] font-medium text-[#ffb066]"
                      >
                        <Check className="w-3 h-3" />
                        {a.label}
                      </span>
                    ))}
                  </div>
                )}

                {m.role === "ia" && !m.error && m.modelId && (
                  <div className="mt-1.5 text-[10px] text-white/45 flex items-center gap-1.5">
                    <span>{getModelDef(m.modelId).shortName}</span>
                    {m.effort && (
                      <span>· effort {getEffortDef(m.effort).label.toLowerCase()}</span>
                    )}
                  </div>
                )}

                {m.error && m.retryPrompt && (
                  <button
                    type="button"
                    onClick={() => sendMessage(m.retryPrompt!, true)}
                    className="mt-2 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-rose-500/25 hover:bg-rose-500/40 text-xs font-medium text-white cursor-pointer"
                  >
                    <RotateCw className="w-3 h-3" />
                    Tentar novamente
                  </button>
                )}
              </div>
            ))}

            {thinking && (
              <div
                aria-label="Sunset está digitando"
                className="sun-msg self-start bg-[#3e3e45] border border-white/5 px-4 py-3 rounded-[16px] rounded-bl-[4px] flex items-center gap-1.5"
              >
                <i className="sun-dot w-2 h-2 rounded-full bg-[#ff7a1a] inline-block" />
                <i className="sun-dot w-2 h-2 rounded-full bg-[#ff7a1a] inline-block" />
                <i className="sun-dot w-2 h-2 rounded-full bg-[#ff7a1a] inline-block" />
              </div>
            )}
          </div>

          {/* Clean Composer (NO suggestion chips) with + Model Picker & Star Effort Selector */}
          <div
            ref={composerRef}
            className="relative px-3 pb-3 pt-2 shrink-0 bg-[#2f2f34] border-t border-white/8"
          >
            {/* + Model & Plugins Selector Popover */}
            {modelMenuOpen && (
              <div
                data-testid="sunset-model-menu"
                className="sun-pop-up absolute bottom-[calc(100%+4px)] left-3 right-3 sm:right-auto sm:w-[320px] z-30 rounded-2xl bg-[#232328] border border-white/12 shadow-2xl p-2 flex flex-col gap-1.5 max-h-[430px] overflow-y-auto"
              >
                <div className="flex items-center gap-1 p-1 rounded-xl bg-black/35 border border-white/10 shrink-0">
                  <button
                    type="button"
                    onClick={() => setPlusMenuTab("models")}
                    className={[
                      "flex-1 py-1 px-2 rounded-lg text-[11px] font-bold cursor-pointer transition",
                      plusMenuTab === "models"
                        ? "bg-[#ff7a1a] text-[#1f1f22]"
                        : "text-white/65 hover:text-white",
                    ].join(" ")}
                  >
                    Modelos
                  </button>
                  <button
                    type="button"
                    data-testid="sunset-plus-plugins-tab"
                    onClick={() => setPlusMenuTab("plugins")}
                    className={[
                      "flex-1 py-1 px-2 rounded-lg text-[11px] font-bold cursor-pointer transition flex items-center justify-center gap-1",
                      plusMenuTab === "plugins"
                        ? "bg-amber-400 text-[#1f1f22]"
                        : "text-white/65 hover:text-white",
                    ].join(" ")}
                  >
                    <Puzzle className="w-3 h-3" />
                    <span>Plugins ({installedPluginIds.length})</span>
                  </button>
                </div>

                {plusMenuTab === "models" ? (
                  <>
                    <div className="flex items-center justify-between px-2 pt-0.5">
                      <span className="text-[10.5px] font-bold uppercase tracking-wider text-white/50">
                        Escolher modelo
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setModelMenuOpen(false);
                          setPlansOpen(true);
                        }}
                        className="text-[11px] font-semibold text-[#ffa45c] hover:underline cursor-pointer"
                      >
                        Ver planos
                      </button>
                    </div>

                    {(["free", "pro", "max"] as SunsetPlanId[]).map((tier) => {
                      const tierDef = getPlanDef(tier);
                      const tierModels = SUNSET_MODELS.filter((m) => m.plan === tier);
                      return (
                        <div key={tier} className="space-y-0.5">
                          <div className="px-2 pt-0.5 pb-0.5 text-[10px] font-bold uppercase tracking-wider text-white/40 flex items-center gap-1.5">
                            <span
                              className="w-1.5 h-1.5 rounded-full"
                              style={{ backgroundColor: tierDef.accent }}
                            />
                            <span>Plano {tierDef.name}</span>
                          </div>
                          {tierModels.map((m) => {
                            const unlocked = canUseModel(plan, m.id);
                            const selected = currentModelId === m.id;
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() => handleSelectModel(m.id)}
                                className={[
                                  "w-full text-left px-2.5 py-1.5 rounded-xl flex items-center gap-2 transition cursor-pointer",
                                  selected
                                    ? "bg-[#ff7a1a]/18 border border-[#ff7a1a]/45"
                                    : unlocked
                                      ? "hover:bg-white/8 border border-transparent"
                                      : "hover:bg-white/5 border border-transparent opacity-75",
                                ].join(" ")}
                              >
                                <div className="flex-1 min-w-0">
                                  <div className="flex items-center gap-1.5">
                                    <span className="text-[12.5px] font-semibold text-white truncate">
                                      {m.name}
                                    </span>
                                    {m.badge && (
                                      <span className="px-1.5 py-0.2 rounded text-[9px] font-bold uppercase bg-amber-400/20 text-amber-300">
                                        {m.badge}
                                      </span>
                                    )}
                                  </div>
                                  <p className="text-[11px] text-white/55 truncate m-0">
                                    {m.tagline}
                                  </p>
                                </div>
                                {selected ? (
                                  <Check className="w-4 h-4 text-[#ff7a1a] shrink-0" />
                                ) : !unlocked ? (
                                  <Lock className="w-3.5 h-3.5 text-white/40 shrink-0" />
                                ) : null}
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}

                    <div className="pt-1.5 mt-0.5 border-t border-white/10 space-y-1">
                      <button
                        type="button"
                        onClick={() => handleSwitchMode(mode === "code" ? "chat" : "code")}
                        className="w-full px-2.5 py-2 rounded-xl hover:bg-amber-400/12 flex items-center gap-2 text-left text-[12px] font-semibold text-amber-300 cursor-pointer transition"
                      >
                        <Code2 className="w-4 h-4 shrink-0" />
                        <span className="flex-1">
                          {mode === "code"
                            ? "Voltar ao Chat"
                            : "Abrir Sunset Code (HTML + Preview)"}
                        </span>
                        {plan !== "max" && <Lock className="w-3.5 h-3.5 text-amber-300/60" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setModelMenuOpen(false);
                          onInstallCodeViaTerminal();
                          showToast("Abrindo Terminal: sunset code install");
                        }}
                        className="w-full px-2.5 py-1.5 rounded-xl hover:bg-white/8 flex items-center gap-2 text-left text-[11.5px] font-medium text-white/75 cursor-pointer transition"
                      >
                        <Terminal className="w-3.5 h-3.5 shrink-0" />
                        <span className="flex-1">
                          {state.sunsetCodeInstalled
                            ? "Sunset Code CLI instalado"
                            : "Baixar Sunset Code no Terminal"}
                        </span>
                        {state.sunsetCodeInstalled && (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        )}
                      </button>
                    </div>
                  </>
                ) : (
                  <div className="space-y-1.5 py-0.5">
                    {installedPluginIds.length === 0 ? (
                      <div className="px-3 py-5 text-center space-y-2">
                        <Puzzle className="w-7 h-7 text-amber-300/70 mx-auto" />
                        <p className="text-[12px] text-white/70 m-0">
                          Nenhum plugin instalado ainda.
                        </p>
                        <p className="text-[11px] text-white/45 m-0">
                          Explore plugins úteis para código, resumos, tradução e automação do ArcoOS.
                        </p>
                      </div>
                    ) : (
                      <div className="space-y-1 max-h-[260px] overflow-y-auto">
                        {installedPluginIds.map((pid) => {
                          const plugin = getSungitPlugin(pid);
                          if (!plugin) return null;
                          const isActive = activePluginIds.includes(pid);
                          return (
                            <button
                              key={pid}
                              type="button"
                              onClick={() => {
                                onTogglePluginActive(pid);
                                showToast(
                                  `${plugin.name} ${isActive ? "pausado" : "ativado"}`
                                );
                              }}
                              className={[
                                "w-full px-2.5 py-2 rounded-xl border flex items-center gap-2.5 text-left cursor-pointer transition",
                                isActive
                                  ? "bg-white/6 border-white/12 hover:bg-white/10"
                                  : "bg-transparent border-transparent hover:bg-white/6 opacity-70",
                              ].join(" ")}
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full shrink-0"
                                style={{
                                  backgroundColor: isActive
                                    ? plugin.accent
                                    : "rgba(255,255,255,0.22)",
                                }}
                              />
                              <div className="flex-1 min-w-0">
                                <div className="text-[12px] font-semibold text-white truncate">
                                  {plugin.name}
                                </div>
                                <div className="text-[10.5px] text-white/50 truncate font-mono-os">
                                  {plugin.slashCommand} · {plugin.category}
                                </div>
                              </div>
                              <span
                                className={[
                                  "text-[10px] font-bold px-2 py-0.5 rounded-md",
                                  isActive
                                    ? "bg-emerald-400/20 text-emerald-300"
                                    : "bg-white/10 text-white/50",
                                ].join(" ")}
                              >
                                {isActive ? "ON" : "OFF"}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}

                    <button
                      type="button"
                      data-testid="sunset-open-sungit-btn"
                      onClick={() => {
                        setModelMenuOpen(false);
                        onOpenSungit();
                        showToast("Abrindo Sungit.com no Arco Chrome");
                      }}
                      className="w-full px-3 py-2 rounded-xl bg-amber-400 hover:brightness-110 active:scale-[0.98] text-[#1f1f22] text-[12px] font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                    >
                      <Puzzle className="w-3.5 h-3.5" />
                      <span>Explorar Sungit.com ({SUNGIT_PLUGINS.length})</span>
                    </button>
                  </div>
                )}
              </div>
            )}

            {/* Star Effort Selector Popover (ChatGPT-style animated segmented control) */}
            {effortMenuOpen && (
              <div
                data-testid="sunset-effort-menu"
                className="sun-pop-up absolute bottom-[calc(100%+4px)] left-3 right-3 sm:right-auto sm:w-[290px] z-30 rounded-2xl bg-[#232328]/98 backdrop-blur-xl border border-white/12 shadow-2xl p-3 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1.5">
                    <Star className="w-3.5 h-3.5 text-amber-300 fill-amber-300" />
                    <span className="text-[12px] font-bold text-white">
                      Effort
                    </span>
                  </div>
                  <span className="text-[11px] font-semibold text-amber-300">
                    {currentEffortDef.label}
                  </span>
                </div>

                {/* Animated Sliding Pill Selector */}
                <div className="relative grid grid-cols-4 p-1 rounded-xl bg-black/45 border border-white/10">
                  <div
                    aria-hidden="true"
                    className="sun-effort-pill absolute top-1 bottom-1 left-1 rounded-lg bg-gradient-to-r from-[#ff7a1a] to-amber-400 shadow-[0_2px_12px_rgba(255,122,26,0.45)]"
                    style={{
                      width: "calc((100% - 8px) / 4)",
                      transform: `translateX(${effortIndex * 100}%)`,
                    }}
                  />
                  {SUNSET_EFFORTS.map((ef) => {
                    const active = ef.id === currentEffort;
                    return (
                      <button
                        key={ef.id}
                        type="button"
                        onClick={() => handleSelectEffort(ef.id)}
                        className={[
                          "relative z-10 py-1.5 text-[11px] font-bold rounded-lg transition-colors cursor-pointer",
                          active
                            ? "text-[#1b1b1e]"
                            : "text-white/65 hover:text-white",
                        ].join(" ")}
                      >
                        {ef.label}
                      </button>
                    );
                  })}
                </div>

                {/* Energy bars & description */}
                <div className="flex items-center justify-between gap-3 px-0.5">
                  <p className="text-[11.5px] text-white/70 m-0 leading-snug">
                    {currentEffortDef.desc}
                  </p>
                  <div className="flex items-end gap-1 h-4 shrink-0" aria-hidden="true">
                    {[1, 2, 3, 4].map((b) => (
                      <span
                        key={b}
                        className="w-1.5 rounded-full transition-all duration-300"
                        style={{
                          height: `${b * 4}px`,
                          backgroundColor:
                            b <= currentEffortDef.bars ? "#fbbf24" : "rgba(255,255,255,0.16)",
                          boxShadow:
                            b <= currentEffortDef.bars && currentEffort === "max"
                              ? "0 0 8px rgba(251,191,36,0.75)"
                              : "none",
                        }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* Input Bar */}
            <div className="flex items-center gap-1.5 bg-[#3c3c43] border border-white/10 rounded-full p-1.5 pl-2 focus-within:border-[#ff7a1a]/70 transition">
              {/* + Button (Model picker) */}
              <button
                type="button"
                aria-label="Escolher modelo"
                data-testid="sunset-plus-btn"
                title={`Modelo: ${currentModel.name}`}
                onClick={() => {
                  setEffortMenuOpen(false);
                  setModelMenuOpen((o) => !o);
                }}
                className={[
                  "sun-plus-btn w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer border",
                  modelMenuOpen
                    ? "open bg-[#ff7a1a] text-[#1f1f22] border-[#ff7a1a]"
                    : "bg-white/8 hover:bg-white/16 text-white/90 border-white/10",
                ].join(" ")}
              >
                <Plus className="w-4 h-4" />
              </button>

              {/* Star Button (Effort selector with burst animation) */}
              <button
                type="button"
                aria-label="Ajustar effort"
                data-testid="sunset-star-btn"
                title={`Effort: ${currentEffortDef.label}`}
                onClick={() => {
                  setModelMenuOpen(false);
                  setStarBurstKey((k) => k + 1);
                  setEffortMenuOpen((o) => !o);
                }}
                className={[
                  "sun-star-btn relative w-8 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer border",
                  starBurstKey > 0 ? "burst" : "",
                  currentEffort === "max"
                    ? "effort-max bg-amber-400/25 text-amber-300 border-amber-400/50"
                    : currentEffort === "high"
                      ? "effort-high bg-[#ff7a1a]/20 text-[#ffb066] border-[#ff7a1a]/45"
                      : effortMenuOpen
                        ? "bg-amber-400/20 text-amber-300 border-amber-400/40"
                        : "bg-white/8 hover:bg-white/16 text-white/80 border-white/10",
                ].join(" ")}
              >
                {starBurstKey > 0 && (
                  <span key={starBurstKey} className="sun-star-ring" aria-hidden="true" />
                )}
                <Star
                  key={`star-ico-${starBurstKey}`}
                  className="w-4 h-4 transition-transform"
                  fill={
                    currentEffort === "high" || currentEffort === "max"
                      ? "currentColor"
                      : currentEffort === "medium"
                        ? "rgba(251,191,36,0.35)"
                        : "none"
                  }
                />
              </button>

              <input
                ref={inputRef}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage(input);
                  }
                }}
                disabled={thinking}
                aria-label="Mensagem para o Sunset"
                placeholder={
                  mode === "code"
                    ? "Descreva a página HTML..."
                    : `Pergunte ao ${currentModel.shortName}...`
                }
                autoComplete="off"
                className="term-input flex-1 min-w-0 bg-transparent text-[#f4f4f5] placeholder:text-white/45 px-2 py-1 text-[13.5px] border-0 outline-none focus-visible:outline-none"
              />

              <button
                type="button"
                onClick={() => sendMessage(input)}
                disabled={thinking || !input.trim()}
                aria-label="Enviar"
                className="w-8 h-8 rounded-full bg-[#ff7a1a] hover:brightness-110 active:scale-95 disabled:opacity-40 text-[#1f1f22] flex items-center justify-center shrink-0 transition cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        </div>

        {/* Right: Sunset Code HTML + Live Preview Pane (Max Plan) */}
        {mode === "code" && plan === "max" && (
          <section
            data-testid="sunset-code-pane"
            className="flex-1 min-h-[240px] flex flex-col bg-[#1e1e23] overflow-hidden"
          >
            {/* Preview Toolbar */}
            <div className="flex items-center justify-between gap-2 px-3 py-2 bg-[#25252b] border-b border-white/10 shrink-0">
              <div className="flex items-center p-0.5 rounded-lg bg-black/40 border border-white/10">
                <button
                  type="button"
                  onClick={() => setCodePaneTab("preview")}
                  className={[
                    "px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition",
                    codePaneTab === "preview"
                      ? "bg-white/15 text-white"
                      : "text-white/60 hover:text-white",
                  ].join(" ")}
                >
                  <Eye className="w-3 h-3" />
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => setCodePaneTab("code")}
                  className={[
                    "px-2.5 py-1 rounded-md text-[11px] font-semibold flex items-center gap-1 cursor-pointer transition",
                    codePaneTab === "code"
                      ? "bg-white/15 text-white"
                      : "text-white/60 hover:text-white",
                  ].join(" ")}
                >
                  <Code2 className="w-3 h-3" />
                  HTML
                </button>
              </div>

              <div className="flex items-center gap-1">
                {previewHtml && (
                  <>
                    <button
                      type="button"
                      title="Recarregar preview"
                      onClick={() => setIframeKey((k) => k + 1)}
                      className="p-1.5 rounded-md hover:bg-white/10 text-white/75 hover:text-white cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      title="Copiar HTML"
                      onClick={handleCopyHtml}
                      className="p-1.5 rounded-md hover:bg-white/10 text-white/75 hover:text-white cursor-pointer"
                    >
                      {copiedCode ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3.5 h-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      title="Salvar em C:\Projetos"
                      onClick={handleSaveHtmlProject}
                      className="p-1.5 rounded-md hover:bg-white/10 text-white/75 hover:text-white cursor-pointer"
                    >
                      <FolderPlus className="w-3.5 h-3.5" />
                    </button>
                  </>
                )}
                {!state.sunsetCodeInstalled && (
                  <button
                    type="button"
                    onClick={() => {
                      onInstallCodeViaTerminal();
                      showToast("Abrindo Terminal: sunset code install");
                    }}
                    className="ml-1 px-2 py-1 rounded-md bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 text-[10.5px] font-semibold flex items-center gap-1 cursor-pointer"
                  >
                    <Download className="w-3 h-3" />
                    CLI
                  </button>
                )}
              </div>
            </div>

            {/* Preview / Code Body */}
            <div className="flex-1 min-h-0 relative bg-[#18181c]">
              {!previewHtml ? (
                <div className="h-full flex flex-col items-center justify-center text-center p-6 gap-2.5 text-white/55">
                  <Code2 className="w-10 h-10 text-amber-400/70" />
                  <p className="text-sm font-semibold text-white/85 m-0">
                    Sunset Code pronto
                  </p>
                  <p className="text-xs max-w-[260px] m-0 leading-relaxed">
                    Peça uma página, jogo ou app em HTML no chat para ver o preview interativo ao vivo aqui.
                  </p>
                </div>
              ) : codePaneTab === "preview" ? (
                <iframe
                  key={iframeKey}
                  title="Sunset Code Preview"
                  sandbox="allow-scripts"
                  srcDoc={previewHtml}
                  className="w-full h-full border-0 bg-white"
                />
              ) : (
                <textarea
                  value={previewHtml}
                  onChange={(e) => setPreviewHtml(e.target.value)}
                  spellCheck={false}
                  aria-label="Código HTML"
                  className="w-full h-full resize-none bg-[#18181c] text-[#e6edf3] font-mono-os text-[12px] leading-relaxed p-3 border-0 outline-none"
                />
              )}
            </div>
          </section>
        )}

        {/* 3 Barrinhas Drawer (Histórico & Planos) */}
        {drawerOpen && (
          <>
            <div
              onClick={() => setDrawerOpen(false)}
              className="absolute inset-0 bg-black/45 z-30 backdrop-blur-[1px]"
            />
            <aside
              data-testid="sunset-drawer"
              className="sun-drawer absolute inset-y-0 left-0 w-[260px] max-w-[85%] bg-[#232328] border-r border-white/10 z-40 flex flex-col shadow-2xl"
            >
              <div className="flex items-center justify-between px-3 py-2.5 border-b border-white/10">
                <span className="font-bold text-sm text-white">Histórico</span>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  aria-label="Fechar menu"
                  className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center text-white/75 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-2.5 space-y-1.5">
                <button
                  type="button"
                  onClick={() => startNewConversation("chat")}
                  className="w-full px-3 py-2 rounded-xl bg-[#ff7a1a] hover:brightness-110 active:scale-[0.98] text-[#1f1f22] text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Nova conversa
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setDrawerOpen(false);
                    handleSwitchMode("code");
                  }}
                  className="w-full px-3 py-2 rounded-xl bg-white/8 hover:bg-white/14 text-amber-300 text-xs font-semibold flex items-center justify-between cursor-pointer transition"
                >
                  <span className="flex items-center gap-1.5">
                    <Code2 className="w-3.5 h-3.5" />
                    Sunset Code
                  </span>
                  {plan !== "max" ? (
                    <Lock className="w-3.5 h-3.5 opacity-70" />
                  ) : (
                    <span className="text-[10px] text-white/50">HTML</span>
                  )}
                </button>
              </div>

              <div className="flex-1 min-h-0 overflow-y-auto px-2 pb-2 space-y-1">
                {conversations.length === 0 ? (
                  <p className="text-[11.5px] text-white/45 text-center py-6 px-3">
                    Suas conversas aparecerão aqui.
                  </p>
                ) : (
                  conversations.map((conv) => {
                    const active = conv.id === activeConvId;
                    return (
                      <div
                        key={conv.id}
                        role="button"
                        tabIndex={0}
                        onClick={() => openConversation(conv)}
                        onKeyDown={(e) => {
                          if (e.key === "Enter") openConversation(conv);
                        }}
                        className={[
                          "group w-full px-2.5 py-2 rounded-xl flex items-center gap-2 text-left cursor-pointer transition",
                          active
                            ? "bg-white/12 text-white"
                            : "hover:bg-white/7 text-white/80",
                        ].join(" ")}
                      >
                        {conv.mode === "code" ? (
                          <Code2 className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                        ) : (
                          <MessageSquare className="w-3.5 h-3.5 text-[#ffa45c] shrink-0" />
                        )}
                        <div className="flex-1 min-w-0">
                          <div className="text-xs font-medium truncate">
                            {conv.title}
                          </div>
                          <div className="text-[10px] text-white/45 flex items-center gap-1">
                            <span>{getModelDef(conv.modelId).shortName}</span>
                            <span>·</span>
                            <span>{formatRelativeTime(conv.updatedAt)}</span>
                          </div>
                        </div>
                        <button
                          type="button"
                          aria-label="Apagar conversa"
                          onClick={(e) => deleteConversation(conv.id, e)}
                          className="opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-rose-500/25 text-white/60 hover:text-rose-300 transition cursor-pointer"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    );
                  })
                )}
              </div>

              {/* Drawer Footer: Planos */}
              <div className="p-2.5 border-t border-white/10 bg-black/20">
                <button
                  type="button"
                  data-testid="sunset-open-plans-btn"
                  onClick={() => {
                    setDrawerOpen(false);
                    setPlansOpen(true);
                  }}
                  className="w-full p-2.5 rounded-xl bg-white/8 hover:bg-white/14 border border-white/10 flex items-center gap-2.5 cursor-pointer transition text-left"
                >
                  <Crown
                    className="w-4 h-4 shrink-0"
                    style={{ color: currentPlan.accent }}
                  />
                  <div className="flex-1 min-w-0">
                    <div className="text-xs font-bold text-white">
                      Plano {currentPlan.name}
                    </div>
                    <div className="text-[10.5px] text-white/55 truncate">
                      Ver planos Free, Pro e Max
                    </div>
                  </div>
                </button>
              </div>
            </aside>
          </>
        )}

        {/* Planos Modal Overlay */}
        {plansOpen && (
          <div
            data-testid="sunset-plans-modal"
            className="absolute inset-0 z-50 bg-[#202025] flex flex-col overflow-hidden sun-msg"
          >
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/10 shrink-0">
              <div className="flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-300" />
                <h2 className="text-sm font-bold text-white m-0">
                  Planos do Sunset
                </h2>
              </div>
              <button
                type="button"
                aria-label="Fechar planos"
                onClick={() => setPlansOpen(false)}
                className="w-7 h-7 rounded-md hover:bg-white/10 flex items-center justify-center text-white/75 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="@container flex-1 min-h-0 overflow-y-auto p-3.5">
              <div className="grid grid-cols-1 @[680px]:grid-cols-3 gap-3">
                {SUNSET_PLANS.map((p) => {
                  const isCurrent = p.id === plan;
                  return (
                    <div
                      key={p.id}
                      className={[
                        "rounded-2xl p-3.5 flex flex-col gap-3 border transition",
                        p.id === "max"
                          ? "bg-gradient-to-b from-amber-400/12 to-[#2b2b31] border-amber-400/45"
                          : p.id === "pro"
                            ? "bg-gradient-to-b from-[#ff7a1a]/12 to-[#2b2b31] border-[#ff7a1a]/40"
                            : "bg-[#2b2b31] border-white/10",
                      ].join(" ")}
                    >
                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-1">
                          <span className="text-base font-bold text-white">
                            {p.name}
                          </span>
                          {p.badge && (
                            <span
                              className="px-1.5 py-0.5 rounded-md text-[10px] font-bold uppercase text-[#1f1f22]"
                              style={{ backgroundColor: p.accent }}
                            >
                              {p.badge}
                            </span>
                          )}
                        </div>
                        <div className="flex items-baseline gap-0.5">
                          <span className="text-xl font-extrabold text-white">
                            {p.priceLabel}
                          </span>
                          <span className="text-[11px] text-white/55">
                            {p.period}
                          </span>
                        </div>
                        <p className="text-[11.5px] text-white/65 m-0 leading-snug">
                          {p.tagline}
                        </p>
                      </div>

                      <ul className="space-y-1.5 flex-1 m-0 p-0 list-none">
                        {p.features.map((f) => (
                          <li
                            key={f}
                            className="flex items-start gap-1.5 text-[11.5px] text-white/85 leading-snug"
                          >
                            <Check
                              className="w-3.5 h-3.5 shrink-0 mt-0.5"
                              style={{ color: p.accent }}
                            />
                            <span>{f}</span>
                          </li>
                        ))}
                      </ul>

                      <button
                        type="button"
                        disabled={isCurrent}
                        onClick={() => handleSelectPlan(p.id)}
                        className={[
                          "w-full py-2 rounded-xl text-xs font-bold transition cursor-pointer",
                          isCurrent
                            ? "bg-white/10 text-white/60 cursor-default"
                            : p.id === "max"
                              ? "bg-amber-400 hover:brightness-110 text-[#1f1f22]"
                              : p.id === "pro"
                                ? "bg-[#ff7a1a] hover:brightness-110 text-[#1f1f22]"
                                : "bg-white/15 hover:bg-white/25 text-white",
                        ].join(" ")}
                      >
                        {isCurrent ? "Plano atual" : `Ativar ${p.name}`}
                      </button>
                    </div>
                  );
                })}
              </div>
              <p className="text-[11px] text-white/45 text-center mt-3 mb-0">
                Troca instantânea dentro do ArcoOS (sem cobrança real).
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Subtle Toast */}
      {toast && (
        <div className="sun-pop-up pointer-events-none fixed sm:absolute bottom-[74px] left-1/2 -translate-x-1/2 z-[60] px-3.5 py-1.5 rounded-full bg-[#18181c]/95 border border-white/15 text-[11.5px] font-medium text-white shadow-xl whitespace-nowrap">
          {toast}
        </div>
      )}

      {/* Preserved splash intro animation */}
      {showSplash && (
        <div className="sun-splash absolute inset-0 z-[70] flex flex-col items-center justify-center gap-2.5 bg-[#2f2f34] text-[30px] font-bold text-[#ff7a1a]">
          <SunsetMascot size="lg" />
          <span>Sunset</span>
        </div>
      )}
    </div>
  );
};
