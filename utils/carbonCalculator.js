const EMISSION_FACTORS = {
  transport: {
    car: 0.21,
    bus: 0.05,
    bike: 0,
    flight: 0.25
  },
  food: {
    beef: 27,
    chicken: 6.9,
    vegetarian_meal: 1.5,
    dairy: 3.2
  },
  energy: {
    electricity: 0.45,
    lpg: 2.98
  },
  waste: {
    general: 0.5,
    recycled: -0.1
  }
};

/**
 * Calculates CO2 emissions in kg.
 * @param {string} category - transport, food, energy, or waste
 * @param {string} subtype - specific activity subtype
 * @param {number} value - activity amount (km, kg, kWh, meal)
 * @returns {number} calculated CO2 in kg
 */
function calculateCO2(category, subtype, value) {
  const cat = EMISSION_FACTORS[category];
  if (!cat) return 0;
  const factor = cat[subtype];
  if (factor === undefined) return 0;
  return Number((value * factor).toFixed(3));
}

module.exports = {
  EMISSION_FACTORS,
  calculateCO2
};
