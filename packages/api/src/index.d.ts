/**
 * @hocus/api: Official TypeScript definitions for Hocus Extensions.
 *
 * At runtime this module is provided natively by the Hocus runtime and
 * rendered with Hocus's native UI. Always keep `@hocus/api` external when
 * bundling extensions.
 */

// ---------------------------------------------------------------------------
// Core JSX / Element Primitives (self-contained, React-compatible)
// ---------------------------------------------------------------------------

export type Key = string | number;

export interface HocusElement<P = any, T = any> {
  type: T;
  props: P;
  key: Key | null;
}

export type HocusNode =
  | HocusElement
  | string
  | number
  | boolean
  | null
  | undefined
  | Iterable<HocusNode>;

export type FunctionComponent<P = {}> = (props: P & { children?: HocusNode }) => HocusNode;

export interface LaunchProps<
  TArguments extends Record<string, string> = Record<string, string>,
  TDraftValues extends Record<string, unknown> = Record<string, unknown>,
  TLaunchContext extends Record<string, unknown> = Record<string, unknown>,
> {
  /** Command arguments declared in `hocus.json`. */
  arguments: TArguments;
  /** How the command was invoked. */
  launchType: LaunchType;
  /** Optional fallback text passed from root search. */
  fallbackText?: string;
  /** Restored draft form values when `enableDrafts` is active. */
  draftValues?: TDraftValues;
  /** Optional launch context passed by another command or deep link. */
  launchContext?: TLaunchContext;
}

export enum LaunchType {
  UserInitiated = "userInitiated",
  Background = "background",
}

export enum PopToRootType {
  Default = "default",
  Immediate = "immediate",
  Suspended = "suspended",
}

// ---------------------------------------------------------------------------
// Colors, Icons, Images, and Keyboard Shortcuts
// ---------------------------------------------------------------------------

/**
 * Semantic colors that automatically adapt to Hocus's active Liquid Glass theme
 * (dark, light, and high-contrast variants).
 */
export enum Color {
  Blue = "hocus-blue",
  Green = "hocus-green",
  Magenta = "hocus-magenta",
  Orange = "hocus-orange",
  Purple = "hocus-purple",
  Red = "hocus-red",
  Yellow = "hocus-yellow",
  PrimaryText = "hocus-primary-text",
  SecondaryText = "hocus-secondary-text",
}

export namespace Color {
  export interface Dynamic {
    light: string;
    dark: string;
    adjustContrast?: boolean;
  }

  /** Accepts a semantic `Color`, hex/CSS color string, or light/dark dynamic color pair. */
  export type ColorLike = Color | string | Dynamic;
}

/**
 * Built-in vector icons rendered crisply at every DPI by Hocus's native renderer.
 */
