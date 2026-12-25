import { Course } from '../types';
import { OPEN_STUDY_RESOURCES, OpenStudyResource } from '../data/resources';

export interface ExternalSearchPortal {
  id: string;
  label: string;
  badge: string;
  url: string;
  description: string;
}

export interface LiveGitHubRepo {
  id: number;
  full_name: string;
  html_url: string;
  description: string | null;
  stargazers_count: number;
  license?: { spdx_id?: string } | null;
}

function getCourseKeywords(course: Course): string[] {
  const text = `${course.name} ${course.shortName} ${course.code}`.toLowerCase();
  if (text.includes('高数') || text.includes('高等数学') || text.includes('微积分') || text.includes('calc') || text.includes('math101')) {
    return ['高等数学', '微积分', 'calculus', '泰勒'];
  }
  if (text.includes('线代') || text.includes('线性代数') || text.includes('linalg') || text.includes('matrix')) {
    return ['线性代数', 'linear algebra', 'mit 18.06', '矩阵'];
  }
  if (text.includes('数据结构') || text.includes('算法') || text.includes('ds') || text.includes('algo') || text.includes('cs201')) {
    return ['数据结构', '算法', 'hello-algo', 'oi-wiki', 'leetcode'];
  }
  if (text.includes('概率') || text.includes('统计') || text.includes('stat') || text.includes('prob')) {
    return ['概率论', '数理统计', 'probability', '公式'];
  }
  if (text.includes('物理') || text.includes('phys') || text.includes('力学') || text.includes('电磁')) {
    return ['大学物理', '电磁', '力学', '高校攻略'];
  }
  if (text.includes('操作系统') || text.includes('os') || text.includes('cs30')) {
    return ['操作系统', 'operating system', 'cs-self-learning', '高校攻略'];
  }
  if (text.includes('网络') || text.includes('计网') || text.includes('network')) {
    return ['计算机网络', 'computer network', 'cs-self-learning'];
  }
  if (text.includes('数据库') || text.includes('sql') || text.includes('db')) {
    return ['数据库', 'sql', 'cs-self-learning'];
  }
  if (text.includes('英语') || text.includes('四级') || text.includes('六级') || text.includes('cet') || text.includes('eng')) {
    return ['大学英语', '英语真题', '阅读写作'];
  }
  if (text.includes('马原') || text.includes('毛概') || text.includes('思政') || text.includes('近现代史') || text.includes('政治')) {
    return ['期末重点', '思维导图', '背诵提纲'];
  }
  return [course.name, course.shortName];
}

export function matchCuratedResourcesForCourse(course: Course): OpenStudyResource[] {
  const kws = getCourseKeywords(course);
  const scored = OPEN_STUDY_RESOURCES.map((res) => {
    const hay = `${res.title} ${res.repo} ${res.description} ${res.category} ${res.highlights.join(' ')}`.toLowerCase();
    let score = 0;
    kws.forEach((kw) => {
      if (hay.includes(kw.toLowerCase())) score += 4;
    });
    if (res.category === '高校攻略') score += 1;
    return { res, score };
  });
  return scored
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || b.res.stars - a.res.stars)
    .map((s) => s.res);
}

export function buildCourseSearchPortals(
  course: Course,
  school: string,
  major: string,
): ExternalSearchPortal[] {
  const schoolPrefix = school.trim() ? `${school.trim()} ` : '';
  const majorHint = major.trim() ? ` ${major.trim()}` : '';
  const qBasic = `${course.name} 期末复习`;
  const qSchool = `${schoolPrefix}${course.name} 往年真题 期末`;
  const qGit = `${course.name} 笔记 OR 期末`;
  const qMooc = `${course.name}`;
  const qZhihu = `${schoolPrefix}${course.name}${majorHint} 期末怎么复习`;

  return [
    {
      id: 'bilibili',
      label: 'B 站速成与真题讲解',
      badge: '视频',
      description: `直达「${qBasic}」高赞不挂科速成与真题串讲`,
      url: `https://search.bilibili.com/all?keyword=${encodeURIComponent(qBasic)}`,
    },
    {
      id: 'github',
      label: 'GitHub 开源笔记与试卷',
      badge: '开源',
      description: `检索「${qGit}」公开仓库、LaTeX 总结与往年题`,
      url: `https://github.com/search?q=${encodeURIComponent(qGit)}&type=repositories&s=stars`,
    },
    {
      id: 'mooc',
      label: '中国大学 MOOC',
      badge: '慕课',
      description: `搜索「${qMooc}」名校精讲与配套章节测验`,
      url: `https://www.icourse163.org/search.htm?search=${encodeURIComponent(qMooc)}`,
    },
    {
      id: 'zhihu',
      label: '知乎 / 经验贴检索',
      badge: '攻略',
      description: `查找「${qZhihu}」学长学姐避坑经验`,
      url: `https://www.zhihu.com/search?type=content&q=${encodeURIComponent(qZhihu)}`,
    },
    {
      id: 'scholar',
      label: '必应学术 / 往年试卷',
      badge: '真题',
      description: `检索「${qSchool} PDF」公开历年考卷`,
      url: `https://cn.bing.com/search?q=${encodeURIComponent(`${qSchool} filetype:pdf`)}`,
    },
  ];
}

export async function searchLiveGitHubRepos(
  query: string,
  school = '',
): Promise<LiveGitHubRepo[]> {
  const q = `${school ? school + ' ' : ''}${query} 期末 OR 笔记`.trim();
  const url = `https://api.github.com/search/repositories?q=${encodeURIComponent(q)}&sort=stars&per_page=6`;
  const res = await fetch(url, {
    headers: { Accept: 'application/vnd.github+json' },
  });
  if (!res.ok) {
    throw new Error(`GitHub Search HTTP ${res.status}`);
  }
  const data = (await res.json()) as { items?: LiveGitHubRepo[] };
  return data.items ?? [];
}
