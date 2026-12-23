import * as React from "react";
import { HugeiconsIcon, type HugeiconsProps, type IconSvgElement } from "@hugeicons/react";
import {
  Alert02Icon as H_Alert02Icon,
  AlertCircleIcon as H_AlertCircleIcon,
  Analytics02Icon as H_Analytics02Icon,
  ArrowLeftIcon as H_ArrowLeftIcon,
  ArrowRightIcon as H_ArrowRightIcon,
  ArrowUpDownIcon as H_ArrowUpDownIcon,
  ArrowUpRightIcon as H_ArrowUpRightIcon,
  AwardIcon as H_AwardIcon,
  BarChartIcon as H_BarChartIcon,
  BellIcon as H_BellIcon,
  BoldIcon as H_BoldIcon,
  Building02Icon as H_Building02Icon,
  BuildingIcon as H_BuildingIcon,
  Calendar01Icon as H_Calendar01Icon,
  CalendarCheckIcon as H_CalendarCheckIcon,
  CalendarDaysIcon as H_CalendarDaysIcon,
  CalendarIcon as H_CalendarIcon,
  CalendarPlusIcon as H_CalendarPlusIcon,
  CancelCircleIcon as H_CancelCircleIcon,
  ChartLineData01Icon as H_ChartLineData01Icon,
  CheckIcon as H_CheckIcon,
  CheckmarkCircle01Icon as H_CheckmarkCircle01Icon,
  CheckmarkCircle02Icon as H_CheckmarkCircle02Icon,
  ChevronDownIcon as H_ChevronDownIcon,
  ChevronLeftIcon as H_ChevronLeftIcon,
  ChevronRightIcon as H_ChevronRightIcon,
  ChevronUpIcon as H_ChevronUpIcon,
  CircleIcon as H_CircleIcon,
  ClockIcon as H_ClockIcon,
  CodeIcon as H_CodeIcon,
  CommandIcon as H_CommandIcon,
  CookieIcon as H_CookieIcon,
  CopyIcon as H_CopyIcon,
  CreditCardIcon as H_CreditCardIcon,
  DatabaseIcon as H_DatabaseIcon,
  Delete02Icon as H_Delete02Icon,
  DotIcon as H_DotIcon,
  DownloadIcon as H_DownloadIcon,
  EditIcon as H_EditIcon,
  ExternalLinkIcon as H_ExternalLinkIcon,
  EyeIcon as H_EyeIcon,
  EyeOffIcon as H_EyeOffIcon,
  Facebook02Icon as H_Facebook02Icon,
  FileIcon as H_FileIcon,
  FileTextIcon as H_FileTextIcon,
  FileUpIcon as H_FileUpIcon,
  FilterIcon as H_FilterIcon,
  GiftIcon as H_GiftIcon,
  GithubIcon as H_GithubIcon,
  GlobeIcon as H_GlobeIcon,
  GripVerticalIcon as H_GripVerticalIcon,
  Heading02Icon as H_Heading02Icon,
  Heading03Icon as H_Heading03Icon,
  HeartIcon as H_HeartIcon,
  HelpCircleIcon as H_HelpCircleIcon,
  Image01Icon as H_Image01Icon,
  ImageIcon as H_ImageIcon,
  InfoIcon as H_InfoIcon,
  InstagramIcon as H_InstagramIcon,
  ItalicIcon as H_ItalicIcon,
  LaptopIcon as H_LaptopIcon,
  LayersIcon as H_LayersIcon,
  LayoutDashboardIcon as H_LayoutDashboardIcon,
  LayoutGridIcon as H_LayoutGridIcon,
  Link02Icon as H_Link02Icon,
  LinkIcon as H_LinkIcon,
  Linkedin02Icon as H_Linkedin02Icon,
  LinkedinIcon as H_LinkedinIcon,
  ListIcon as H_ListIcon,
  ListOrderedIcon as H_ListOrderedIcon,
  Loading03Icon as H_Loading03Icon,
  LockIcon as H_LockIcon,
  LogOutIcon as H_LogOutIcon,
  MailIcon as H_MailIcon,
  MapPinIcon as H_MapPinIcon,
  MegaphoneIcon as H_MegaphoneIcon,
  MenuIcon as H_MenuIcon,
  MessageSquareIcon as H_MessageSquareIcon,
  MicIcon as H_MicIcon,
  MinusIcon as H_MinusIcon,
  MoonIcon as H_MoonIcon,
  MoreHorizontalIcon as H_MoreHorizontalIcon,
  MoreVerticalIcon as H_MoreVerticalIcon,
  MoveRightIcon as H_MoveRightIcon,
  NetworkIcon as H_NetworkIcon,
  NewTwitterIcon as H_NewTwitterIcon,
  PanelLeftIcon as H_PanelLeftIcon,
  PencilIcon as H_PencilIcon,
  PhoneCallIcon as H_PhoneCallIcon,
  PhoneIcon as H_PhoneIcon,
  PizzaIcon as H_PizzaIcon,
  PlaneIcon as H_PlaneIcon,
  PlayCircleIcon as H_PlayCircleIcon,
  PlusIcon as H_PlusIcon,
  QrCodeIcon as H_QrCodeIcon,
  RedoIcon as H_RedoIcon,
  RefreshCwIcon as H_RefreshCwIcon,
  RocketIcon as H_RocketIcon,
  RotateCcwIcon as H_RotateCcwIcon,
  RotateCwIcon as H_RotateCwIcon,
  SaveIcon as H_SaveIcon,
  SearchIcon as H_SearchIcon,
  SendIcon as H_SendIcon,
  SettingsIcon as H_SettingsIcon,
  Share08Icon as H_Share08Icon,
  ShieldCheckIcon as H_ShieldCheckIcon,
  ShieldIcon as H_ShieldIcon,
  SkipForwardIcon as H_SkipForwardIcon,
  SlidersHorizontalIcon as H_SlidersHorizontalIcon,
  SparklesIcon as H_SparklesIcon,
  StarIcon as H_StarIcon,
  SunIcon as H_SunIcon,
  SunMediumIcon as H_SunMediumIcon,
  TagIcon as H_TagIcon,
  TagsIcon as H_TagsIcon,
  TargetIcon as H_TargetIcon,
  TicketCheckIcon as H_TicketCheckIcon,
  TicketIcon as H_TicketIcon,
  ToggleLeftIcon as H_ToggleLeftIcon,
  ToggleRightIcon as H_ToggleRightIcon,
  TrashIcon as H_TrashIcon,
  TrendingUpIcon as H_TrendingUpIcon,
  TrophyIcon as H_TrophyIcon,
  TwitterIcon as H_TwitterIcon,
  UndoIcon as H_UndoIcon,
  UploadIcon as H_UploadIcon,
  UserCircleIcon as H_UserCircleIcon,
  UserIcon as H_UserIcon,
  UserMinusIcon as H_UserMinusIcon,
  UserPlusIcon as H_UserPlusIcon,
  UsersIcon as H_UsersIcon,
  VideoIcon as H_VideoIcon,
  WalletIcon as H_WalletIcon,
  WhatsappIcon as H_WhatsappIcon,
  XIcon as H_XIcon,
  ZapIcon as H_ZapIcon,
  ZoomInIcon as H_ZoomInIcon,
  ZoomOutIcon as H_ZoomOutIcon,
} from "@hugeicons/core-free-icons";

