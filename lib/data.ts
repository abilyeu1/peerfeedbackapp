// Roster and assignment definitions. Edit these here and redeploy to update
// the form. Group ids must remain stable once submissions exist.

export type Group = {
  id: string;
  name: string;
  members: string[];
};

export type Assignment = {
  id: string;
  label: string;
};

export const GROUPS: Group[] = [
  { id: "A", name: "Topic A: Education Services",                members: ["Eileen Li", "Jingtao Zhang", "Nora Niu", "Yan Zheng"] },
  { id: "B", name: "Topic B: Health Services",                   members: ["Zhiyuan Wu", "Thalia Hai", "Mia Wang", "Grace Gu", "Keyu Zhou"] },
  { id: "C", name: "Topic C: Government Services for Firms",     members: ["Yijing Sun", "David Koh", "Angelica Vega", "Wenyu Lu"] },
  { id: "D", name: "Topic D: Government Services for Citizens",  members: ["Julia Contino", "Vanessa Kopp", "Yuzhen Yang", "Yutong Meng"] },
];

export const ASSIGNMENTS: Assignment[] = [
  { id: "outline",      label: "EU Policy Memo Outline (Mar 19)" },
  { id: "presentation", label: "Memo Presentation (Mar 26)" },
  { id: "final",        label: "Final Policy Memo (Apr 19)" },
  { id: "product",      label: "AI Product and Memo (Apr 30)" },
];

export function findGroup(groupId: string): Group | undefined {
  return GROUPS.find((g) => g.id === groupId);
}

export function isValidMember(groupId: string, name: string): boolean {
  const group = findGroup(groupId);
  return !!group && group.members.includes(name);
}

export function getAllStudents(): { groupId: string; groupName: string; name: string }[] {
  return GROUPS.flatMap((g) =>
    g.members.map((m) => ({ groupId: g.id, groupName: g.name, name: m }))
  );
}
