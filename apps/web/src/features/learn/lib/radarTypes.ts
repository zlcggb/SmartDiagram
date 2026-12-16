export type DailyIssueItemRole = 'featured' | 'runner_up' | 'list';

export interface DailyIssueUseCase {
  title: string;
  scenario: string;
  workflow: string;
  outcome: string;
}

export interface DailyIssueItem {
  rank: number;
  repo_key: string;
  name: string;
  repo_url: string;
  category: string;
  language: string;
  total_stars: number;
  daily_stars_gain: number | null;
  gain_metric_label: string;
  gain_verified: boolean;
  one_liner: string;
  what_it_is: string;
  solves: string;
  try_scenario: string;
  highlights: string[];
  use_cases: DailyIssueUseCase[];
  ai_import_prompt: string;
  case_output_prompt: string;
  cover_image_url: string | null;
  cover_image_prompt: string;
  role: DailyIssueItemRole;
}

export interface RadarCapabilities {
  can_generate_issue: boolean;
  can_generate_item_image: boolean;
  can_import_issue: boolean;
  auto_scheduler_enabled: boolean;
  image_model: string;
}

export interface GenerateDailyIssuePayload {
  issue_date?: string;
  force?: boolean;
  generate_images_count?: number;
  focus_topics?: string[];
}

export interface RadarGenerateStreamEvent {
  type: 'stage' | 'done' | 'error';
  stage?: string;
  percent?: number;
  message?: string;
  issue?: DailyIssueDetail;
  stats?: Record<string, number>;
}

export interface DailyIssueSummary {
  id: string;
  issue_date: string;
  title: string;
  subtitle: string;
  source_mode: string;
  item_count: number;
  featured_repo_key: string;
  featured_name: string;
  featured_one_liner: string;
  featured_gain_label: string;
  created_at: string;
}

export interface DailyIssueDetail {
  id: string;
  issue_date: string;
  title: string;
  subtitle: string;
  summary: string;
  methodology_note: string;
  source_mode: string;
  featured_repo_key: string;
  runner_up_repo_keys: string[];
  items: DailyIssueItem[];
  featured_item: DailyIssueItem | null;
  runner_up_items: DailyIssueItem[];
  created_at: string;
  updated_at: string;
}

export interface ProjectShareItem {
  id: string;
  title: string;
  one_liner: string;
  project_url: string;
  category: string;
  tags: string[];
  why_recommend: string;
  repo_full_name: string;
  author_name: string;
  author_avatar_url: string | null;
  likes_count: number;
  liked_by_me: boolean;
  can_delete: boolean;
  pinned: boolean;
  created_at: string;
}

export interface DesktopRadarSummary {
  latest_issue: DailyIssueSummary | null;
  featured_item: DailyIssueItem | null;
  recent_shares: ProjectShareItem[];
  total_shares: number;
}

export interface CreateProjectSharePayload {
  title: string;
  one_liner: string;
  project_url: string;
  category?: string;
  tags?: string[];
  why_recommend?: string;
}

export function hasAsciiControlChar(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code < 0x20 || code === 0x7f) {
      return true;
    }
  }
  return false;
}

/**
 * 校验外部链接是否为安全的 http:// 或 https:// 地址，拒绝 javascript:/data:/相对路径等不安全协议。
 */
export function isSafeHttpUrl(url: string): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  // 拒绝含 ASCII 控制字符的构造 URL
  if (hasAsciiControlChar(trimmed)) return false;
  if (!/^https?:\/\//i.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return (parsed.protocol === 'http:' || parsed.protocol === 'https:') && Boolean(parsed.hostname);
  } catch {
    return false;
  }
}
