export interface Experience {
  date: string;
  title: string;
  description: string;
  tags?: string[];
  link?: string;
}

export const experiences: Experience[] = [
  {
    date: "2026.07",
    title: "Personal Portfolio & Digital Archive",
    description:
      "Designed and built a personal website with Next.js and React, bringing together selected projects, research, writing, and travel records. The site continues to evolve as a public archive of work and learning.",
    tags: ["#nextjs", "#react", "#web-design", "#personal-brand"],
  },
  {
    date: "2026.07 - 08",
    title: "International Field Research: Digital Technology in Malaysia",
    description:
      "Joined a multi-case field study of Chinese enterprises operating in Malaysia. Contributed to field-research synthesis, case-evidence organization, analytical-framework development, and report writing on operational efficiency and digital value chains.",
    tags: ["#malaysia", "#field-research", "#digitalization", "#international-business"],
    link: "https://github.com/zsy0222/malaysia-digital-technology-expansion",
  },
  {
    date: "2026 · Summer",
    title: "Brain-Computer Interface Industry Mapping",
    description:
      "Visited the Jiangsu Institute of Brain-Computer Interface and contributed to an industry study comparing eight leading companies. Examined technology routes, clinical progress, commercialization, and career pathways in this emerging field.",
    tags: ["#bci", "#frontier-technology", "#industry-research"],
  },
  {
    date: "2026 · Summer",
    title: "Age-Tech & Home-Based Elderly-Care Research",
    description:
      "Took part in research on community-based elderly care in Wuxi and smart elderly-care equipment. Structured more than 460 product records and analyzed user feedback on installation, reliability, maintenance, false alarms, and usability.",
    tags: ["#elderly-care", "#age-tech", "#product-research", "#fieldwork"],
  },
  {
    date: "2026",
    title: "Cost-Aware Quantitative Investment Strategy",
    description:
      "Developed an execution-aware quantitative research workflow covering intraday liquidity, factor construction, asynchronous holding, transaction-cost control, and backtesting. Extended the analysis with an LSTM model and independently verified the results.",
    tags: ["#quantitative-finance", "#factor-research", "#backtesting", "#lstm"],
    link: "https://github.com/zsy0222/quantitative-investment",
  },
  {
    date: "2026.06",
    title: "Campus Recycling Tracker",
    description:
      "Designed and built an AI-assisted recycling prototype, connecting visual recognition, location validation, batch management, anti-cheating checks, and reuse feedback into a traceable campus workflow.",
    tags: ["#python", "#fastapi", "#ai", "#full-stack", "#sustainability"],
    link: "https://github.com/zsy0222/LC_project",
  },
  {
    date: "2026.03",
    title: "Research: LLM-Assisted Program Analysis",
    description:
      "Joined an early research project on using large language models for formal program analysis. Worked on program slicing, fault localization, workflow design, prototype integration, controlled experiments, and evidence analysis for constrained program repair.",
    tags: ["#research", "#llm", "#program-slicing", "#fault-localization"],
  },
  {
    date: "2026.01 - 02",
    title: "Nanxing Dream Plan — Wenzhou Team Captain",
    description:
      "Led a winter social-practice team to visit Wenzhou High School for university outreach. Coordinated preparation, presentation content, and on-site teamwork while sharing university study and campus life with prospective students.",
    tags: ["#social-practice", "#team-lead", "#education"],
  },
  {
    date: "2025.09 - 2026.02",
    title: "Online Teaching Volunteer",
    description:
      "Served in rural-education programs including Shanyu Weilai and Nanyue Xuetang. Designed and taught lessons in mathematical thinking and introductory programming for children.",
    tags: ["#volunteer", "#teaching", "#programming-enlightenment"],
  },
  {
    date: "2025.10",
    title: "Student Career Development Association",
    description:
      "Joined the Industry Research Department, contributing to industry reports, enterprise research, and the translation of business observations into structured analysis.",
    tags: ["#student-organization", "#industry-research", "#business-analysis"],
  },
  {
    date: "2025.09",
    title: "Enrolled at Nanjing University",
    description:
      "Began studying in the Business Innovation Class, pursuing an interdisciplinary path across software engineering and business administration.",
    tags: ["#nanjing-university", "#software-engineering", "#business"],
  },
];
