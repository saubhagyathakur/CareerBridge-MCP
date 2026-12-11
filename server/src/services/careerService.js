export function computeSkillGap(userSkills = [], requiredSkills = []) {
  const normalize = (value) => String(value).trim().toLowerCase();
  const skillSet = new Set(userSkills.map(normalize).filter(Boolean));
  const required = requiredSkills.filter(Boolean);

  const matchedSkills = required.filter((skill) =>
    skillSet.has(normalize(skill))
  );
  const missingSkills = required.filter(
    (skill) => !skillSet.has(normalize(skill))
  );
  const matchPercentage = required.length
    ? Math.round((matchedSkills.length / required.length) * 100)
    : 0;

  return {
    matchedSkills,
    missingSkills,
    matchPercentage
  };
}