export type LucideProps = Omit<HugeiconsProps, "icon">;
export type LucideIcon = React.ForwardRefExoticComponent<LucideProps>;

function createHugeIcon(iconData: IconSvgElement, displayName: string): LucideIcon {
  const Component = React.forwardRef<SVGSVGElement, LucideProps>(
    ({ strokeWidth = 1.75, ...props }, ref) => (
      <HugeiconsIcon ref={ref} icon={iconData} strokeWidth={strokeWidth} {...props} />
    )
  );
  Component.displayName = displayName;
  return Component;
}

export const AlertCircle = createHugeIcon(H_AlertCircleIcon, "AlertCircle");
export const AlertTriangle = createHugeIcon(H_Alert02Icon, "AlertTriangle");
export const ArrowLeft = createHugeIcon(H_ArrowLeftIcon, "ArrowLeft");
export const ArrowRight = createHugeIcon(H_ArrowRightIcon, "ArrowRight");
export const ArrowUpRight = createHugeIcon(H_ArrowUpRightIcon, "ArrowUpRight");
export const Award = createHugeIcon(H_AwardIcon, "Award");
export const BarChart = createHugeIcon(H_BarChartIcon, "BarChart");
export const BarChart3 = createHugeIcon(H_Analytics02Icon, "BarChart3");
export const Bell = createHugeIcon(H_BellIcon, "Bell");
export const Bold = createHugeIcon(H_BoldIcon, "Bold");
export const Building = createHugeIcon(H_BuildingIcon, "Building");
export const Building2 = createHugeIcon(H_Building02Icon, "Building2");
export const Calendar = createHugeIcon(H_CalendarIcon, "Calendar");
export const CalendarCheck = createHugeIcon(H_CalendarCheckIcon, "CalendarCheck");
export const CalendarDays = createHugeIcon(H_CalendarDaysIcon, "CalendarDays");
export const CalendarIcon = createHugeIcon(H_Calendar01Icon, "CalendarIcon");
export const CalendarPlus = createHugeIcon(H_CalendarPlusIcon, "CalendarPlus");
export const Check = createHugeIcon(H_CheckIcon, "Check");
export const CheckCircle = createHugeIcon(H_CheckmarkCircle01Icon, "CheckCircle");
export const CheckCircle2 = createHugeIcon(H_CheckmarkCircle02Icon, "CheckCircle2");
export const ChevronDown = createHugeIcon(H_ChevronDownIcon, "ChevronDown");
export const ChevronLeft = createHugeIcon(H_ChevronLeftIcon, "ChevronLeft");
export const ChevronRight = createHugeIcon(H_ChevronRightIcon, "ChevronRight");
export const ChevronUp = createHugeIcon(H_ChevronUpIcon, "ChevronUp");
export const ChevronsUpDown = createHugeIcon(H_ArrowUpDownIcon, "ChevronsUpDown");
export const Circle = createHugeIcon(H_CircleIcon, "Circle");
export const Clock = createHugeIcon(H_ClockIcon, "Clock");
export const Code = createHugeIcon(H_CodeIcon, "Code");
export const Command = createHugeIcon(H_CommandIcon, "Command");
export const Cookie = createHugeIcon(H_CookieIcon, "Cookie");
export const Copy = createHugeIcon(H_CopyIcon, "Copy");
export const CreditCard = createHugeIcon(H_CreditCardIcon, "CreditCard");
export const Database = createHugeIcon(H_DatabaseIcon, "Database");
export const Dot = createHugeIcon(H_DotIcon, "Dot");
export const Download = createHugeIcon(H_DownloadIcon, "Download");
export const Edit = createHugeIcon(H_EditIcon, "Edit");
export const ExternalLink = createHugeIcon(H_ExternalLinkIcon, "ExternalLink");
export const Eye = createHugeIcon(H_EyeIcon, "Eye");
export const EyeOff = createHugeIcon(H_EyeOffIcon, "EyeOff");
export const FaFacebook = createHugeIcon(H_Facebook02Icon, "FaFacebook");
export const FaLinkedin = createHugeIcon(H_Linkedin02Icon, "FaLinkedin");
export const FaWhatsapp = createHugeIcon(H_WhatsappIcon, "FaWhatsapp");
export const FaXTwitter = createHugeIcon(H_NewTwitterIcon, "FaXTwitter");
export const File = createHugeIcon(H_FileIcon, "File");
export const FileText = createHugeIcon(H_FileTextIcon, "FileText");
export const FileUp = createHugeIcon(H_FileUpIcon, "FileUp");
export const Filter = createHugeIcon(H_FilterIcon, "Filter");
export const Gift = createHugeIcon(H_GiftIcon, "Gift");
export const Github = createHugeIcon(H_GithubIcon, "Github");
export const Globe = createHugeIcon(H_GlobeIcon, "Globe");
export const GripVertical = createHugeIcon(H_GripVerticalIcon, "GripVertical");
export const Heading2 = createHugeIcon(H_Heading02Icon, "Heading2");
export const Heading3 = createHugeIcon(H_Heading03Icon, "Heading3");
export const Heart = createHugeIcon(H_HeartIcon, "Heart");
export const HelpCircle = createHugeIcon(H_HelpCircleIcon, "HelpCircle");
export const Image = createHugeIcon(H_ImageIcon, "Image");
export const ImageIcon = createHugeIcon(H_Image01Icon, "ImageIcon");
export const Info = createHugeIcon(H_InfoIcon, "Info");
export const Instagram = createHugeIcon(H_InstagramIcon, "Instagram");
export const Italic = createHugeIcon(H_ItalicIcon, "Italic");
export const Laptop = createHugeIcon(H_LaptopIcon, "Laptop");
export const Layers = createHugeIcon(H_LayersIcon, "Layers");
export const LayoutDashboard = createHugeIcon(H_LayoutDashboardIcon, "LayoutDashboard");
export const LayoutGrid = createHugeIcon(H_LayoutGridIcon, "LayoutGrid");
export const LineChart = createHugeIcon(H_ChartLineData01Icon, "LineChart");
export const Link = createHugeIcon(H_LinkIcon, "Link");
export const Link2 = createHugeIcon(H_Link02Icon, "Link2");
export const Linkedin = createHugeIcon(H_LinkedinIcon, "Linkedin");
export const List = createHugeIcon(H_ListIcon, "List");
export const ListOrdered = createHugeIcon(H_ListOrderedIcon, "ListOrdered");
export const Loader2 = createHugeIcon(H_Loading03Icon, "Loader2");
export const Lock = createHugeIcon(H_LockIcon, "Lock");
export const LogOut = createHugeIcon(H_LogOutIcon, "LogOut");
export const Mail = createHugeIcon(H_MailIcon, "Mail");
export const MapPin = createHugeIcon(H_MapPinIcon, "MapPin");
export const Megaphone = createHugeIcon(H_MegaphoneIcon, "Megaphone");
export const Menu = createHugeIcon(H_MenuIcon, "Menu");
export const MessageSquare = createHugeIcon(H_MessageSquareIcon, "MessageSquare");
export const Mic = createHugeIcon(H_MicIcon, "Mic");
export const Minus = createHugeIcon(H_MinusIcon, "Minus");
export const Moon = createHugeIcon(H_MoonIcon, "Moon");
export const MoreHorizontal = createHugeIcon(H_MoreHorizontalIcon, "MoreHorizontal");
export const MoreVertical = createHugeIcon(H_MoreVerticalIcon, "MoreVertical");
export const MoveRight = createHugeIcon(H_MoveRightIcon, "MoveRight");
export const Network = createHugeIcon(H_NetworkIcon, "Network");
export const PanelLeft = createHugeIcon(H_PanelLeftIcon, "PanelLeft");
export const Pencil = createHugeIcon(H_PencilIcon, "Pencil");
export const Phone = createHugeIcon(H_PhoneIcon, "Phone");
export const PhoneCall = createHugeIcon(H_PhoneCallIcon, "PhoneCall");
export const Pizza = createHugeIcon(H_PizzaIcon, "Pizza");
export const Plane = createHugeIcon(H_PlaneIcon, "Plane");
export const PlayCircle = createHugeIcon(H_PlayCircleIcon, "PlayCircle");
export const Plus = createHugeIcon(H_PlusIcon, "Plus");
export const QrCode = createHugeIcon(H_QrCodeIcon, "QrCode");
export const Redo = createHugeIcon(H_RedoIcon, "Redo");
export const RefreshCw = createHugeIcon(H_RefreshCwIcon, "RefreshCw");
export const Rocket = createHugeIcon(H_RocketIcon, "Rocket");
export const RotateCcw = createHugeIcon(H_RotateCcwIcon, "RotateCcw");
export const RotateCw = createHugeIcon(H_RotateCwIcon, "RotateCw");
export const Save = createHugeIcon(H_SaveIcon, "Save");
export const Search = createHugeIcon(H_SearchIcon, "Search");
export const Send = createHugeIcon(H_SendIcon, "Send");
export const Settings = createHugeIcon(H_SettingsIcon, "Settings");
export const Share2 = createHugeIcon(H_Share08Icon, "Share2");
export const Shield = createHugeIcon(H_ShieldIcon, "Shield");
export const ShieldCheck = createHugeIcon(H_ShieldCheckIcon, "ShieldCheck");
export const SkipForward = createHugeIcon(H_SkipForwardIcon, "SkipForward");
export const SlidersHorizontal = createHugeIcon(H_SlidersHorizontalIcon, "SlidersHorizontal");
export const Sparkles = createHugeIcon(H_SparklesIcon, "Sparkles");
export const Star = createHugeIcon(H_StarIcon, "Star");
export const Sun = createHugeIcon(H_SunIcon, "Sun");
export const SunMedium = createHugeIcon(H_SunMediumIcon, "SunMedium");
export const Tag = createHugeIcon(H_TagIcon, "Tag");
export const Tags = createHugeIcon(H_TagsIcon, "Tags");
export const Target = createHugeIcon(H_TargetIcon, "Target");
export const Ticket = createHugeIcon(H_TicketIcon, "Ticket");
export const TicketCheck = createHugeIcon(H_TicketCheckIcon, "TicketCheck");
export const ToggleLeft = createHugeIcon(H_ToggleLeftIcon, "ToggleLeft");
export const ToggleRight = createHugeIcon(H_ToggleRightIcon, "ToggleRight");
export const Trash = createHugeIcon(H_TrashIcon, "Trash");
export const Trash2 = createHugeIcon(H_Delete02Icon, "Trash2");
export const TrendingUp = createHugeIcon(H_TrendingUpIcon, "TrendingUp");
export const Trophy = createHugeIcon(H_TrophyIcon, "Trophy");
export const Twitter = createHugeIcon(H_TwitterIcon, "Twitter");
export const Undo = createHugeIcon(H_UndoIcon, "Undo");
export const Upload = createHugeIcon(H_UploadIcon, "Upload");
export const User = createHugeIcon(H_UserIcon, "User");
export const UserCircle = createHugeIcon(H_UserCircleIcon, "UserCircle");
export const UserMinus = createHugeIcon(H_UserMinusIcon, "UserMinus");
export const UserPlus = createHugeIcon(H_UserPlusIcon, "UserPlus");
export const Users = createHugeIcon(H_UsersIcon, "Users");
export const Video = createHugeIcon(H_VideoIcon, "Video");
export const Wallet = createHugeIcon(H_WalletIcon, "Wallet");
export const X = createHugeIcon(H_XIcon, "X");
export const XCircle = createHugeIcon(H_CancelCircleIcon, "XCircle");
export const Zap = createHugeIcon(H_ZapIcon, "Zap");
export const ZoomIn = createHugeIcon(H_ZoomInIcon, "ZoomIn");
export const ZoomOut = createHugeIcon(H_ZoomOutIcon, "ZoomOut");

