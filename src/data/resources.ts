export type ResourceCategory = '高校攻略' | '算法与数据结构' | '数学基础' | '进阶拓展';

export interface OpenStudyResource {
  id: string;
  repo: string;
  title: string;
  category: ResourceCategory;
  stars: number;
  license?: string;
  description: string;
  highlights: string[];
  url: string;
  accent: 'pine' | 'amber' | 'slate' | 'brass' | 'plum';
}

// Verified via GitHub CLI (`gh repo view` / `gh search repos`)
export const OPEN_STUDY_RESOURCES: OpenStudyResource[] = [
  {
    id: 'res-zju',
    repo: 'QSCTech/zju-icicles',
    title: '浙江大学课程攻略共享计划',
    category: '高校攻略',
    stars: 41593,
    description: '国内最具影响力的高校课程资料开源仓库之一，涵盖大量公共基础课、数学物理与专业课学习经验及复习提纲。',
    highlights: ['期末复习经验', '公共基础课覆盖广', '持续社区维护'],
    url: 'https://github.com/QSCTech/zju-icicles',
    accent: 'pine',
  },
  {
    id: 'res-thu',
    repo: 'PKUanonym/REKCARC-TSC-UHT',
    title: '清华大学计算机系课程攻略',
    category: '高校攻略',
    stars: 38202,
    license: 'CC BY-SA 4.0',
    description: '系统整理清华大学计算机系多学期课程攻略、考试侧重点、学习路线与课程参考材料。',
    highlights: ['CC BY-SA 4.0', '课程路线清晰', '适合理工科对照'],
    url: 'https://github.com/PKUanonym/REKCARC-TSC-UHT',
    accent: 'plum',
  },
  {
    id: 'res-pku',
    repo: 'lib-pku/libpku',
    title: '北京大学课程资料民间整理',
    category: '高校攻略',
    stars: 34217,
    description: '汇聚北大各学院历年课堂笔记、课件与备考参考整理，查漏补缺极佳。',
    highlights: ['跨学科全面', '历年笔记沉淀', '高星开源口碑'],
    url: 'https://github.com/lib-pku/libpku',
    accent: 'amber',
  },
  {
    id: 'res-ustc',
    repo: 'USTC-Resource/USTC-Course',
    title: '中国科学技术大学课程资源',
    category: '高校攻略',
    stars: 16411,
    description: '数理基础极强的中科大课程资料合集，尤其适合强化高数、线性代数、概率论与大学物理理解。',
    highlights: ['数理硬核', '基础课扎实', '目录结构清晰'],
    url: 'https://github.com/USTC-Resource/USTC-Course',
    accent: 'slate',
  },
  {
    id: 'res-hello-algo',
    repo: 'krahets/hello-algo',
    title: '《Hello 算法》动画图解教程',
    category: '算法与数据结构',
    stars: 133588,
    description: '动画图解、一键运行的数据结构与算法教程，支持简中及 Python/C++/Java/Go 等十余种语言实现。',
    highlights: ['动画直观易懂', '多语言代码', '期末手推树图神器'],
    url: 'https://github.com/krahets/hello-algo',
    accent: 'pine',
  },
  {
    id: 'res-cs-self',
    repo: 'PKUFlyingPig/cs-self-learning',
    title: '计算机自学指南',
    category: '算法与数据结构',
    stars: 77159,
    license: 'MIT',
    description: '由北大学生发起的全球优质 CS 公开课与教材学习路线图，帮你从概念源头吃透期末重难点。',
    highlights: ['MIT 许可', '名校公开课索引', '系统化知识树'],
    url: 'https://github.com/PKUFlyingPig/cs-self-learning',
    accent: 'slate',
  },
  {
    id: 'res-oi-wiki',
    repo: 'OI-wiki/OI-wiki',
    title: 'OI Wiki 算法与数据结构百科',
    category: '算法与数据结构',
    stars: 27376,
    description: '覆盖图论、动态规划、字符串（KMP）、树与复杂度分析的权威中文 Wiki，推导严谨。',
    highlights: ['推导完备', '检索快捷', '覆盖 KMP/最短路'],
    url: 'https://github.com/OI-wiki/OI-wiki',
    accent: 'amber',
  },
  {
    id: 'res-ds-review',
    repo: 'lin20250122/data-structure-review',
    title: '数据结构期末复习手册',
    category: '算法与数据结构',
    stars: 3,
    description: '面向期末考前的浓缩复习指南，覆盖第 0–8 章核心考点与 46 道典型例题拆解。',
    highlights: ['紧贴期末考纲', '46 道例题详解', '考前速通'],
    url: 'https://github.com/lin20250122/data-structure-review',
    accent: 'brass',
  },
  {
    id: 'res-linalg-zlotus',
    repo: 'zlotus/notes-linear-algebra',
    title: '线性代数中文精华笔记',
    category: '数学基础',
    stars: 4334,
    description: '广受好评的线性代数结构化笔记，从几何直观出发串联行列式、秩、特征值与正交对角化。',
    highlights: ['直觉清晰', '结构化排版', '适合考前串讲'],
    url: 'https://github.com/zlotus/notes-linear-algebra',
    accent: 'slate',
  },
  {
    id: 'res-mit-linalg',
    repo: 'apachecn/mit-18.06-linalg-notes',
    title: 'MIT 18.06 线性代数笔记',
    category: '数学基础',
    stars: 2322,
    description: 'Gilbert Strang 经典线性代数课程中文笔记整理，补齐特征空间、奇异值分解等深层理解。',
    highlights: ['经典课程配套', '概念通透', '双语术语对照'],
    url: 'https://github.com/apachecn/mit-18.06-linalg-notes',
    accent: 'pine',
  },
  {
    id: 'res-calc-julian',
    repo: 'julianShi/math-calculus',
    title: '高等数学学习笔记',
    category: '数学基础',
    stars: 15,
    license: 'MIT',
    description: '精简实用的高等数学梳理仓库，适合结合本校教材对照极限、微分与积分公式。',
    highlights: ['MIT 许可', '轻量清晰', '便于自查'],
    url: 'https://github.com/julianShi/math-calculus',
    accent: 'brass',
  },
  {
    id: 'res-pumpkin',
    repo: 'datawhalechina/pumpkin-book',
    title: '《南瓜书》公式详细推导',
    category: '进阶拓展',
    stars: 26217,
    description: '以推导见长的数学与概率统计补充读物，帮你练就从概率分布到矩阵微积分的硬核推演习惯。',
    highlights: ['步骤零跳跃', '概率与线代衔接', 'Datawhale 精品'],
    url: 'https://github.com/datawhalechina/pumpkin-book',
    accent: 'amber',
  },
];
