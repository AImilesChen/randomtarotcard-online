export const categories = {
  suggestion: "Suggestion",
  bug: "Bug",
  meaning: "Card meaning",
  report: "Report or payment",
  other: "Other",
};
export const areas = {
  home: "Home",
  love: "Love Tarot",
  career: "Career Tarot",
  money: "Money Tarot",
  daily: "Daily Tarot",
  free: "Free Tarot Reading",
  generator: "Card Generator",
  three: "Three Card Tarot",
  next: "Next Step Tarot",
  six: "Six Card Tarot",
  yes: "Yes or No",
  birth: "Birth Card",
  combinations: "Card Combinations",
  spreads: "Tarot Spreads",
  meanings: "Card Meanings",
  reports: "Personal Report",
  account: "My Account",
  other: "Other",
};
export const stages = {
  new: "Received",
  working: "In progress",
  waiting: "Waiting for you",
  resolved: "Resolved",
  archived: "Closed",
};
export const priorities = ["urgent", "high", "normal", "low"];
export const kinds = {
  suggestion: "功能建议",
  bug: "使用问题",
  meaning: "牌义纠错",
  report: "报告与支付",
  other: "其他",
};
export const states = {
  new: "待查看",
  working: "处理中",
  waiting: "等待用户",
  resolved: "已解决",
  archived: "已归档",
};
export const levels = { urgent: "紧急", high: "高", normal: "普通", low: "低" };
export const contacts = {
  due: "待回复",
  answered: "已回复",
  unreachable: "未留邮箱",
  failed: "发送失败",
  pending: "发送中",
  unknown: "结果待核实",
};
export const minLength = 5,
  maxLength = 1500;
export function areaFor(path) {
  if (path.startsWith("/tarot-card-meanings/")) return "meanings";
  if (path.startsWith("/six-card-report/")) return "reports";
  return (
    {
      "/": "home",
      "/love-tarot": "love",
      "/career-tarot": "career",
      "/money-tarot": "money",
      "/daily-tarot": "daily",
      "/free-tarot-reading": "free",
      "/tarot-card-generator": "generator",
      "/three-card-tarot": "three",
      "/next-step-tarot": "next",
      "/six-card-tarot": "six",
      "/yes-no-tarot": "yes",
      "/yes-or-no-tarot": "yes",
      "/birth-tarot-card": "birth",
      "/tarot-card-combinations": "combinations",
      "/tarot-spreads": "spreads",
      "/tarot-card-meanings": "meanings",
      "/six-card-report": "reports",
      "/my-reports": "reports",
      "/my-account": "account",
    }[path] || "other"
  );
}