export enum Icon {
  AddPerson = "add-person",
  Airplane = "airplane",
  Alarm = "alarm",
  AppWindow = "app-window",
  AppWindowGrid2x2 = "app-window-grid-2x2",
  AppWindowList = "app-window-list",
  ArrowClockwise = "arrow-clockwise",
  ArrowCounterClockwise = "arrow-counter-clockwise",
  ArrowDown = "arrow-down",
  ArrowLeft = "arrow-left",
  ArrowNe = "arrow-ne",
  ArrowRight = "arrow-right",
  ArrowUp = "arrow-up",
  AtSymbol = "at-symbol",
  BankNote = "bank-note",
  BarChart = "bar-chart",
  Battery = "battery",
  Bell = "bell",
  BellDisabled = "bell-disabled",
  Bolt = "bolt",
  Book = "book",
  Bookmark = "bookmark",
  Box = "box",
  Brush = "brush",
  Bug = "bug",
  Building = "building",
  BulletPoints = "bullet-points",
  Calculator = "calculator",
  Calendar = "calendar",
  Camera = "camera",
  Check = "check",
  CheckCircle = "check-circle",
  Checkmark = "checkmark",
  ChevronDown = "chevron-down",
  ChevronLeft = "chevron-left",
  ChevronRight = "chevron-right",
  ChevronUp = "chevron-up",
  Circle = "circle",
  CircleProgress = "circle-progress",
  CircleProgress25 = "circle-progress-25",
  CircleProgress50 = "circle-progress-50",
  CircleProgress75 = "circle-progress-75",
  CircleProgress100 = "circle-progress-100",
  Clipboard = "clipboard",
  Clock = "clock",
  Cloud = "cloud",
  Code = "code",
  CodeBlock = "code-block",
  Cog = "cog",
  Coins = "coins",
  CommandSymbol = "command-symbol",
  Compass = "compass",
  ComputerChip = "computer-chip",
  CopyClipboard = "copy-clipboard",
  CreditCard = "credit-card",
  Crown = "crown",
  Desktop = "desktop",
  Document = "document",
  Dot = "dot",
  Download = "download",
  EditShape = "edit-shape",
  Ellipsis = "ellipsis",
  Envelope = "envelope",
  ExclamationMark = "exclamation-mark",
  Exclamationmark = "exclamation-mark",
  Eye = "eye",
  EyeDisabled = "eye-disabled",
  Filter = "filter",
  Finder = "finder",
  Fingerprint = "fingerprint",
  Flag = "flag",
  Folder = "folder",
  Gear = "gear",
  Gift = "gift",
  Globe = "globe",
  Hammer = "hammer",
  HardDrive = "hard-drive",
  Hashtag = "hashtag",
  Heart = "heart",
  House = "house",
  Image = "image",
  Important = "important",
  Info = "info",
  Key = "key",
  Layers = "layers",
  Leaf = "leaf",
  LightBulb = "light-bulb",
  Link = "link",
  List = "list",
  Lock = "lock",
  LockUnlocked = "lock-unlocked",
  Logout = "logout",
  MagnifyingGlass = "magnifying-glass",
  Map = "map",
  Megaphone = "megaphone",
  MemoryChip = "memory-chip",
  Message = "message",
  Microphone = "microphone",
  Minus = "minus",
  MinusCircle = "minus-circle",
  Monitor = "monitor",
  Moon = "moon",
  Music = "music",
  Network = "network",
  NewDocument = "new-document",
  NewFolder = "new-folder",
  Paperclip = "paperclip",
  Pause = "pause",
  Pencil = "pencil",
  Person = "person",
  PersonCircle = "person-circle",
  Pin = "pin",
  Play = "play",
  Plug = "plug",
  Plus = "plus",
  PlusCircle = "plus-circle",
  Power = "power",
  Print = "print",
  QuestionMark = "question-mark",
  QuestionMarkCircle = "question-mark-circle",
  QuoteBlock = "quote-block",
  Receipt = "receipt",
  Redo = "redo",
  Repeat = "repeat",
  Reply = "reply",
  Rocket = "rocket",
  RotateAntiClockwise = "rotate-anti-clockwise",
  RotateClockwise = "rotate-clockwise",
  SaveDocument = "save-document",
  Shield = "shield",
  Sidebar = "sidebar",
  Snippets = "snippets",
  Speaker = "speaker",
  Star = "star",
  StarCircle = "star-circle",
  StarDisabled = "star-disabled",
  Stars = "stars",
  Stop = "stop",
  Sun = "sun",
  Switch = "switch",
  Tag = "tag",
  Terminal = "terminal",
  Text = "text",
  TextDocument = "text-document",
  Trash = "trash",
  Tray = "tray",
  Trophy = "trophy",
  TwoPeople = "two-people",
  Undo = "undo",
  Upload = "upload",
  Video = "video",
  Wand = "wand",
  Warning = "warning",
  Wifi = "wifi",
  Window = "window",
  WrenchScrewdriver = "wrench-screwdriver",
  XMarkCircle = "xmark-circle",
  Xmark = "xmark",
}

/**
 * Image descriptors accepted by icons, thumbnails, and grid items.
 */
export namespace Image {
  export enum Mask {
    Circle = "circle",
    RoundedRectangle = "roundedRectangle",
  }

  /** Relative asset path, remote URL (subject to `permissions.network`), `file://`, or `data:` URI. */
  export type Asset = string;

  export type Source = Asset | { light: Asset; dark: Asset };

  export interface ImageObject {
    source: Source;
    fallback?: Source;
    mask?: Mask;
    tintColor?: Color.ColorLike | null;
  }

  export interface FileIcon {
    fileIcon: string;
  }

  export type ImageLike = Icon | Source | ImageObject | FileIcon;
}

/**
 * Keyboard shortcut definitions for actions.
 */
export namespace Keyboard {
  export type KeyModifier = "cmd" | "ctrl" | "opt" | "shift";

  export type KeyEquivalent =
    | "a" | "b" | "c" | "d" | "e" | "f" | "g" | "h" | "i" | "j" | "k" | "l" | "m"
    | "n" | "o" | "p" | "q" | "r" | "s" | "t" | "u" | "v" | "w" | "x" | "y" | "z"
    | "0" | "1" | "2" | "3" | "4" | "5" | "6" | "7" | "8" | "9"
    | "." | "," | ";" | "=" | "+" | "-" | "[" | "]" | "{" | "}" | "«" | "»"
    | "(" | ")" | "/" | "\\" | "'" | "`" | "§" | "^" | "@" | "$"
    | "return" | "delete" | "deleteForward" | "tab"
    | "arrowUp" | "arrowDown" | "arrowLeft" | "arrowRight"
    | "pageUp" | "pageDown" | "home" | "end" | "space" | "escape" | "enter" | "backspace";

  export interface Shortcut {
    modifiers: KeyModifier[];
    key: KeyEquivalent;
  }

