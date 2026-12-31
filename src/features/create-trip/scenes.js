import { POPULAR_DESTINATIONS } from '../../data/mockData';
import { photo } from '../landing/scenery';

const TEA_HILLS = '1580818135730-ebd11086660b';

const byId = (id) => POPULAR_DESTINATIONS.find((place) => place.id === id);
const sized = (url, width) => url.replace(/w=\d+/, `w=${width}`);

/** Words in a place name that do not identify it on their own. */
const COMMON = new Set(['north', 'south', 'valley', 'island', 'india']);
const wordsOf = (text) => text.toLowerCase().split(/[^a-z]+/).filter((word) => word.length > 2 && !COMMON.has(word));

/** Regions and kinds of place, for destinations that are not in the list by name. */
const REGIONS = [
  [['munnar', 'ooty', 'coonoor', 'darjeeling', 'tea'], () => photo(TEA_HILLS, 1000)],
  [['beach', 'coast', 'gokarna', 'varkala', 'kovalam', 'bali', 'phuket'], 'dest-goa'],
  [['himachal', 'shimla', 'kasol', 'auli', 'snow'], 'dest-manali'],
  [['rajasthan', 'jodhpur', 'jaisalmer', 'fort'], 'dest-jaipur'],
  [['kerala', 'kochi', 'backwaters', 'kumarakom'], 'dest-kerala'],
  [['kashmir', 'sonamarg', 'pahalgam'], 'dest-kashmir'],
  [['ladakh', 'leh', 'nubra'], 'dest-spiti'],
  [['maldives', 'lakshadweep', 'neil'], 'dest-andaman'],
];

/** The listed place a typed destination names, or undefined. */
export function placeFor(text = '') {
  const typed = wordsOf(text);
  if (!typed.length) return undefined;
  return (
    POPULAR_DESTINATIONS.find((place) => labelOf(place) === text) ||
    POPULAR_DESTINATIONS.find((place) => wordsOf(place.name).some((word) => typed.includes(word)))
  );
}

/** The photograph for a typed destination. Null means the mountain stays. */
export function sceneFor(text = '') {
  const typed = wordsOf(text);
  if (!typed.length) return null;
  const region = REGIONS.find(([words]) => words.some((word) => typed.includes(word)));
  if (region && typeof region[1] === 'function') return region[1]();
  const place = placeFor(text) || (region && byId(region[1]));
  return place ? sized(place.image, 1000) : null;
}

export const labelOf = (place) => `${place.name}, ${place.country}`;
export const shortName = (place) => place.name.split(/ & | /).filter((word) => !COMMON.has(word.toLowerCase()) && word !== '&').at(0) || place.name;
export const stampPhoto = (place) => (/munnar/i.test(place.name) ? photo(TEA_HILLS, 320) : sized(place.image, 320));

/** The line of the near ridge, as percentages of its box. Travellers stand on it. */
export const RIDGE = [[0, 34], [9, 20], [17, 27], [29, 9], [38, 18], [49, 6], [58, 17], [69, 10], [80, 24], [90, 13], [100, 26]];

export function heightAt(points, x) {
  const next = points.findIndex(([px]) => px >= x);
  if (next <= 0) return points[Math.max(0, next)][1];
  const [ax, ay] = points[next - 1];
  const [bx, by] = points[next];
  return ay + ((by - ay) * (x - ax)) / (bx - ax);
}

const utc = (iso) => {
  const [year, month, day] = iso.split('-').map(Number);
  return Date.UTC(year, month - 1, day);
};
export const nightsBetween = (start, end) => (start && end ? Math.max(0, Math.round((utc(end) - utc(start)) / 86400000)) : 0);
export const nightsLabel = (nights) => (nights === 0 ? 'Day trip' : `${nights} ${nights === 1 ? 'night' : 'nights'}`);
export const shortDate = (iso, withYear = false) =>
  iso
    ? new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', ...(withYear ? { year: 'numeric' } : {}), timeZone: 'UTC' }).format(utc(iso))
    : '';
