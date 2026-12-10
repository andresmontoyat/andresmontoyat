// The birthday the April season celebrates. The age is worked out on the day, so it never needs a deploy.
export const BIRTH = Object.freeze({ year: 1986, month: 4, day: 16 })

export function ageOn(date, birth = BIRTH) {
  const month = date.getMonth() + 1
  const beforeBirthday = month < birth.month || (month === birth.month && date.getDate() < birth.day)
  return date.getFullYear() - birth.year - (beforeBirthday ? 1 : 0)
}