export type Icon = typeof ChevronLeft;

export const Icons = {
  logo: Command,
  close: X,
  spinner: Loader2,
  chevronLeft: ChevronLeft,
  chevronRight: ChevronRight,
  trash: Trash,
  post: FileText,
  page: File,
  media: Image,
  settings: Settings,
  billing: CreditCard,
  ellipsis: MoreVertical,
  add: Plus,
  warning: AlertTriangle,
  user: User,
  arrowRight: ArrowRight,
  help: HelpCircle,
  pizza: Pizza,
  sun: SunMedium,
  moon: Moon,
  laptop: Laptop,
  messageSquare: MessageSquare,
  calendar: Calendar,
  users: Users,
  barChart: BarChart,
  mic: Mic,
  menu: Menu,
  chevronDown: ChevronDown,
  alertCircle: AlertCircle,
  mail: Mail,
  eye: Eye,
  eyeOff: EyeOff,
  gitHub: ({ ...props }: LucideProps) => (
    <svg aria-hidden="true" focusable="false" data-prefix="fab" data-icon="github" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 496 512" {...props}>
      <path fill="currentColor" d="M165.9 397.4c0 2-2.3 3.6-5.2 3.6-3.3 .3-5.6-1.3-5.6-3.6 0-2 2.3-3.6 5.2-3.6 3-.3 5.6 1.3 5.6 3.6zm-31.1-4.5c-.7 2 1.3 4.3 4.3 4.9 2.6 1 5.6 0 6.2-2s-1.3-4.3-4.3-5.2c-2.6-.7-5.5 .3-6.2 2.3zm44.2-1.7c-2.9 .7-4.9 2.6-4.6 4.9 .3 2 2.9 3.3 5.9 2.6 2.9-.7 4.9-2.6 4.6-4.6-.3-1.9-3-3.2-5.9-2.9zM244.8 8C106.1 8 0 113.3 0 252c0 110.9 69.8 205.8 169.5 239.2 12.8 2.3 17.3-5.6 17.3-12.1 0-6.2-.3-40.4-.3-61.4 0 0-70 15-84.7-29.8 0 0-11.4-29.1-27.8-36.6 0 0-22.9-15.7 1.6-15.4 0 0 24.9 2 38.6 25.8 21.9 38.6 58.6 27.5 72.9 20.9 2.3-16 8.8-27.1 16-33.7-55.9-6.2-112.3-14.3-112.3-110.5 0-27.5 7.6-41.3 23.6-58.9-2.6-6.5-11.1-33.3 2.6-67.9 20.9-6.5 69 27 69 27 20-5.6 41.5-8.5 62.8-8.5s42.8 2.9 62.8 8.5c0 0 48.1-33.6 69-27 13.7 34.7 5.2 61.4 2.6 67.9 16 17.7 25.8 31.5 25.8 58.9 0 96.5-58.9 104.2-114.8 110.5 9.2 7.9 17 22.9 17 46.4 0 33.7-.3 75.4-.3 83.6 0 6.5 4.6 14.4 17.3 12.1C428.2 457.8 496 362.9 496 252 496 113.3 383.5 8 244.8 8zM97.2 352.9c-1.3 1-1 3.3 .7 5.2 1.6 1.6 3.9 2.3 5.2 1 1.3-1 1-3.3-.7-5.2-1.6-1.6-3.9-2.3-5.2-1zm-10.8-8.1c-.7 1.3 .3 2.9 2.3 3.9 1.6 1 3.6 .7 4.3-.7 .7-1.3-.3-2.9-2.3-3.9-2-.6-3.6-.3-4.3 .7zm32.4 35.6c-1.6 1.3-1 4.3 1.3 6.2 2.3 2.3 5.2 2.6 6.5 1 1.3-1.3 .7-4.3-1.3-6.2-2.2-2.3-5.2-2.6-6.5-1zm-11.4-14.7c-1.6 1-1.6 3.6 0 5.9 1.6 2.3 4.3 3.3 5.6 2.3 1.6-1.3 1.6-3.9 0-6.2-1.4-2.3-4-3.3-5.6-2z" />
    </svg>
  ),
  twitter: Twitter,
  check: Check,
  google: ({ ...props }: LucideProps) => (
    <svg aria-hidden="true" focusable="false" role="img" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 488 512" {...props}>
      <path fill="currentColor" d="M488 261.8C488 403.3 391.1 504 248 504 110.8 504 0 393.2 0 256S110.8 8 248 8c66.8 0 123 24.5 166.3 64.9l-67.5 64.9C258.5 52.6 94.3 116.6 94.3 256c0 86.5 69.1 156.6 153.7 156.6 98.2 0 135-70.4 140.8-106.9H248v-85.3h236.1c2.3 12.7 3.9 24.9 3.9 41.4z" />
    </svg>
  ),
};

