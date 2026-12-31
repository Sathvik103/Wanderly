/** Made-up journeys for the demo, in the shape the real backend returns. */
const KM = 1080;

const journey = (id, mode, modeLabel, operator, times, minutes, fare, changes, stations, legs, extra = {}) => ({
  id, mode, modeLabel, operator,
  departureAt: times[0], arrivalAt: times[1],
  departureStation: stations[0], arrivalStation: stations[1],
  durationMinutes: minutes, transferCount: changes,
  farePerPersonINR: fare, fareStatus: 'estimated', budgetImpactIncluded: true,
  legs: legs.map(([name, from, to, start, end, length, cost]) => ({
    mode: name, departurePoint: from, arrivalPoint: to, departureAt: start, arrivalAt: end,
    durationMinutes: length, farePerPersonINR: cost, fareStatus: 'estimated',
  })),
  ...extra,
});

const drive = (id, from, to, people, settings) => {
  const { mileage, fuelPriceINR, passengers = people } = settings;
  const fuel = Math.round((KM / mileage) * 10) / 10;
  const fuelCost = Math.round(fuel * fuelPriceINR);
  const tolls = settings.tollChargesINR ?? 1450;
  const total = fuelCost + tolls + (settings.otherCostsINR || 0);
  const each = Math.round(total / passengers);
  return journey(id, 'car', 'Drive', 'Your own car', ['', ''], 1320, each, 0, [from, to], [['Car', from, to, '', '', 1320, each]], {
    distanceKm: KM, highways: ['NH12', 'NH27'], groupFareINR: total,
    vehicleCostDetails: {
      passengers, fuelLabel: settings.fuelType, fuelRequired: fuel, fuelUnit: { cng: 'kg', ev: 'kWh' }[settings.fuelType] || 'L',
      fuelPriceINR, fuelCostINR: fuelCost, tollChargesINR: tolls, otherCostsINR: settings.otherCostsINR || 0,
      totalVehicleCostINR: total, perPersonCostINR: each, tollStatus: 'estimated',
    },
  });
};

const groupPrice = (people) => (option) => ({ groupFareINR: option.farePerPersonINR * people, ...option });
const PETROL = { fuelType: 'petrol', mileage: 16, fuelPriceINR: 105, tollChargesINR: null, otherCostsINR: 0 };

/** Adds up the chosen journeys, the way the backend does after every choice. */
export function withBudget(plan) {
  const fare = (options, id) => options.find((option) => option.id === id)?.farePerPersonINR ?? 0;
  const out = fare(plan.outboundOptions, plan.selectedOutboundOptionId);
  const back = fare(plan.returnOptions, plan.selectedReturnOptionId);
  const cap = plan.perPersonBudgetINR;
  const base = 12000;
  const total = base + out + back;
  plan.budgetSummary = {
    budgetCapPerPersonINR: cap, baseTripEstimatePerPersonINR: base, localTransportPerPersonINR: 1400,
    outboundJourneyPerPersonINR: out, returnJourneyPerPersonINR: back,
    groupTransportTotalINR: (out + back + 1400) * plan.travelerCount,
    estimatedTripTotalPerPersonINR: total, remainingBudgetPerPersonINR: cap - total, overBudget: total > cap,
  };
  return plan;
}

export function buildTransport(trip, settings = PETROL) {
  const people = trip.members.length || 1;
  const here = trip.startingLocation.split(',')[0];
  const there = trip.destination.split(',')[0].split(' & ')[0];
  const [first, last] = [trip.itinerary[0].activities[0], trip.itinerary.at(-1).activities.at(-1)];
  const out = [
    journey('out-train', 'train', 'Night train and shared taxi', 'Sleeper, then a hill road', ['15:50', '11:40'], 1190, 1250, 1, [`${here} Junction`, there], [
      ['Train', `${here} Junction`, 'Guwahati', '15:50', '08:10', 980, 750], ['Shared taxi', 'Guwahati', there, '08:40', '11:40', 180, 500],
    ], { ticketFarePerPersonINR: 750, transferCostPerPersonINR: 500, transferDistanceKm: 98, fareClasses: [{ classCode: 'Sleeper', fareINR: 750 }, { classCode: '3 tier AC', fareINR: 1960 }] }),
    journey('out-flight', 'flight', 'Morning flight', 'Straight there', ['09:25', '11:05'], 100, 4200, 0, [`${here} Airport`, `${there} Airport`], [['Flight', here, there, '09:25', '11:05', 100, 4200]]),
    journey('out-bus', 'bus', 'Overnight buses', 'Two coaches, one change', ['18:00', '19:30'], 1530, 1900, 1, [`${here} bus stand`, `${there} bus stand`], [
      ['Coach', here, 'Siliguri', '18:00', '06:30', 750, 900], ['Coach', 'Siliguri', there, '07:30', '19:30', 720, 1000],
    ], { transferLocations: ['Siliguri'], waitMinutes: 60, serviceCategory: 'AC sleeper' }),
    drive('out-car', here, there, people, settings),
  ].map(groupPrice(people));
  const back = [
    journey('back-train', 'train', 'Shared taxi and night train', 'The same way home', ['13:00', '10:20'], 1280, 1250, 1, [there, `${here} Junction`], [
      ['Shared taxi', there, 'Guwahati', '13:00', '16:00', 180, 500], ['Train', 'Guwahati', `${here} Junction`, '17:30', '10:20', 1010, 750],
    ], { ticketFarePerPersonINR: 750, transferCostPerPersonINR: 500, transferDistanceKm: 98 }),
    journey('back-flight', 'flight', 'Midday flight', 'Straight home', ['11:35', '13:20'], 105, 3900, 0, [`${there} Airport`, `${here} Airport`], [['Flight', there, here, '11:35', '13:20', 105, 3900]]),
    drive('back-car', there, here, people, settings),
  ].map(groupPrice(people));

  return withBudget({
    generatedAt: new Date().toISOString(), lastUpdatedAt: new Date().toISOString(),
    origin: trip.startingLocation, destination: trip.destination, startDate: trip.startDate, endDate: trip.endDate,
    firstPlaceId: first.sourceId || first.id, lastPlaceId: last.sourceId || last.id,
    itineraryVersion: trip.itineraryMeta?.version || 0, travelerCount: people,
    perPersonBudgetINR: trip.itineraryMeta?.perPersonBudget || trip.budgetPerPerson || 0,
    outboundOptions: out, returnOptions: back,
    selectedOutboundOptionId: trip.transportationPlan?.selectedOutboundOptionId || null,
    selectedReturnOptionId: trip.transportationPlan?.selectedReturnOptionId || null,
    vehicleConfig: { ...settings, passengers: settings.passengers || people }, notes: [],
  });
}