  export namespace Shortcut {
    /** Cross-platform semantic shortcuts resolved by Hocus. */
    export const Common: {
      readonly Copy: Shortcut;
      readonly CopyName: Shortcut;
      readonly CopyPath: Shortcut;
      readonly Edit: Shortcut;
      readonly New: Shortcut;
      readonly Open: Shortcut;
      readonly OpenWith: Shortcut;
      readonly Pin: Shortcut;
      readonly Refresh: Shortcut;
      readonly Remove: Shortcut;
      readonly RemoveAll: Shortcut;
      readonly ToggleQuickLook: Shortcut;
    };
  }
}

// ---------------------------------------------------------------------------
// Actions & ActionPanel
// ---------------------------------------------------------------------------

export namespace Action {
  export enum Style {
    Regular = "regular",
    Destructive = "destructive",
  }

  export interface Props {
    /** Label shown in the Action Panel and footer primary button. */
    title: string;
    /** Optional icon displayed next to the title. */
    icon?: Image.ImageLike | null;
    /** Keyboard chord that triggers this action directly. */
    shortcut?: Keyboard.Shortcut;
    /** Visual style (`Regular` or `Destructive`). */
    style?: Style;
    /** Auto-focus this action when opening the Action Panel. */
    autoFocus?: boolean;
    /** Callback invoked when the action is triggered. */
    onAction: () => void | Promise<void>;
  }

  export interface OpenInBrowserProps {
    title?: string;
    url: string;
    icon?: Image.ImageLike | null;
    shortcut?: Keyboard.Shortcut;
    onOpen?: (url: string) => void;
  }

  export interface CopyToClipboardProps {
    title?: string;
    content: string | number;
    icon?: Image.ImageLike | null;
    shortcut?: Keyboard.Shortcut;
    concealed?: boolean;
    onCopy?: (content: string | number) => void;
  }

  export interface PasteProps {
    title?: string;
    content: string | number;
    icon?: Image.ImageLike | null;
    shortcut?: Keyboard.Shortcut;
    onPaste?: (content: string | number) => void;
  }

  export interface OpenProps {
    title?: string;
    target: string;
    application?: string | Application;
    icon?: Image.ImageLike | null;
    shortcut?: Keyboard.Shortcut;
    onOpen?: (target: string) => void;
  }

  export interface ShowInFinderProps {
    title?: string;
    path: string;
    icon?: Image.ImageLike | null;
    shortcut?: Keyboard.Shortcut;
    onShow?: (path: string) => void;
  }

  export interface PushProps {
    title: string;
    target: HocusNode;
    icon?: Image.ImageLike | null;
    shortcut?: Keyboard.Shortcut;
    onPush?: () => void;
  }

  export interface SubmitFormProps<TValues = Record<string, any>> {
    title?: string;
    icon?: Image.ImageLike | null;
    shortcut?: Keyboard.Shortcut;
    onSubmit: (values: TValues) => boolean | void | Promise<boolean | void>;
  }

  export interface TrashProps {
    title?: string;
    paths: string | string[];
    shortcut?: Keyboard.Shortcut;
    onTrash?: (paths: string | string[]) => void;
  }
}

export interface ActionComponent extends FunctionComponent<Action.Props> {
  Style: typeof Action.Style;
  OpenInBrowser: FunctionComponent<Action.OpenInBrowserProps>;
  CopyToClipboard: FunctionComponent<Action.CopyToClipboardProps>;
  Paste: FunctionComponent<Action.PasteProps>;
  Open: FunctionComponent<Action.OpenProps>;
  ShowInFinder: FunctionComponent<Action.ShowInFinderProps>;
  Push: FunctionComponent<Action.PushProps>;
  SubmitForm: <TValues = Record<string, any>>(
    props: Action.SubmitFormProps<TValues>,
  ) => HocusNode;
  Trash: FunctionComponent<Action.TrashProps>;
}

/** Interactive action triggered via Enter, shortcut chord, or the Action Panel (`Cmd+K`). */
export const Action: ActionComponent;

export namespace ActionPanel {
  export interface Props {
    title?: string;
    children?: HocusNode;
  }

  export interface SectionProps {
    title?: string;
    children?: HocusNode;
  }

  export interface SubmenuProps {
    title: string;
    icon?: Image.ImageLike | null;
    shortcut?: Keyboard.Shortcut;
    isLoading?: boolean;
    onOpen?: () => void;
    children?: HocusNode;
  }
}

export interface ActionPanelComponent extends FunctionComponent<ActionPanel.Props> {
  Section: FunctionComponent<ActionPanel.SectionProps>;
  Submenu: FunctionComponent<ActionPanel.SubmenuProps>;
}

/** Container grouping actions for a List item, Grid item, Detail view, or Form. */
export const ActionPanel: ActionPanelComponent;

// ---------------------------------------------------------------------------
// Shared Metadata Types (used by Detail and List.Item.Detail)
// ---------------------------------------------------------------------------

