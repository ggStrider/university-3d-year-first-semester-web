import type { Event } from "@eventhub/contracts";

// Навмисно в сидах:
//  - дві події з однаковим startsAt (2026-10-19T20:00:00Z) — на них ламається
//    курсор без вторинного ключа;
//  - події в різних містах — для фільтра city;
//  - різні категорії — для фільтра category.
// Порядок тут НЕ відсортований: сортує репозиторій, а не дані.
export const EVENTS: Event[] = [
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ea0",
    title: "Джазовий квартет",
    category: "concert",
    startsAt: "2026-10-19T20:00:00Z",
    venue: { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e01", name: "Клуб «Підвал»", city: "Вінниця" },
    minPrice: { amount: 18000, currency: "UAH" },
    availableSeats: 12,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8e9f",
    title: "Симфонічний вечір",
    description: "Програма з творів Лисенка та Дворжака",
    category: "concert",
    startsAt: "2026-10-12T19:00:00Z",
    endsAt: "2026-10-12T21:30:00Z",
    venue: { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e00", name: "Філармонія", city: "Вінниця" },
    minPrice: { amount: 25000, currency: "UAH" },
    availableSeats: 143,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8eb1",
    title: "Вечір вірменської музики",
    category: "concert",
    startsAt: "2026-10-19T20:00:00Z",
    venue: { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e02", name: "Палац мистецтв", city: "Львів" },
    minPrice: { amount: 22000, currency: "UAH" },
    availableSeats: 80,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ec2",
    title: "Лускунчик",
    category: "theatre",
    startsAt: "2026-11-03T18:30:00Z",
    endsAt: "2026-11-03T21:00:00Z",
    venue: { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e03", name: "Одеська опера", city: "Одеса" },
    minPrice: { amount: 35000, currency: "UAH" },
    availableSeats: 310,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ed3",
    title: "Кубок міста з волейболу",
    category: "sport",
    startsAt: "2026-11-14T15:00:00Z",
    venue: { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e04", name: "Палац спорту", city: "Київ" },
    minPrice: { amount: 12000, currency: "UAH" },
    availableSeats: 950,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ee4",
    title: "Конференція Web Summit Ukraine",
    description: "Два дні доповідей про сучасну веброзробку",
    category: "conference",
    startsAt: "2026-11-21T09:00:00Z",
    endsAt: "2026-11-22T17:00:00Z",
    venue: { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e05", name: "Docklands", city: "Київ" },
    minPrice: { amount: 150000, currency: "UAH" },
    availableSeats: 400,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8ef5",
    title: "Фестиваль вуличної їжі",
    category: "festival",
    startsAt: "2026-12-05T11:00:00Z",
    venue: { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e06", name: "Стрийський парк", city: "Львів" },
    minPrice: { amount: 5000, currency: "UAH" },
    availableSeats: 2000,
  },
  {
    id: "018f2c1e-4a7b-7c3d-9e1f-2a5b6c7d8f06",
    title: "Новорічний джем",
    category: "concert",
    startsAt: "2026-12-30T20:00:00Z",
    venue: { id: "018f2c1e-0000-7c3d-9e1f-2a5b6c7d8e01", name: "Клуб «Підвал»", city: "Вінниця" },
    minPrice: { amount: 20000, currency: "UAH" },
    availableSeats: 0,
  },
];
