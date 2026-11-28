export type CookiePolicy =
  | 'none'
  | 'anonymous'
  | 'site_or_personal'
  | 'personal_only'
  | 'proxy';

export interface CookiePlatformMatrixItem {
  id: string;
  name: string;
  tier: string;
  cookie: CookiePolicy;
  maintDays?: string;
  note: string;
}

export interface CookieUploadLayerItem {
  id: string;
  title: string;
  who: string;
  where: string;
  when: string;
}

export interface CookieExportExtensionItem {
  id: string;
  browser: string;
  name: string;
  url: string;
}

export interface CookieErrorGuidance {
  platform: 'bilibili' | 'xiaohongshu' | 'general';
  title: string;
  summary: string;
  actions: string[];
  canUploadPersonalCookie: boolean;
}

export const COOKIE_POLICY_LABELS: Record<CookiePolicy, string> = {
  none: '通常不需要',
  anonymous: '服务端匿名即可',
  site_or_personal: '全站或个人上传',
  personal_only: '需本人账号 Cookie',
  proxy: '代理 / PO Token',
};

export const COOKIE_EFFECTIVE_SOURCE_LABELS: Record<string, string> = {
  user: '个人 Cookie 覆盖',
  admin: '管理员全站 Cookie',
  env_file: '环境变量文件',
  legacy_file: '服务端 legacy cookies.txt',
  anonymous: '仅匿名指纹',
};

export const COOKIE_EXPORT_EXTENSIONS: CookieExportExtensionItem[] = [
  {
    id: 'chrome',
    browser: 'Chrome',
    name: 'Get cookies.txt LOCALLY',
    url: 'https://chromewebstore.google.com/detail/get-cookiestxt-locally/cclelndahbckbenkjhflpdbgdldlbecc',
  },
  {
    id: 'edge',
    browser: 'Edge',
    name: 'Get cookies.txt LOCALLY',
    url: 'https://microsoftedge.microsoft.com/addons/detail/get-cookiestxt-locally/hccaplfdmgdcpbejfcabachhojndcafn',
  },
  {
    id: 'firefox',
    browser: 'Firefox',
    name: 'cookies.txt',
    url: 'https://addons.mozilla.org/zh-CN/firefox/addon/cookies-txt/',
  },
];

export const COOKIE_PLATFORM_MATRIX: CookiePlatformMatrixItem[] = [
  {
    id: 'bilibili',
    name: '哔哩哔哩',
    tier: '已验证',
    cookie: 'site_or_personal',
    maintDays: '2～8 周',
    note: '云机房 HTTP 412：管理员全站 Cookie 或个人上传；大会员专享须用有权限的账号导出。',
  },
  {
    id: 'xhs',
    name: '小红书',
    tier: '接入中',
    cookie: 'site_or_personal',
    maintDays: '约 1～4 周',
    note: '分享链需含 xsec_token；风控 461 场景需含 web_session 的 Cookie，可与 B 站合并同一 cookies.txt。',
  },
  {
    id: 'douyin',
    name: '抖音',
    tier: '已验证',
    cookie: 'anonymous',
    maintDays: '—',
    note: '公开视频通常自动匿名指纹即可；极个别需登录时再考虑个人 Cookie（同文件多域名）。',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    tier: '已验证',
    cookie: 'proxy',
    maintDays: '—',
    note: '公开片靠代理 + PO Token，一般不上传 Cookie；年龄验证/私有片才可能需登录 Cookie。',
  },
  {
    id: 'weibo',
    name: '微博',
    tier: '已验证',
    cookie: 'anonymous',
    note: '多数公开博文视频无需配置。',
  },
  {
    id: 'iqiyi',
    name: '爱奇艺',
    tier: '接入中',
    cookie: 'personal_only',
    note: '会员/地区限制无法靠全站 Cookie 通用绕过，需对应账号权限。',
  },
  {
    id: 'member',
    name: '各平台会员专享',
    tier: '通用',
    cookie: 'personal_only',
    note: '用本人有权观看的账号导出，走右上角头像「解析 Cookie（个人）」；勿把高权限账号作全站默认。',
  },
];

export const COOKIE_UPLOAD_LAYERS: CookieUploadLayerItem[] = [
  {
    id: 'site',
    title: '管理员 · 全站 Cookie',
    who: 'IT / 管理员',
    where: '视频管理后台 → Cookie 管理',
    when: 'B 站 412、小红书 461 等全员解析失败时，上传一次即可（Chrome / Edge / Firefox 导出均可）。',
  },
  {
    id: 'user',
    title: '个人 · Cookie 覆盖',
    who: '已登录用户',
    where: '右上角头像 → 解析 Cookie（个人）',
    when: '大会员专享、仅自己账号能看的视频；优先于全站配置，仅影响本人解析。',
  },
  {
    id: 'local',
    title: '本机 · 读浏览器（仅开发）',
    who: '本地运行后端的开发者',
    where: '链接解析区 → 展开「本机浏览器 Cookie」勾选',
    when: '仅当后端与浏览器在同一台电脑时生效；线上服务器部署无效。',
  },
];