export namespace Metadata {
  export interface Props {
    children?: HocusNode;
  }

  export interface LabelProps {
    title: string;
    text?: string | { value: string; color?: Color.ColorLike };
    icon?: Image.ImageLike | null;
  }

  export interface LinkProps {
    title: string;
    text: string;
    target: string;
  }

  export interface TagListProps {
    title: string;
    children?: HocusNode;
  }

  export interface TagListItemProps {
    text?: string;
    color?: Color.ColorLike;
    icon?: Image.ImageLike | null;
    onAction?: () => void;
  }

  export interface SeparatorProps {}
}

export interface MetadataComponent extends FunctionComponent<Metadata.Props> {
  Label: FunctionComponent<Metadata.LabelProps>;
  Link: FunctionComponent<Metadata.LinkProps>;
  TagList: FunctionComponent<Metadata.TagListProps> & {
    Item: FunctionComponent<Metadata.TagListItemProps>;
  };
  Separator: FunctionComponent<Metadata.SeparatorProps>;
}

// ---------------------------------------------------------------------------
// List Component
// ---------------------------------------------------------------------------

export namespace List {
  export interface Props {
    /** Show a loading indicator along the search bar. */
    isLoading?: boolean;
    /** Split the list with a right-hand detail preview pane. */
    isShowingDetail?: boolean;
    /** Enable built-in fuzzy filtering (`true`) or handle filtering via `onSearchTextChange` (`false`). */
    filtering?: boolean | { keepSectionOrder: boolean };
    /** Controlled search input text. */
    searchText?: string;
    /** Placeholder shown inside the search bar. */
    searchBarPlaceholder?: string;
    /** Optional dropdown rendered on the right edge of the search bar. */
    searchBarAccessory?: HocusNode;
    /** Header title when navigated into a sub-view. */
    navigationTitle?: string;
    /** Throttle `onSearchTextChange` events for remote API queries. */
    throttle?: boolean;
    /** Controlled selected item ID. */
    selectedItemId?: string;
    /** Actions displayed when the list is empty. */
    actions?: HocusNode;
    onSearchTextChange?: (text: string) => void;
    onSelectionChange?: (id: string | null) => void;
    children?: HocusNode;
  }

  export interface SectionProps {
    title?: string;
    subtitle?: string;
    children?: HocusNode;
  }

  export interface ItemProps {
    id?: string;
    title: string;
    subtitle?: string;
    icon?: Image.ImageLike | null;
    keywords?: string[];
    accessories?: Item.Accessory[];
    detail?: HocusNode;
    actions?: HocusNode;
  }

  export namespace Item {
    export interface Accessory {
      text?: string | { value: string | null | undefined; color?: Color.ColorLike } | null;
      tag?:
        | string
        | Date
        | { value: string | Date | null | undefined; color?: Color.ColorLike }
        | null;
      date?: Date | { value: Date; color?: Color.ColorLike } | null;
      icon?: Image.ImageLike | null;
      tooltip?: string | null;
    }

    export interface DetailProps {
      isLoading?: boolean;
      markdown?: string | null;
      metadata?: HocusNode;
    }
  }

  export interface DropdownProps {
    tooltip: string;
    id?: string;
    value?: string;
    defaultValue?: string;
    placeholder?: string;
    isLoading?: boolean;
    filtering?: boolean;
    storeValue?: boolean;
    onChange?: (newValue: string) => void;
    children?: HocusNode;
  }

  export interface DropdownItemProps {
    title: string;
    value: string;
    icon?: Image.ImageLike | null;
    keywords?: string[];
  }

  export interface DropdownSectionProps {
    title?: string;
    children?: HocusNode;
  }

  export interface EmptyViewProps {
    title?: string;
    description?: string;
    icon?: Image.ImageLike | null;
    actions?: HocusNode;
  }
}

export interface ListComponent extends FunctionComponent<List.Props> {
  Section: FunctionComponent<List.SectionProps>;
  Item: FunctionComponent<List.ItemProps> & {
    Detail: FunctionComponent<List.Item.DetailProps> & {
      Metadata: MetadataComponent;
    };
  };
  Dropdown: FunctionComponent<List.DropdownProps> & {
    Item: FunctionComponent<List.DropdownItemProps>;
    Section: FunctionComponent<List.DropdownSectionProps>;
  };
  EmptyView: FunctionComponent<List.EmptyViewProps>;
}

/** Searchable list view rendered natively with virtualized rows. */
export const List: ListComponent;

// ---------------------------------------------------------------------------
// Grid Component
// ---------------------------------------------------------------------------

export namespace Grid {
  export enum Inset {
    Small = "small",
    Medium = "medium",
    Large = "large",
  }

  export enum Fit {
    Contain = "contain",
    Fill = "fill",
  }

