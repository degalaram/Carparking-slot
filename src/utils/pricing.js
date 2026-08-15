export const SERVICE_FEE_RATE = 0.05;
export const TAX_RATE = 0.18;

export const HOURLY_RATES = {
  'two-wheeler': 25,
  'four-wheeler': 50,
  both: 50
};

const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;

export const normalizeVehicleType = (vehicleType = '') => {
  const normalized = String(vehicleType).trim().toLowerCase();

  if (normalized.includes('two') || normalized.includes('bike') || normalized.includes('scooter')) {
    return 'two-wheeler';
  }

  return normalized === 'both' ? 'both' : 'four-wheeler';
};

export const getHourlyRate = (vehicleType, hourlyRate) => {
  const explicitRate = Number(hourlyRate);
  if (Number.isFinite(explicitRate) && explicitRate > 0) return explicitRate;

  return HOURLY_RATES[normalizeVehicleType(vehicleType)] || HOURLY_RATES['four-wheeler'];
};

export const getTimeCategory = (dateTime) => {
  const date = dateTime instanceof Date
    ? dateTime
    : dateTime?.date && dateTime?.time
      ? new Date(`${dateTime.date}T${dateTime.time}`)
      : new Date(dateTime);
  const hour = date.getHours();

  if ((hour >= 8 && hour < 10) || (hour >= 17 && hour < 20)) return 'peak';
  if (hour >= 20 || hour < 8) return 'offPeak';
  return 'normal';
};

export const getTimeMultiplier = (category) => ({
  peak: 1.5,
  normal: 1,
  offPeak: 0.8
}[category] || 1);

export const calculateParkingPrice = ({
  vehicleType,
  durationInMinutes,
  startDateTime,
  hourlyRate,
  applyDiscounts = true
}) => {
  const actualMinutes = Math.max(0, Math.round(Number(durationInMinutes) || 0));
  const resolvedHourlyRate = getHourlyRate(vehicleType, hourlyRate);
  const timeCategory = getTimeCategory(startDateTime);
  const timeMultiplier = getTimeMultiplier(timeCategory);
  const baseCost = (resolvedHourlyRate / 60) * actualMinutes;
  const timeAdjustedCost = baseCost * timeMultiplier;

  const discounts = [];
  if (applyDiscounts) {
    const date = startDateTime instanceof Date ? startDateTime : new Date(startDateTime);
    const durationHours = actualMinutes / 60;

    if (date.getHours() < 8) {
      discounts.push({
        id: 'early-bird',
        name: 'Early Bird Discount',
        description: 'Book before 8 AM',
        percentage: 15
      });
    }
    if (durationHours >= 6) {
      discounts.push({
        id: 'long-duration',
        name: 'Long Duration Discount',
        description: '6+ hours booking',
        percentage: 20
      });
    }
    if (date.getDay() === 0 || date.getDay() === 6) {
      discounts.push({
        id: 'weekend-special',
        name: 'Weekend Special',
        description: 'Weekend bookings',
        percentage: 10
      });
    }
    if (date.getHours() >= 20 || date.getHours() < 8) {
      discounts.push({
        id: 'off-peak',
        name: 'Off-Peak Hours',
        description: 'After 8 PM or before 8 AM',
        percentage: 25
      });
    }
  }

  const discountPercentage = Math.min(
    50,
    discounts.reduce((total, discount) => total + discount.percentage, 0)
  );
  const discountAmount = (timeAdjustedCost * discountPercentage) / 100;
  const subtotal = Math.max(0, timeAdjustedCost - discountAmount);
  const serviceFee = subtotal * SERVICE_FEE_RATE;
  const taxes = (subtotal + serviceFee) * TAX_RATE;
  const totalCost = subtotal + serviceFee + taxes;

  return {
    baseRate: resolvedHourlyRate,
    baseCost: roundMoney(baseCost),
    timeCategory,
    timeMultiplier,
    timeAdjustedCost: roundMoney(timeAdjustedCost),
    applicableDiscounts: discounts,
    totalDiscountPercentage: discountPercentage,
    discountAmount: roundMoney(discountAmount),
    subtotal: roundMoney(subtotal),
    serviceFee: roundMoney(serviceFee),
    taxes: roundMoney(taxes),
    taxRate: TAX_RATE * 100,
    totalCost: roundMoney(totalCost),
    savings: roundMoney(baseCost - subtotal),
    actualMinutes,
    actualDuration: actualMinutes / 60
  };
};