export const StellarIcon = ({ className = "h-4 w-4", ...props }: React.SVGProps<SVGSVGElement>) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    viewBox="0 0 32 26"
    fill="none"
    aria-hidden="true"
    className={className}
    {...props}
  >
    <path
      fill="currentColor"
      fillRule="evenodd"
      clipRule="evenodd"
      d="M26.8975 3.39946L23.1266 5.28446L4.91708 14.3845C4.8555 13.9237 4.82452 13.4595 4.82433 12.9948C4.82682 11.1406 5.32299 9.31916 6.2637 7.71099C7.20441 6.10282 8.55702 4.76368 10.1875 3.82621C11.8181 2.88874 13.6699 2.38547 15.5597 2.36626C17.4494 2.34704 19.3115 2.81255 20.9615 3.71666L23.1199 2.63766L23.4419 2.47646C21.4646 1.06842 19.1291 0.224162 16.6934 0.0370048C14.2577 -0.150153 11.8166 0.327075 9.64006 1.41594C7.46349 2.50481 5.63616 4.16292 4.36001 6.20702C3.08386 8.25111 2.4086 10.6016 2.40885 12.9987C2.40885 13.3297 2.42166 13.6595 2.44728 13.988C2.48315 14.4531 2.37801 14.9183 2.14507 15.3249C1.91213 15.7316 1.5618 16.0616 1.13818 16.2734L0 16.8428V19.4987L3.35093 17.823L4.4361 17.2796L5.50538 16.7453L24.702 7.14866L26.8591 6.07096L31.3177 3.84146V1.18686L26.8975 3.39946ZM31.3177 6.49985L6.59585 18.8499L4.43875 19.9302L0 22.1493V24.8026L4.40828 22.5991L8.17922 20.7141L26.4073 11.6011C26.4689 12.0649 26.4999 12.5321 26.5 12.9999C26.4988 14.8562 26.0028 16.68 25.0612 18.2901C24.1195 19.9002 22.7651 21.2407 21.1322 22.1785C19.4993 23.1162 17.6448 23.6187 15.7529 23.6359C13.8609 23.6531 11.9973 23.1845 10.3469 22.2767L10.2144 22.3456L7.87448 23.5156C9.85128 24.9236 12.1864 25.7681 14.6217 25.9557C17.057 26.1434 19.4978 25.6668 21.6744 24.5786C23.851 23.4905 25.6786 21.8332 26.9553 19.7898C28.232 17.7465 28.9081 15.3966 28.9089 12.9999C28.9089 12.6658 28.8956 12.3317 28.8704 12.0015C28.8346 11.5365 28.9396 11.0715 29.1723 10.6649C29.405 10.2582 29.7549 9.92815 30.1782 9.71605L31.3177 9.14665V6.49985Z"
    />
  </svg>
);