  export type AspectRatio = "1" | "3/2" | "2/3" | "4/3" | "3/4" | "16/9" | "9/16";

  export interface Props {
    columns?: number;
    aspectRatio?: AspectRatio;
    fit?: Fit;
    inset?: Inset;
    isLoading?: boolean;
    filtering?: boolean | { keepSectionOrder: boolean };
    searchText?: string;
    searchBarPlaceholder?: string;
    searchBarAccessory?: HocusNode;
    navigationTitle?: string;
    throttle?: boolean;
    selectedItemId?: string;
    actions?: HocusNode;
    onSearchTextChange?: (text: string) => void;
    onSelectionChange?: (id: string | null) => void;
    children?: HocusNode;
  }

  export interface SectionProps {
    title?: string;
    subtitle?: string;
    columns?: number;
    aspectRatio?: AspectRatio;
    fit?: Fit;
    inset?: Inset;
    children?: HocusNode;
  }

  export type ItemContent =
    | Image.ImageLike
    | { color: Color.ColorLike }
    | { value: Image.ImageLike | { color: Color.ColorLike }; tooltip?: string };

  export interface ItemProps {
    id?: string;
    content: ItemContent;
    title?: string;
    subtitle?: string;
    keywords?: string[];
    accessory?: { icon?: Image.ImageLike | null; tooltip?: string | null };
    actions?: HocusNode;
  }
}

export interface GridComponent extends FunctionComponent<Grid.Props> {
  Inset: typeof Grid.Inset;
  Fit: typeof Grid.Fit;
  Section: FunctionComponent<Grid.SectionProps>;
  Item: FunctionComponent<Grid.ItemProps>;
  Dropdown: FunctionComponent<List.DropdownProps> & {
    Item: FunctionComponent<List.DropdownItemProps>;
    Section: FunctionComponent<List.DropdownSectionProps>;
  };
  EmptyView: FunctionComponent<List.EmptyViewProps>;
}

/** Visual multi-column grid view for colors, icons, images, and media. */
export const Grid: GridComponent;

// ---------------------------------------------------------------------------
// Detail Component
// ---------------------------------------------------------------------------

export namespace Detail {
  export interface Props {
    /** Markdown document rendered natively in Hocus. */
    markdown?: string | null;
    /** Show a loading indicator in the navigation header. */
    isLoading?: boolean;
    /** Title displayed in the navigation bar. */
    navigationTitle?: string;
    /** Optional right-hand `<Detail.Metadata>` panel. */
    metadata?: HocusNode;
    /** Actions available via Enter or the Action Panel. */
    actions?: HocusNode;
  }
}

export interface DetailComponent extends FunctionComponent<Detail.Props> {
  Metadata: MetadataComponent;
}

/** Rich Markdown + structured metadata detail view. */
export const Detail: DetailComponent;

// ---------------------------------------------------------------------------
// Form Component
// ---------------------------------------------------------------------------

export namespace Form {
  export type Value = string | number | boolean | string[] | Date | null | undefined;
  export type Values = Record<string, any>;

  export interface Props {
    isLoading?: boolean;
    navigationTitle?: string;
    enableDrafts?: boolean;
    actions?: HocusNode;
    searchBarAccessory?: HocusNode;
    children?: HocusNode;
  }

  export interface ItemProps<T> {
    id: string;
    title?: string;
    info?: string;
    error?: string;
    value?: T;
    defaultValue?: T;
    autoFocus?: boolean;
    storeValue?: boolean;
    onChange?: (newValue: T) => void;
    onBlur?: (event: { target: { id: string; value?: T } }) => void;
    onFocus?: (event: { target: { id: string; value?: T } }) => void;
  }

  export interface TextFieldProps extends ItemProps<string> {
    placeholder?: string;
  }

  export interface PasswordFieldProps extends ItemProps<string> {
    placeholder?: string;
  }

  export interface TextAreaProps extends ItemProps<string> {
    placeholder?: string;
    enableMarkdown?: boolean;
  }

  export interface CheckboxProps extends ItemProps<boolean> {
    label: string;
  }

  export interface DatePickerProps extends ItemProps<Date | null> {
    min?: Date;
    max?: Date;
    type?: DatePickerType;
  }

  export enum DatePickerType {
    DateTime = "dateTime",
    Date = "date",
  }

  export interface DropdownProps extends ItemProps<string> {
    placeholder?: string;
    isLoading?: boolean;
    filtering?: boolean;
    tooltip?: string;
    children?: HocusNode;
  }

  export interface DropdownItemProps {
    value: string;
    title: string;
    icon?: Image.ImageLike | null;
    keywords?: string[];
  }

  export interface DropdownSectionProps {
    title?: string;
    children?: HocusNode;
  }

  export interface TagPickerProps extends ItemProps<string[]> {
    placeholder?: string;
    children?: HocusNode;
  }