export const COOKIE_MAINTENANCE_HINT =
  'Cookie 无固定到期日：B 站常见数周、小红书可能更短。管理台「全站文件更新时间」为上次上传时间，并非有效期。建议每月或出现 412/461/登录过期时重新导出覆盖。';

export function getCookieErrorGuidance(
  errorCode?: string,
  message?: string,
): CookieErrorGuidance | null {
  const code = String(errorCode || '').trim().toLowerCase();
  const msg = String(message || '').trim();
  const lowMsg = msg.toLowerCase();

  if (!code && !msg) {
    return null;
  }

  // 1. 小红书风控 461 / Cookie 失效
  const isXhsCookie =
    code === 'xhs_cookie' ||
    /461|web_session|小红书.*(?:cookie|风控|登录)|风控验证/i.test(msg);
  if (isXhsCookie) {
    return {
      platform: 'xiaohongshu',
      title: '小红书触发风控校验（HTTP 461）',
      summary:
        '服务端已尝试匿名指纹解析，但当前请求仍被平台拦截或需要有效登录态（web_session）。',
      actions: [
        '在浏览器打开 xiaohongshu.com 并登录，随机浏览一条可播放的视频笔记后再导出 Netscape 格式 cookies.txt（须含 web_session）。',
        '点击下方「配置个人 Cookie」上传文件（可与 B 站 Cookie 合并在同一份 .txt 中），或联系管理员更新全站 Cookie。',
        '确认输入的是 App「分享 → 复制链接」得到的完整 https 链接（含 xsec_token）。',
      ],
      canUploadPersonalCookie: true,
    };
  }

  // 2. 小红书短链 / 残片 / 缺 xsec_token
  const isXhsShare =
    code === 'xhs_share' ||
    /xsec_token|xhslink|小红书.*(?:完整|分享链接|短链|残片)/i.test(msg);
  if (isXhsShare) {
    return {
      platform: 'xiaohongshu',
      title: '小红书分享链接不完整或缺少校验参数',
      summary:
        '小红书链接需包含完整笔记路径与 xsec_token 参数；仅粘贴短链、口令残片或缺少参数会导致解析失败。',
      actions: [
        '在小红书 App 打开目标视频笔记，点击「分享 → 复制链接」，粘贴完整内容或包含 explore/笔记ID 与 xsec_token 的 https 链接。',
        '若从网页端复制，请确保地址栏 URL 保留完整查询参数后再重新解析。',
      ],
      canUploadPersonalCookie: false,
    };
  }

  // 3. B 站 412 反爬校验 / 登录态缺失
  const isBilibili412 =
    code === 'bilibili_412' ||
    ((/412|precondition failed/.test(lowMsg) || code === 'needs_login' || code === 'needs_cookie') &&
      (/b站|bilibili|buvid|大会员/.test(lowMsg) || code === 'bilibili_412'));
  if (isBilibili412) {
    return {
      platform: 'bilibili',
      title: '哔哩哔哩触发反爬或登录态校验（HTTP 412）',
      summary:
        '云机房 IP 或当前匿名指纹被 B 站拦截，或该视频属于大会员专享 / 仅登录可见内容。',
      actions: [
        '打开 bilibili.com（普通公开视频可直接重试；大会员或充电专属内容请先登录有观看权限的账号）。',
        '使用扩展 Get cookies.txt LOCALLY 导出 Netscape 格式 cookies.txt。',
        '点击下方「配置个人 Cookie」上传文件（个人配置优先于全站，仅服务本人），或联系管理员更新全站 Cookie。',
      ],
      canUploadPersonalCookie: true,
    };
  }

  // 4. 其他通用登录 / Cookie / 风控校验
  const isGeneralCookieError = [
    'needs_cookie',
    'needs_login',
    'douyin_cookie',
    'login_or_ip',
    'bot_ip',
  ].includes(code);
  if (isGeneralCookieError) {
    const isDouyin = code === 'douyin_cookie' || msg.includes('抖音');
    const isBot = code === 'bot_ip';
    return {
      platform: 'general',
      title: isDouyin
        ? '抖音需要浏览器会话 Cookie'
        : isBot
          ? '当前网络触发人机校验'
          : '目标视频需要登录态或有效 Cookie',
      summary: isBot
        ? '当前出口网络被目标平台判定为异常流量，通常上传有效站点 Cookie 或切换网络可恢复。'
        : '该视频可能为会员专享、仅登录可见，或服务端需要有效的平台会话 Cookie 才能提取媒体流。',
      actions: [
        '在浏览器登录对应平台后，使用扩展 Get cookies.txt LOCALLY 导出 Netscape 格式 cookies.txt。',
        '点击下方「配置个人 Cookie」上传文件；若在本地电脑运行后端，也可展开上方本机浏览器选项直接读取。',
      ],
      canUploadPersonalCookie: true,
    };
  }

  return null;
}
