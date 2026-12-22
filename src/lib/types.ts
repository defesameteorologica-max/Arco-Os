export type WallpaperName =
  | "Paisagem"
  | "Preto"
  | "Aurora"
  | "Entardecer"
  | "Floresta"
  | "Grafite";

export type LiveWallpaperId =
  | "aurora-viva"
  | "ondas-sunset"
  | "cosmos"
  | "synthwave"
  | "oceano"
  | "floresta-viva";

export type LiveWallpaperSpeed = "lento" | "normal" | "rapido";

export type IconKey =
  | "pasta"
  | "nota"
  | "term"
  | "calc"
  | "ajuste"
  | "sunset"
  | "web"
  | "loja"
  | "tinta"
  | "cobra"
  | "velha"
  | "memo"
  | "dado"
  | "cal"
  | "cron"
  | "tarefa"
  | "senha"
  | "conv"
  | "mundo"
  | "mon"
  | "livewall"
  | "sungit";

export interface TodoItem {
  t: string;
  d: boolean;
}

export interface SunsetActionBadge {
  label: string;
  type: string;
}

export type SunsetPlanId = "free" | "pro" | "max";

export type SunsetModelId =
  | "sonnet-4.9"
  | "opus-5.5"
  | "sonnet-5.4"
  | "astra-6.0"
  | "opus-5.6"
  | "astra-6.3";

export type SunsetEffort = "low" | "medium" | "high" | "max";

export interface SunsetMessage {
  role: "eu" | "ia";
  text: string;
  modelId?: SunsetModelId;
  effort?: SunsetEffort;
  htmlCode?: string;
  actions?: SunsetActionBadge[];
  error?: boolean;
  retryPrompt?: string;
}

export interface SunsetConversation {
  id: string;
  title: string;
  mode: "chat" | "code";
  modelId: SunsetModelId;
  effort: SunsetEffort;
  messages: Array<{
    role: "eu" | "ia";
    text: string;
    modelId?: SunsetModelId;
    effort?: SunsetEffort;
    htmlCode?: string;
  }>;
  updatedAt: number;
}

export interface OSState {
  user: string;
  email: string;
  apelido?: string;
  dark: boolean;
  wall: WallpaperName;
  liveWallpaper?: LiveWallpaperId | null;
  liveWallSpeed?: LiveWallpaperSpeed;
  acc?: string;
  v: number;
  sysm?: number;
  pins: boolean;
  noanim?: boolean;
  sec?: boolean;
  quebrado?: boolean;
  sunfav?: number;
  sungitfav?: number;
  sungitapp?: number;
  inst: string[];
  files: Record<string, Record<string, string>>;
  fix?: string[];
  todo?: TodoItem[];
  fav?: Array<[string, string]>;
  nav?: string[];
  sunset?: Array<[string, string]>;
  sunsetPlan?: SunsetPlanId;
  sunsetModel?: SunsetModelId;
  sunsetEffort?: SunsetEffort;
  sunsetConversations?: SunsetConversation[];
  sunsetCodeInstalled?: boolean;
  sunsetPlugins?: string[];
  sunsetActivePlugins?: string[];
  recCobra?: number;
  velhaX?: number;
  velhaO?: number;
}

export interface OpenWindow {
  id: string;
  title: string;
  icon: IconKey;
  appId: string;
  x: number;
  y: number;
  width: number;
  height: number;
  zIndex: number;
  hidden: boolean;
  maximized: boolean;
  closing?: boolean;
  payload?: Record<string, unknown>;
}

export interface AppCatalogEntry {
  id: string;
  nome: string;
  ico: IconKey;
  cat: "Utilitários" | "Criatividade" | "Jogos" | "Produtividade";
  desc: string;
  mb: number;
  oculto?: boolean;
}

export interface ChromeDownload {
  id: string;
  filename: string;
  source: string;
  appId?: string;
  totalMb: number;
  downloadedMb: number;
  speedMbPerSec: number;
  status: "downloading" | "paused" | "completed" | "cancelled";
  startedAt: number;
  completedAt?: number;
}

export interface OSAction {
  type:
    | "open_app"
    | "create_note"
    | "add_task"
    | "toggle_task"
    | "delete_task"
    | "set_theme"
    | "set_wallpaper"
    | "set_accent"
    | "update_settings"
    | "set_timer"
    | "set_nickname"
    | "close_window"
    | "minimize_window"
    | "maximize_window"
    | "focus_window"
    | "write_file"
    | "delete_file"
    | "rename_file"
    | "create_folder"
    | "delete_folder"
    | "open_file"
    | "install_app"
    | "uninstall_app"
    | "open_url"
    | "add_favorite"
    | "set_sunset_prefs"
    | "run_terminal_command"
    | "restart_os";
  payload: Record<string, string | number | boolean>;
  label: string;
}