  export interface TagPickerItemProps {
    value: string;
    title: string;
    icon?: Image.ImageLike | null;
  }

  export interface FilePickerProps extends ItemProps<string[]> {
    allowMultipleSelection?: boolean;
    canChooseDirectories?: boolean;
    canChooseFiles?: boolean;
    showHiddenFiles?: boolean;
  }

  export interface DescriptionProps {
    title?: string;
    text: string;
  }

  export interface LinkAccessoryProps {
    target: string;
    text: string;
  }

  export interface SeparatorProps {}
}

export interface FormComponent extends FunctionComponent<Form.Props> {
  TextField: FunctionComponent<Form.TextFieldProps>;
  PasswordField: FunctionComponent<Form.PasswordFieldProps>;
  TextArea: FunctionComponent<Form.TextAreaProps>;
  Checkbox: FunctionComponent<Form.CheckboxProps>;
  DatePicker: FunctionComponent<Form.DatePickerProps> & {
    Type: typeof Form.DatePickerType;
  };
  Dropdown: FunctionComponent<Form.DropdownProps> & {
    Item: FunctionComponent<Form.DropdownItemProps>;
    Section: FunctionComponent<Form.DropdownSectionProps>;
  };
  TagPicker: FunctionComponent<Form.TagPickerProps> & {
    Item: FunctionComponent<Form.TagPickerItemProps>;
  };
  FilePicker: FunctionComponent<Form.FilePickerProps>;
  Separator: FunctionComponent<Form.SeparatorProps>;
  Description: FunctionComponent<Form.DescriptionProps>;
  LinkAccessory: FunctionComponent<Form.LinkAccessoryProps>;
}

/** Structured keyboard-first input form rendered natively in Hocus. */
export const Form: FormComponent;

// ---------------------------------------------------------------------------
// Toast & Alert
// ---------------------------------------------------------------------------

export namespace Toast {
  export enum Style {
    Success = "SUCCESS",
    Failure = "FAILURE",
    Animated = "ANIMATED",
  }

  export interface ActionOptions {
    title: string;
    shortcut?: Keyboard.Shortcut;
    onAction: (toast: Toast) => void;
  }

  export interface Options {
    title: string;
    message?: string;
    style?: Style;
    primaryAction?: ActionOptions;
    secondaryAction?: ActionOptions;
  }
}

export declare class Toast {
  style: Toast.Style;
  title: string;
  message?: string;
  primaryAction?: Toast.ActionOptions;
  secondaryAction?: Toast.ActionOptions;
  constructor(options: Toast.Options);
  show(): Promise<void>;
  hide(): Promise<void>;
}

export namespace Alert {
  export enum ActionStyle {
    Default = "default",
    Destructive = "destructive",
    Cancel = "cancel",
  }

  export interface ActionOptions {
    title: string;
    style?: ActionStyle;
    onAction?: () => void | Promise<void>;
  }

  export interface Options {
    title: string;
    message?: string;
    icon?: Image.ImageLike | null;
    primaryAction?: ActionOptions;
    dismissAction?: ActionOptions;
    rememberUserChoice?: boolean;
  }
}

/** Display a non-blocking status toast at the bottom of the Hocus window. */
export function showToast(options: Toast.Options): Promise<Toast>;
export function showToast(style: Toast.Style, title: string, message?: string): Promise<Toast>;

/** Show a brief floating HUD pill and optionally close the main Hocus window. */
export function showHUD(
  title: string,
  options?: { clearRootSearch?: boolean; popToRootType?: PopToRootType },
): Promise<void>;

/** Present a native confirmation dialog and resolve `true` if the user confirmed. */
export function confirmAlert(options: Alert.Options): Promise<boolean>;

// ---------------------------------------------------------------------------
// Navigation
// ---------------------------------------------------------------------------

export interface Navigation {
  /** Push a new view onto the Hocus navigation stack. */
  push: (node: HocusNode) => void;
  /** Pop the current view from the navigation stack. */
  pop: () => void;
}

/** Hook returning `{ push, pop }` to navigate between extension views. */
export function useNavigation(): Navigation;

/**
 * Whether the view is on screen. Hocus keeps a view open while the launcher hides, so a view
 * that shows live state can read it again when this turns `true`. While hidden, `setInterval`
 * callbacks wait and each fires once when the view is shown again; `usePromise`, `useFetch`,
 * `useExec` and `useCachedPromise` read again on show by themselves.
 */
export function useVisibility(): boolean;

// ---------------------------------------------------------------------------
// Clipboard, LocalStorage, and Cache
// ---------------------------------------------------------------------------

export namespace Clipboard {
  export interface Content {
    text?: string;
    html?: string;
    file?: string;
  }

  export interface CopyOptions {
    /** Hint clipboard managers not to persist this sensitive value. */
    concealed?: boolean;
  }

  export interface ReadResult {
    text: string;
    html?: string;
    file?: string;
  }

