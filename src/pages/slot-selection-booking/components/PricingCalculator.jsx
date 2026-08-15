import React, { useState, useEffect } from 'react';
import Icon from '../../../components/AppIcon';
import { calculateParkingPrice } from '../../../utils/pricing';


const PricingCalculator = ({
  selectedSlot,
  vehicleType,
  duration,
  dateTime,
  onPriceChange,
  className = ''
}) => {
  const [pricingBreakdown, setPricingBreakdown] = useState(null);
  const [appliedDiscounts, setAppliedDiscounts] = useState([]);

  // Calculate pricing
  useEffect(() => {
    if (!vehicleType || !duration || !dateTime) {
      setPricingBreakdown(null);
      return;
    }

    const actualMinutes = dateTime?.durationInMinutes || Math.round(duration * 60);
    const breakdown = calculateParkingPrice({
      vehicleType,
      durationInMinutes: actualMinutes,
      startDateTime: dateTime?.startDateTime || dateTime
    });

    setPricingBreakdown(breakdown);
    setAppliedDiscounts(breakdown.applicableDiscounts);
    onPriceChange(breakdown);
  }, [selectedSlot, vehicleType, duration, dateTime, onPriceChange]);

  if (!pricingBreakdown) {
    return (
      <div className={`bg-card rounded-lg border border-border p-6 ${className}`}>
        <div className="flex items-center gap-3 mb-4">
          <Icon name="Calculator" size={24} className="text-primary" />
          <h3 className="text-lg font-semibold text-foreground">Pricing Calculator</h3>
        </div>
        <div className="text-center text-muted-foreground py-8">
          Select vehicle type, time, and duration to see pricing details
        </div>
      </div>
    );
  }

  const formatCurrency = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    })?.format(amount);
  };

  const getTimeCategoryLabel = (category) => {
    switch (category) {
      case 'peak': return 'Peak Hours';
      case 'offPeak': return 'Off-Peak Hours';
      default: return 'Normal Hours';
    }
  };

  const getTimeCategoryColor = (category) => {
    switch (category) {
      case 'peak': return 'text-destructive';
      case 'offPeak': return 'text-success';
      default: return 'text-foreground';
    }
  };

  return (
    <div className={`bg-card rounded-lg border border-border p-6 ${className}`}>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center gap-3">
          <Icon name="Calculator" size={24} className="text-primary" />
          <h3 className="text-lg font-semibold text-foreground">Pricing Calculator</h3>
        </div>

        {/* Pricing Breakdown */}
        <div className="space-y-4">
          {/* Base Cost */}
          <div className="flex justify-between items-center">
            <div>
              <div className="font-medium text-foreground">Base Rate</div>
              <div className="text-sm text-muted-foreground">
                {(() => {
                  const actualMinutes = dateTime?.durationInMinutes || Math.round(duration * 60);
                  const ratePerMinute = pricingBreakdown?.baseRate / 60;
                  
                  if (actualMinutes < 60) {
                    return `₹${ratePerMinute?.toFixed(2)}/min × ${actualMinutes} minutes`;
                  } else {
                    return `₹${pricingBreakdown?.baseRate}/hour × ${(actualMinutes / 60)?.toFixed(2)} hours`;
                  }
                })()}
              </div>
            </div>
            <div className="font-medium text-foreground">
              {formatCurrency(pricingBreakdown?.baseCost)}
            </div>
          </div>

          {/* Time Adjustment */}
          <div className="flex justify-between items-center">
            <div>
              <div className="font-medium text-foreground">Time Adjustment</div>
              <div className={`text-sm ${getTimeCategoryColor(pricingBreakdown?.timeCategory)}`}>
                {getTimeCategoryLabel(pricingBreakdown?.timeCategory)}
                ({pricingBreakdown?.timeMultiplier}x)
              </div>
            </div>
            <div className={`font-medium ${getTimeCategoryColor(pricingBreakdown?.timeCategory)}`}>
              {pricingBreakdown?.timeMultiplier > 1 ? '+' : ''}
              {formatCurrency(pricingBreakdown?.timeAdjustedCost - pricingBreakdown?.baseCost)}
            </div>
          </div>

          {/* Discounts */}
          {appliedDiscounts?.length > 0 && (
            <div className="bg-success/10 border border-success/20 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-2">
                <Icon name="Tag" size={16} className="text-success" />
                <span className="font-medium text-success">Applied Discounts</span>
              </div>
              <div className="space-y-1">
                {appliedDiscounts?.map((discount) => (
                  <div key={discount?.id} className="flex justify-between items-center text-sm">
                    <div>
                      <div className="font-medium text-success">{discount?.name}</div>
                      <div className="text-success/80">{discount?.description}</div>
                    </div>
                    <div className="font-medium text-success">
                      -{discount?.percentage}%
                    </div>
                  </div>
                ))}
              </div>
              <div className="flex justify-between items-center mt-2 pt-2 border-t border-success/20">
                <span className="font-medium text-success">Total Discount</span>
                <span className="font-medium text-success">
                  -{formatCurrency(pricingBreakdown?.discountAmount)}
                </span>
              </div>
            </div>
          )}

          {/* Subtotal */}
          <div className="flex justify-between items-center pt-2 border-t border-border">
            <div className="font-medium text-foreground">Subtotal</div>
            <div className="font-medium text-foreground">
              {formatCurrency(pricingBreakdown?.subtotal)}
            </div>
          </div>

          {/* Service Fee */}
          <div className="flex justify-between items-center text-sm">
            <div className="text-muted-foreground">Service Fee (5%)</div>
            <div className="text-muted-foreground">
              {formatCurrency(pricingBreakdown?.serviceFee)}
            </div>
          </div>

          {/* Taxes */}
          <div className="flex justify-between items-center text-sm">
            <div className="text-muted-foreground">GST (18%)</div>
            <div className="text-muted-foreground">
              {formatCurrency(pricingBreakdown?.taxes)}
            </div>
          </div>

          {/* Total */}
          <div className="flex justify-between items-center pt-3 border-t border-border">
            <div className="text-lg font-semibold text-foreground">Total Amount</div>
            <div className="text-lg font-semibold text-primary">
              {formatCurrency(pricingBreakdown?.totalCost)}
            </div>
          </div>

          {/* Savings */}
          {pricingBreakdown?.savings > 0 && (
            <div className="bg-success/10 border border-success/20 rounded-lg p-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Icon name="Zap" size={16} className="text-success" />
                  <span className="font-medium text-success">You're saving</span>
                </div>
                <span className="font-semibold text-success">
                  {formatCurrency(pricingBreakdown?.savings)}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Alternative Pricing */}
        <div className="bg-muted/20 rounded-lg p-4">
          <h4 className="font-medium text-foreground mb-3">Compare with other durations</h4>
          <div className="space-y-2 text-sm">
            {[1, 2, 4, 8]?.filter(d => d !== duration)?.map((altDuration) => {
              const altCost = pricingBreakdown?.baseRate * altDuration * pricingBreakdown?.timeMultiplier;
              const altTotal = altCost * 1.23; // Approximate with fees and taxes
              return (
                <div key={altDuration} className="flex justify-between items-center">
                  <span className="text-muted-foreground">
                    {altDuration} {altDuration === 1 ? 'hour' : 'hours'}
                  </span>
                  <span className="text-foreground">
                    {formatCurrency(altTotal)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

export default PricingCalculator;