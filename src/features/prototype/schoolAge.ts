const birthDatesKey = "cupilupi:profile-birth-dates:v1";

function profileKey(name: string) {
  return name.trim().normalize("NFD").replace(/\p{Diacritic}/gu, "").toLocaleLowerCase("sk");
}
function readBirthDates(): Record<string, string> {
  try {
    const value = JSON.parse(localStorage.getItem(birthDatesKey) ?? "{}");
    return value && typeof value === "object" && !Array.isArray(value) ? value : {};
  } catch { return {}; }
}
export function readBirthDate(name: string) {
  const birth = readBirthDates()[profileKey(name)];
  return typeof birth === "string" && getSchoolInfo(birth) ? birth : "";
}
export function saveBirthDate(name: string, value: string) {
  if (value && !getSchoolInfo(value)) return false;
  try {
    const all = readBirthDates();
    const key = profileKey(name);
    if (value) all[key] = value;
    else delete all[key];
    localStorage.setItem(birthDatesKey, JSON.stringify(all));
    return true;
  } catch { return false; }
}

export function asLocalDate(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((value, index) => String(value).padStart(index === 0 ? 4 : 2, "0")).join("-");
}

export function getSchoolInfo(value: string, today = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value) || value > asLocalDate(today)) return null;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(year, month - 1, day, 12);
  if (year < 1900 || asLocalDate(date) !== value) return null;
  const birthdayPassed = today.getMonth() + 1 > month || (today.getMonth() + 1 === month && today.getDate() >= day);
  const age = today.getFullYear() - year - Number(!birthdayPassed);
  // Standard Slovak intake: the child turns six on or before 31 August.
  const schoolYear = year + (month <= 8 ? 6 : 7);
  const reachedSchoolDate = asLocalDate(today) >= `${schoolYear}-09-01`;
  return { age, schoolYear, reachedSchoolDate };
}