  /** Copy text, HTML, or a file path to the OS clipboard. Requires `permissions.clipboard: true`. */
  export function copy(content: string | number | Content, options?: CopyOptions): Promise<void>;
  /** Paste content into the previously frontmost application. Requires `permissions.clipboard: true`. */
  export function paste(content: string | number | Content): Promise<void>;
  /** Read plain text from the OS clipboard. Requires `permissions.clipboard: true`. */
  export function readText(options?: { offset?: number }): Promise<string | undefined>;
  /** Read structured content from the OS clipboard. Requires `permissions.clipboard: true`. */
  export function read(options?: { offset?: number }): Promise<ReadResult>;
  /** Clear the OS clipboard. Requires `permissions.clipboard: true`. */
  export function clear(): Promise<void>;
}

export namespace LocalStorage {
  export type Value = string | number | boolean;
  export type Values = Record<string, Value>;

  /** Read a persisted key from the extension's namespaced SQLite store. */
  export function getItem<T extends Value = Value>(key: string): Promise<T | undefined>;
  /** Write a value to the extension's namespaced SQLite store. */
  export function setItem(key: string, value: Value): Promise<void>;
  /** Delete a single key from the extension's SQLite store. */
  export function removeItem(key: string): Promise<void>;
  /** Retrieve all stored key/value pairs for this extension. */
  export function allItems<T extends Values = Values>(): Promise<T>;
  /** Remove all keys stored by this extension. */
  export function clear(): Promise<void>;
}

export namespace Cache {
  export interface Options {
    /** Optional sub-namespace within this extension's cache. */
    namespace?: string;
    /** Maximum cache capacity in bytes (default: 10 MB). */
    capacity?: number;
  }

  export type Subscriber = (key: string | undefined, data: string | undefined) => void;
  export type Subscription = () => void;
}

/**
 * Synchronous LRU cache backed by Hocus's namespaced SQLite database.
 * Ideal for instant initial render before fresh network data resolves.
 */
export declare class Cache {
  readonly storageDirectory: string;
  readonly isEmpty: boolean;
  constructor(options?: Cache.Options);
  get(key: string): string | undefined;
  has(key: string): boolean;
  set(key: string, data: string): void;
  remove(key: string): boolean;
  clear(options?: { notifySubscribers?: boolean }): void;
  subscribe(subscriber: Cache.Subscriber): Cache.Subscription;
}

// ---------------------------------------------------------------------------
// Environment & Preferences
// ---------------------------------------------------------------------------

export interface Environment {
  /** Extension slug from `hocus.json` (`id`). */
  readonly extensionName: string;
  /** Currently executing command `name` from `hocus.json`. */
  readonly commandName: string;
  /** Command execution mode. */
  readonly commandMode: "view" | "no-view" | "menu-bar";
  /** Private writable data directory always accessible to this extension. */
  readonly supportPath: string;
  /** Read-only path to the extension's `assets/` directory. */
  readonly assetsPath: string;
  /** Active UI appearance in Hocus. */
  readonly appearance: "dark" | "light";
  /** `true` when loaded from local development source rather than a published bundle. */
  readonly isDevelopment: boolean;
  /** Host operating system platform. */
  readonly platform: "macos" | "windows" | "linux";
  /** Running Hocus application version string. */
  readonly hocusVersion: string;
  /** How the command was launched. */
  readonly launchType: LaunchType;
}

/** Runtime metadata for the currently executing extension command. */
export const environment: Environment;

/**
 * Returns user-configured preference values declared in `hocus.json`.
 * Password preferences are transparently resolved from the OS Keychain when
 * `permissions.secrets: true` is granted.
 */
export function getPreferenceValues<T extends Record<string, any> = Record<string, any>>(): T;

/** Open Hocus's built-in Preferences view focused on this extension. */
export function openExtensionPreferences(): Promise<void>;

// ---------------------------------------------------------------------------
// System & Window APIs
// ---------------------------------------------------------------------------

export interface Application {
  name: string;
  path: string;
  bundleId?: string;
}

/** Open a URL or file path with the default (or specified) application. Requires `permissions.system: true`. */
export function open(target: string, application?: string | Application): Promise<void>;

/** Reveal a file or folder in Finder / Explorer / file manager. Requires `permissions.system: true`. */
export function showInFinder(path: string): Promise<void>;

/** Close the main Hocus launcher window. */
export function closeMainWindow(options?: {
  clearRootSearch?: boolean;
  popToRootType?: PopToRootType;
}): Promise<void>;

/** Reset navigation back to the root Hocus search screen. */
export function popToRoot(options?: { clearSearchBar?: boolean }): Promise<void>;

/** Read the currently selected text in the frontmost application. Requires `permissions.system: true`. */
export function getSelectedText(): Promise<string>;

