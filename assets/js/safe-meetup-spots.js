export const SAFE_MEETUP_DISTRICTS = {
  frankivskyi: {
    label: "Франківський район",
    center: { lat: 49.8036, lng: 23.9954 },
    spots: [
      { id: "victoria-gardens", name: "ТРЦ Victoria Gardens", address: "вул. Кульпарківська, 226А", lat: 49.8075, lng: 23.9786 },
      { id: "naukova-silpo-mcdonalds", name: "Сільпо / McDonald's", address: "вул. Наукова, 35А", lat: 49.8003, lng: 23.9975 },
      { id: "plyazh", name: "Аквапарк «Пляж»", address: "вул. Княгині Ольги, 114", lat: 49.8031, lng: 24.0102 },
    ],
  },
  sykhivskyi: {
    label: "Сихівський район",
    center: { lat: 49.7850, lng: 24.0383 },
    spots: [
      { id: "shuwar", name: "ТРЦ «Шувар»", address: "пр-т Червоної Калини, 36", lat: 49.7937, lng: 24.0478 },
      { id: "iskra", name: "ТЦ «Іскра»", address: "пр-т Червоної Калини, 62", lat: 49.7865, lng: 24.0545 },
      { id: "king-cross", name: "ТРЦ King Cross Leopolis", address: "с. Сокільники / межа Сихова", lat: 49.7735, lng: 24.0125 },
    ],
  },
  shevchenkivskyi: {
    label: "Шевченківський район",
    center: { lat: 49.8597, lng: 24.0261 },
    spots: [
      { id: "forum-lviv", name: "ТРЦ Forum Lviv", address: "вул. Під Дубом, 7Б", lat: 49.8499, lng: 24.0226 },
      { id: "spartak", name: "ТРЦ Spartak", address: "вул. Гетьмана Мазепи, 1Б", lat: 49.8722, lng: 24.0345 },
      { id: "auchan", name: "Ашан", address: "пр-т В. Чорновола, 16І", lat: 49.8569, lng: 24.0211 },
    ],
  },
  zaliznychnyi: {
    label: "Залізничний район",
    center: { lat: 49.8290, lng: 23.9870 },
    spots: [
      { id: "skrynya", name: "ТЦ «Скриня»", address: "вул. Городоцька, 179", lat: 49.8358, lng: 23.9935 },
      { id: "pivdennyi-silpo", name: "Сільпо / ТВК «Південний»", address: "вул. Щирецька, 36", lat: 49.8114, lng: 23.9728 },
      { id: "lviv-railway", name: "Головний залізничний вокзал", address: "пл. Двірцева, 1", lat: 49.8398, lng: 23.9945 },
    ],
  },
  lychakivskyi: {
    label: "Личаківський район",
    center: { lat: 49.8290, lng: 24.0564 },
    spots: [
      { id: "roksolana", name: "ТЦ «Роксолана»", address: "пл. Соборна, 14", lat: 49.8385, lng: 24.0338 },
      { id: "pasichna-silpo", name: "Сільпо", address: "вул. Пасічна, 93Б", lat: 49.8165, lng: 24.0721 },
      { id: "lychakiv-park", name: "Личаківський парк / вул. Личаківська, 152", address: "вул. Личаківська, 152", lat: 49.8321, lng: 24.0634 },
    ],
  },
  halytskyi: {
    label: "Галицький район",
    center: { lat: 49.8432, lng: 24.0271 },
    spots: [
      { id: "opera-house", name: "Львівський оперний театр", address: "пр-т Свободи, 28", lat: 49.8441, lng: 24.0262 },
      { id: "magnus", name: "ТЦ «Магнус»", address: "вул. Шпитальна, 1", lat: 49.8458, lng: 24.0235 },
      { id: "danilo-monument", name: "Пам'ятник Данилу Галицькому", address: "пл. Галицька", lat: 49.8396, lng: 24.0315 },
    ],
  },
};

export function getSafeMeetupSpot(districtId, spotId) {
  const district = SAFE_MEETUP_DISTRICTS[districtId];
  if (!district) return null;
  return district.spots.find((spot) => spot.id === spotId) || null;
}

if (typeof window !== "undefined") {
  window.NeighborCraftSafeMeetupSpots = { SAFE_MEETUP_DISTRICTS, getSafeMeetupSpot };
}