/** Return metadata for the application that was frontmost before Hocus opened. Requires `permissions.system: true`. */
export function getFrontmostApplication(): Promise<Application>;

/** List installed applications on the host system. Requires `permissions.system: true`. */
export function getApplications(path?: string): Promise<Application[]>;

// ---------------------------------------------------------------------------
// AI Host API
// ---------------------------------------------------------------------------

export namespace AI {
  export type Model = string;

  export interface AskOptions {
    /** Optional model identifier override; defaults to the user's configured Hocus AI model. */
    model?: Model;
    /** Sampling creativity (`0` to `2`). */
    creativity?: "none" | "low" | "medium" | "high" | "maximum" | number;
    /** Optional system instruction. */
    systemPrompt?: string;
    /** Abort signal to cancel an in-flight request. */
    signal?: AbortSignal;
  }

  /**
   * Send a prompt to the user's configured Hocus AI provider.
   * Requires `permissions.ai: true` in `hocus.json`.
   */
  export function ask(prompt: string, options?: AskOptions): Promise<string>;
}

// ---------------------------------------------------------------------------
// Sandboxed Process Execution & Filesystem APIs
// ---------------------------------------------------------------------------

export interface ExecOptions {
  /** Working directory (must fall within allowed `fs_read` or `supportPath`). */
  cwd?: string;
  /** Additional environment variables merged into a sanitized env. */
  env?: Record<string, string>;
  /** Optional text delivered to the process's `stdin`. */
  input?: string;
  /** Execution timeout in milliseconds (default: 15000). */
  timeoutMs?: number;
  /**
   * Start the program and return at once, leaving it running (a keep-awake `caffeinate`, a
   * server). No output is read and `timeoutMs` does not apply; the result carries its `pid`.
   */
  detached?: boolean;
}

export interface ExecResult {
  stdout: string;
  stderr: string;
  exitCode: number;
  /** The process id, for `detached` runs. */
  pid?: number;
}

/**
 * Execute an allowlisted CLI binary via strict binary allowlist (no shell interpolation).
 * The `binary` name must be listed in `permissions.exec` inside `hocus.json`.
 */
export function exec(
  binary: string,
  args?: string[],
  options?: ExecOptions,
): Promise<ExecResult>;

export namespace fs {
  export interface DirEntry {
    name: string;
    isFile: boolean;
    isDirectory: boolean;
    isSymlink: boolean;
  }

  export interface FileStat {
    size: number;
    isFile: boolean;
    isDirectory: boolean;
    modifiedAtMs: number;
  }

  /** Read a UTF-8 text file within `permissions.fs_read` or `environment.supportPath`. */
  export function readTextFile(path: string): Promise<string>;
  /** Write a UTF-8 text file within `permissions.fs_write` or `environment.supportPath`. */
  export function writeTextFile(path: string, content: string): Promise<void>;
  /** List directory entries within `permissions.fs_read` or `environment.supportPath`. */
  export function readDir(path: string): Promise<DirEntry[]>;
  /** Check whether a path exists within allowed prefixes. */
  export function exists(path: string): Promise<boolean>;
  /** Return size and timestamp metadata for a file within allowed prefixes. */
  export function stat(path: string): Promise<FileStat>;
  /** Create a directory (recursively) within `permissions.fs_write` or `environment.supportPath`. */
  export function mkdir(path: string): Promise<void>;
  /** Delete a file or empty directory within `permissions.fs_write` or `environment.supportPath`. */
  export function remove(path: string): Promise<void>;
}

// ---------------------------------------------------------------------------
// Manifest Schema Types (helpful for tooling & extensions)
// ---------------------------------------------------------------------------

export interface HocusPermissions {
  network?: string[];
  exec?: string[];
  fs_read?: string[];
  fs_write?: string[];
  clipboard?: boolean;
  secrets?: boolean;
  ai?: boolean;
  system?: boolean;
}

export interface HocusPreference {
  name: string;
  title: string;
  description?: string;
  kind: "textfield" | "password" | "checkbox" | "dropdown";
  required?: boolean;
  placeholder?: string;
  default?: string | boolean;
  data?: Array<{ title: string; value: string }>;
}

export interface HocusCommand {
  name: string;
  title: string;
  subtitle?: string;
  description?: string;
  mode: "view" | "no-view" | "menu-bar";
  entry: string;
  keywords?: string[];
}

export interface HocusAttribution {
  original_author: string;
  original_repo: string;
  original_license: string;
}

export interface HocusManifest {
  schema_version: 1;
  id: string;
  name: string;
  version: string;
  description: string;
  author: string;
  license: string;
  icon: string;
  categories?: string[];
  keywords?: string[];
  platforms?: Array<"macos" | "windows" | "linux">;
  permissions?: HocusPermissions;
  preferences?: HocusPreference[];
  commands: HocusCommand[];
  attribution?: HocusAttribution;
  repository?: string;
  homepage?: string;
}
